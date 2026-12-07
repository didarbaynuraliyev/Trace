"""Runs a Python project exercise with pytest for the Java judge.

The judge passes a JSON config as the only argument. Results go to the events file, one
JSON object per line, so the judge can still read them after it had to stop the run:

  {"event": "compile", "errors": [...]}   the user's files do not compile or load
  {"event": "total", "count": n}          tests collected
  {"event": "start", "label", "group", "hidden", "atMs"}
  {"event": "report", ...}                one finished test, in the judge's report shape
  {"event": "internal", "message"}        the exercise itself is broken
  {"event": "done"}
"""

import json
import os
import signal
import sys
import time

STDOUT_LIMIT = 16_384
ERROR_LIMIT = 2_000
CAUSE_DEPTH = 8
STARTED = time.perf_counter()


class TimeLimitExceeded(BaseException):
    pass


class Events:
    def __init__(self, path):
        self.file = open(path, "a", encoding="utf-8")

    def emit(self, event, **fields):
        self.file.write(json.dumps({"event": event, **fields}, separators=(",", ":")) + "\n")
        self.file.flush()


def python_files(folder):
    if not os.path.isdir(folder):
        return []
    return sorted(name for name in os.listdir(folder) if name.endswith(".py"))


def describe(error):
    text = str(error)
    return f"{type(error).__name__}: {text}" if text else type(error).__name__


def first_line(text):
    lines = [line.strip() for line in (text or "").strip().splitlines()]
    return lines[0] if lines else ""


def readable(name):
    return name[len("test_"):].replace("_", " ") if name.startswith("test_") else name


def syntax_errors(folder):
    errors = []
    for name in python_files(folder):
        with open(os.path.join(folder, name), encoding="utf-8-sig") as file:
            source = file.read()
        try:
            compile(source, name, "exec", dont_inherit=True)
        except SyntaxError as error:
            errors.append({"file": name, "line": error.lineno or 1, "column": error.offset or 1, "message": error.msg})
        except ValueError as error:
            errors.append({"file": name, "line": 1, "column": 1, "message": str(error)})
    return errors


def chain(error):
    errors = []
    while error is not None and len(errors) < CAUSE_DEPTH and error not in errors:
        errors.append(error)
        error = error.__cause__ or (None if error.__suppress_context__ else error.__context__)
    return errors


def innermost(error, folder, names):
    found = None
    trace = error.__traceback__
    while trace is not None:
        path = os.path.realpath(trace.tb_frame.f_code.co_filename)
        if os.path.dirname(path) == folder and os.path.basename(path) in names:
            found = {"errorFile": os.path.basename(path), "errorLine": trace.tb_lineno}
        trace = trace.tb_next
    return found


class Reporter:
    def __init__(self, config, folders, events, pytest):
        self.pytest = pytest
        self.limit_ms = config["limitMs"]
        self.folders = {kind: os.path.realpath(path) for kind, path in folders.items()}
        self.names = {kind: set(python_files(path)) for kind, path in folders.items()}
        self.events = events
        self.armed = False
        self.current = None

    def sort(self, items):
        items.sort(key=self.group)
        self.events.emit("total", count=len(items))

    def collection_failed(self, node, call):
        if isinstance(node, self.pytest.Item) or call.excinfo is None:
            return
        error = call.excinfo.value
        if isinstance(error, self.pytest.Collector.CollectError) and error.__cause__ is not None:
            error = error.__cause__
        self.events.emit("compile", errors=[self.load_error(error)])

    def group(self, item):
        cls = getattr(item, "cls", None)
        if cls is not None:
            return first_line(cls.__doc__) or cls.__name__
        module = getattr(item, "module", None)
        return first_line(getattr(module, "__doc__", None)) or getattr(module, "__name__", "")

    def label(self, item):
        function = getattr(item, "function", None)
        label = first_line(getattr(function, "__doc__", None)) or readable(getattr(item, "originalname", item.name))
        callspec = getattr(item, "callspec", None)
        return f"{label} [{callspec.id}]" if callspec is not None else label

    def hidden(self, item):
        return os.path.dirname(os.path.realpath(str(item.path))) == self.folders["hidden"]

    def load_error(self, error):
        if isinstance(error, SyntaxError) and error.filename:
            return {"file": os.path.basename(error.filename), "line": error.lineno or 1,
                    "column": error.offset or 1, "message": error.msg}
        at = self.location(error, ("user", "tests", "hidden")) or {}
        return {"file": at.get("errorFile"), "line": at.get("errorLine", 1), "column": 1, "message": describe(error)}

    def location(self, error, kinds):
        errors = chain(error)
        for kind in kinds:
            ordered = list(reversed(errors)) if kind == "user" else errors
            for each in ordered:
                at = innermost(each, self.folders[kind], self.names[kind])
                if at:
                    return at
        return None

    def status(self, error):
        if isinstance(error, TimeLimitExceeded):
            return "time_limit"
        if isinstance(error, (AssertionError, self.pytest.fail.Exception)):
            return "wrong_answer"
        return "runtime_error"

    def message(self, error, status):
        if status == "time_limit":
            return f"Still running after {self.limit_ms} ms, the limit for one test"
        if status == "wrong_answer":
            text = str(error).strip() or "Assertion failed"
            return text if len(text) <= ERROR_LIMIT else text[:ERROR_LIMIT] + "…"
        return describe(error)

    def alarm(self, signum, frame):
        if self.armed:
            raise TimeLimitExceeded()

    def arm(self):
        self.armed = True
        signal.signal(signal.SIGALRM, self.alarm)
        signal.setitimer(signal.ITIMER_REAL, self.limit_ms / 1000, 0.25)

    def disarm(self):
        self.armed = False
        signal.setitimer(signal.ITIMER_REAL, 0)

    def begin(self, item):
        self.current = {"label": self.label(item), "group": self.group(item), "hidden": self.hidden(item),
                        "status": "passed", "stdout": "", "failure": None, "started": time.perf_counter()}
        self.events.emit("start", label=self.current["label"], group=self.current["group"],
                         hidden=self.current["hidden"], atMs=(self.current["started"] - STARTED) * 1000)

    def record(self, report, call):
        current = self.current
        current["stdout"] = report.capstdout or current["stdout"]
        if report.skipped and current["status"] == "passed":
            current["status"] = "skipped"
        if report.failed and current["failure"] is None and call.excinfo is not None:
            current["failure"] = call.excinfo.value

    def finish(self):
        current = self.current
        report = {"label": current["label"], "group": current["group"], "hidden": current["hidden"],
                  "status": current["status"], "timeMs": round((time.perf_counter() - current["started"]) * 1000, 2)}
        if current["stdout"]:
            report["stdout"] = current["stdout"][:STDOUT_LIMIT]
        error = current["failure"]
        if error is not None:
            report["status"] = self.status(error)
            report["error"] = self.message(error, report["status"])
            report.update(self.location(error, ("user", "tests")) or {})
        self.events.emit("report", **report)
        self.current = None


def plugin(reporter, pytest):
    class Hooks:
        @pytest.hookimpl(wrapper=True)
        def pytest_runtest_protocol(self, item, nextitem):
            reporter.begin(item)
            try:
                return (yield)
            finally:
                reporter.finish()

        @pytest.hookimpl(wrapper=True)
        def pytest_runtest_call(self, item):
            reporter.arm()
            try:
                return (yield)
            finally:
                reporter.disarm()

        @pytest.hookimpl(wrapper=True)
        def pytest_runtest_makereport(self, item, call):
            report = yield
            reporter.record(report, call)
            return report

        def pytest_collection_modifyitems(self, session, config, items):
            reporter.sort(items)

        def pytest_exception_interact(self, node, call, report):
            reporter.collection_failed(node, call)

    return Hooks()


def limit_resources(config):
    sys.setrecursionlimit(1_000_000)
    data = config.get("dataLimitBytes")
    if data and sys.platform.startswith("linux"):
        import resource
        resource.setrlimit(resource.RLIMIT_DATA, (data, data))


def main():
    config = json.loads(sys.argv[1])
    folders = {kind: os.path.join(config["root"], kind) for kind in ("user", "tests", "hidden")}
    events = Events(config["events"])
    limit_resources(config)
    errors = syntax_errors(folders["user"])
    if errors:
        events.emit("compile", errors=errors)
        os._exit(0)
    tests = [os.path.join(folders[kind], name) for kind in ("tests", "hidden")
             for name in python_files(folders[kind]) if name.startswith("test_")]
    if not tests:
        events.emit("internal", message="This exercise has no tests")
        os._exit(0)
    for kind in ("hidden", "tests", "user"):
        if os.path.isdir(folders[kind]):
            sys.path.insert(0, folders[kind])
    import pytest
    reporter = Reporter(config, folders, events, pytest)
    ini = os.path.join(os.path.dirname(os.path.abspath(__file__)), "pytest.ini")
    args = ["-q", "-p", "no:cacheprovider", "-c", ini, "--rootdir", config["root"], *tests]
    pytest.main(args, plugins=[plugin(reporter, pytest)])
    events.emit("done")
    os._exit(0)


if __name__ == "__main__":
    main()
