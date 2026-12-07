"""Runs a Python submission for the Java judge, inside the same sandbox.

The judge writes one JSON object per line to stdin: first the setup, then one test case
at a time. Every request gets exactly one JSON line back on the original stdout. The
judge computes expected answers with the Java reference and compares them itself; this
file only converts inputs, calls the user's code, measures it and converts the result.
"""

import bisect
import collections
import collections.abc
import functools
import gc
import heapq
import inspect
import io
import itertools
import json
import keyword
import math
import os
import re
import sys
import threading
import time
import types
import typing

USER_FILE = "solution.py"
STDOUT_LIMIT = 16_384
MAX_NODES = 1_000_000
REACH_LIMIT = 200_000
STRUCTURES = ("ListNode", "TreeNode", "Node")
COPY_MESSAGE = "The answer reuses nodes from the input. It must be a deep copy made of new nodes."
SIGNATURE_HINT = "Keep the method signature from the starter code."
SCALARS = {
    "int": "int", "Integer": "int", "long": "int", "Long": "int",
    "double": "float", "Double": "float", "boolean": "bool", "Boolean": "bool",
    "char": "str", "Character": "str", "String": "str", "void": "None",
}
BOUNDARY = re.compile(r"(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])")


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

    def __repr__(self):
        return f"ListNode({self.val})"


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

    def __repr__(self):
        return f"TreeNode({self.val})"


class RandomNode:
    def __init__(self, val=0, next=None, random=None):
        self.val = val
        self.next = next
        self.random = random

    def __repr__(self):
        return f"Node({self.val})"


class GraphNode:
    def __init__(self, val=0, neighbors=None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []

    def __repr__(self):
        return f"Node({self.val})"


for _node in (ListNode, TreeNode, RandomNode, GraphNode):
    _node.__module__ = "solution"
for _node in (RandomNode, GraphNode):
    _node.__name__ = _node.__qualname__ = "Node"


class Rejected(Exception):
    def __init__(self, reply):
        super().__init__(reply)
        self.reply = reply


class InvalidInput(Exception):
    pass


class WrongAnswer(Exception):
    pass


class Capture(io.TextIOBase):
    def __init__(self):
        self.parts = []
        self.size = 0

    def writable(self):
        return True

    def write(self, text):
        room = STDOUT_LIMIT - self.size
        if room > 0:
            self.parts.append(text[:room])
        self.size += len(text)
        return len(text)

    def text(self):
        return "".join(self.parts)


def snake(name):
    return BOUNDARY.sub("_", name).lower()


def python_type(java):
    t = java.strip()
    if t.endswith("[]"):
        return f"list[{python_type(t[:-2])}]"
    if t.startswith("List<"):
        return f"list[{python_type(t[5:-1])}]"
    if t in STRUCTURES:
        return f"Optional[{t}]"
    return SCALARS.get(t, t)


def parameter(name):
    name = snake(name)
    return name + "_" if keyword.iskeyword(name) else name


def describe_method(signature):
    params = ["self"] + [f"{parameter(p['name'])}: {python_type(p['type'])}" for p in signature.get("params", [])]
    return f"{snake(signature.get('method', ''))}({', '.join(params)}) -> {python_type(signature.get('returns', 'void'))}"


def describe(error):
    text = str(error)
    return f"{type(error).__name__}: {text}" if text else type(error).__name__


def user_line(error):
    line = None
    trace = error.__traceback__
    while trace is not None:
        if trace.tb_frame.f_code.co_filename == USER_FILE:
            line = trace.tb_lineno
        trace = trace.tb_next
    return line


def compile_error(line, column, message):
    return {"file": USER_FILE, "line": line, "column": column, "message": message}


def prelude(support):
    names = {
        "List": typing.List, "Dict": typing.Dict, "Set": typing.Set, "Tuple": typing.Tuple, "Optional": typing.Optional,
        "collections": collections, "heapq": heapq, "bisect": bisect, "math": math,
        "itertools": itertools, "functools": functools,
        "deque": collections.deque, "defaultdict": collections.defaultdict, "Counter": collections.Counter,
        "lru_cache": functools.lru_cache, "cache": functools.cache,
        "ListNode": ListNode, "TreeNode": TreeNode,
    }
    if "RandomNode" in support:
        names["Node"] = RandomNode
    elif "GraphNode" in support:
        names["Node"] = GraphNode
    return names


def load(path, support):
    with open(path, encoding="utf-8-sig") as file:
        source = file.read()
    try:
        code = compile(source, USER_FILE, "exec", dont_inherit=True)
    except SyntaxError as error:
        raise Rejected({"compileErrors": [compile_error(error.lineno or 1, error.offset or 1, error.msg)]}) from None
    except ValueError as error:
        raise Rejected({"compileErrors": [compile_error(1, 1, str(error))]}) from None
    module = types.ModuleType("solution")
    module.__file__ = USER_FILE
    module.__dict__.update(prelude(support))
    sys.modules["solution"] = module
    try:
        exec(code, module.__dict__)
    except BaseException as error:
        raise Rejected({"compileErrors": [compile_error(user_line(error) or 1, 1, describe(error))]}) from None
    return module.__dict__


def accepts(function, count):
    try:
        signature = inspect.signature(function)
    except (TypeError, ValueError):
        return True
    try:
        signature.bind(*([None] * count))
        return True
    except TypeError:
        return False


class Session:
    def __init__(self, names, spec):
        self.names = names
        self.spec = spec
        self.kind = spec.get("kind")
        self.support = spec.get("supportClasses", [])
        self.cls = self.validate()

    def validate(self):
        if self.kind == "design":
            design = self.spec.get("design", {})
            cls = self.find_class(design.get("className", "Solution"))
            self.check_constructor(cls, len(design.get("constructor", {}).get("params", [])), True)
            for method in design.get("methods", []):
                self.check_method(cls, method)
            return cls
        cls = self.find_class(self.spec.get("className", "Solution"))
        self.check_method(cls, self.spec.get("signature", {}))
        if self.kind == "roundtrip":
            self.check_method(cls, self.spec.get("roundtrip", {}).get("signature", {}))
        self.check_constructor(cls, 0, False)
        return cls

    def find_class(self, name):
        cls = self.names.get(name)
        if not isinstance(cls, type):
            raise Rejected({"signatureError": f"Your code must define a class named {name}"})
        return cls

    def check_method(self, cls, signature):
        name = snake(signature.get("method", ""))
        count = len(signature.get("params", []))
        found = inspect.getattr_static(cls, name, None)
        method = getattr(cls, name, None)
        bound = isinstance(found, (staticmethod, classmethod))
        if method is None or not callable(method) or not accepts(method, count if bound else count + 1):
            message = f"Class {cls.__name__} has no method {describe_method(signature)}. {SIGNATURE_HINT}"
            raise Rejected({"signatureError": message})

    def check_constructor(self, cls, count, design):
        if accepts(cls, count):
            return
        if design:
            message = f"Class {cls.__name__} needs a constructor with {count} parameter(s)"
        else:
            message = f"Class {cls.__name__} needs a constructor without arguments"
        raise Rejected({"signatureError": message})

    def node_class(self, name):
        if name == "Node":
            fallback = RandomNode if "RandomNode" in self.support else GraphNode
        else:
            fallback = ListNode if name == "ListNode" else TreeNode
        found = self.names.get(name)
        return found if isinstance(found, type) else fallback

    def convert(self, value, java):
        t = java.strip()
        if value is None:
            return None
        if t.endswith("[]") or t.startswith("List<"):
            inner = t[:-2] if t.endswith("[]") else t[5:-1]
            if not needs_conversion(inner):
                return value
            return [self.convert(item, inner) for item in expect_list(value, t)]
        if t == "ListNode":
            return self.build_list(expect_list(value, t))
        if t == "TreeNode":
            return self.build_tree(expect_list(value, t))
        if t == "Node":
            return self.build_node(expect_list(value, t))
        if t in ("double", "Double"):
            return float(value)
        return value

    def new_node(self, name, value):
        try:
            return self.node_class(name)(value)
        except TypeError:
            raise InvalidInput(f"{name} needs a constructor taking a value") from None

    def build_list(self, values):
        head = tail = None
        for value in values:
            node = self.new_node("ListNode", value)
            if head is None:
                head = node
            else:
                tail.next = node
            tail = node
        return head

    def build_tree(self, values):
        if not values or values[0] is None:
            return None
        root = self.new_node("TreeNode", values[0])
        queue = collections.deque([root])
        k = 1
        while queue and k < len(values):
            parent = queue.popleft()
            for side in ("left", "right"):
                if k < len(values) and values[k] is not None:
                    child = self.new_node("TreeNode", values[k])
                    setattr(parent, side, child)
                    queue.append(child)
                k += 1
        return root

    def build_node(self, values):
        if "RandomNode" in self.support:
            return self.build_random_list(values)
        return self.build_graph(values)

    def build_random_list(self, values):
        nodes = [self.new_node("Node", item[0]) for item in values]
        for i, node in enumerate(nodes):
            node.next = nodes[i + 1] if i + 1 < len(nodes) else None
            target = values[i][1]
            node.random = nodes[target] if target is not None else None
        return nodes[0] if nodes else None

    def build_graph(self, adjacency):
        if not adjacency:
            return None
        nodes = [self.new_node("Node", i + 1) for i in range(len(adjacency))]
        for node, neighbors in zip(nodes, adjacency):
            node.neighbors = [nodes[v - 1] for v in neighbors]
        return nodes[0]

    def arguments(self, params, data):
        refs = self.spec.get("nodeRefs", {})
        args = []
        for param in params:
            name = param["name"]
            if name not in data:
                raise InvalidInput(f"Missing input value for '{name}'")
            args.append(None if name in refs else self.convert(data[name], param["type"]))
        self.link_cycle(params, data, args)
        self.resolve_node_refs(params, refs, data, args)
        return args

    def link_cycle(self, params, data, args):
        cycle = self.spec.get("cycle")
        if not cycle:
            return
        position = data.get(cycle.get("pos", "pos"))
        list_name = cycle.get("list", "head")
        for k, param in enumerate(params):
            if param["name"] != list_name or args[k] is None or position < 0:
                continue
            nodes = []
            node = args[k]
            while node is not None:
                nodes.append(node)
                node = node.next
            nodes[-1].next = nodes[position]

    def resolve_node_refs(self, params, refs, data, args):
        for k, param in enumerate(params):
            if param["name"] not in refs:
                continue
            tree = index_of(params, refs[param["name"]])
            args[k] = find_in_tree(args[tree], data[param["name"]])

    def prepare(self, data):
        if self.kind == "design":
            return self.prepare_design(data)
        signature = self.spec["signature"]
        args = self.arguments(signature.get("params", []), data)
        name = snake(signature["method"])
        if self.kind == "roundtrip":
            return self.prepare_roundtrip(name, args)
        in_place = self.spec.get("inPlace")
        position = index_of(signature["params"], in_place) if in_place else -1

        def call():
            result = getattr(self.cls(), name)(*args)
            return self.output(args[position] if position >= 0 else result, args, signature)

        return call

    def prepare_roundtrip(self, encode, args):
        decoder = self.spec["roundtrip"]["signature"]
        decode = snake(decoder["method"])

        def call():
            decoded = getattr(self.cls(), decode)(getattr(self.cls(), encode)(*args))
            return empty_if_missing(decoded, decoder.get("returns", ""))

        return call

    def prepare_design(self, data):
        design = self.spec["design"]
        ops, values = data.get("ops", []), data.get("args", [])
        ctor_args = [self.convert(v, p["type"]) for v, p in zip(values[0], design["constructor"]["params"])]
        steps = []
        for op, raw in zip(ops[1:], values[1:]):
            method = next((m for m in design["methods"] if m["method"] == op), None)
            if method is None:
                raise InvalidInput(f"Unknown operation {op}")
            step_args = [self.convert(v, p["type"]) for v, p in zip(raw, method["params"])]
            steps.append((snake(op), step_args, method.get("returns", "void") == "void"))

        def call():
            target = self.cls(*ctor_args)
            out = [None]
            for name, step_args, void in steps:
                result = getattr(target, name)(*step_args)
                out.append(None if void else to_json(result))
            return out

        return call

    def output(self, value, args, signature):
        distinct = self.spec.get("distinctFrom")
        if distinct and shares_nodes(value, args[index_of(signature["params"], distinct)]):
            raise WrongAnswer(COPY_MESSAGE)
        if self.spec.get("output") == "nodeValue":
            return None if value is None else int(value.val)
        in_place = self.spec.get("inPlace")
        if in_place:
            declared = signature["params"][index_of(signature["params"], in_place)]["type"]
        else:
            declared = signature.get("returns", "")
        return empty_if_missing(value, declared)

    def run(self, case):
        try:
            call = self.prepare(case["input"])
        except InvalidInput as error:
            return {"invalid": str(error)}
        except Exception as error:
            return {"error": describe(error), "line": user_line(error), "millis": 0.0, "stdout": ""}
        return execute(call, case.get("limitMs", 2000) / 1000)


def needs_conversion(java):
    return any(word in java for word in ("Node", "double", "Double"))


def expect_list(value, java):
    if not isinstance(value, list):
        raise InvalidInput(f"Expected a JSON array for {java} but got {json.dumps(value)}")
    return value


def index_of(params, name):
    for k, param in enumerate(params):
        if param["name"] == name:
            return k
    raise InvalidInput(f"Unknown parameter {name}")


def find_in_tree(root, value):
    stack = [root] if root is not None else []
    while stack:
        node = stack.pop()
        if node.val == value:
            return node
        for child in (node.left, node.right):
            if child is not None:
                stack.append(child)
    raise InvalidInput(f"No node with value {value} in the tree")


def empty_if_missing(value, java):
    if value is None and java.strip() in STRUCTURES:
        return []
    return to_json(value)


def to_json(value):
    if value is None or isinstance(value, (bool, int, str)):
        return value
    if isinstance(value, float):
        return value if math.isfinite(value) else java_double_text(value)
    name = type(value).__name__
    if name in STRUCTURES and hasattr(value, "val"):
        return structure_json(value, name)
    if isinstance(value, dict):
        return {str(k): to_json(v) for k, v in value.items()}
    if isinstance(value, (list, tuple, set, frozenset, collections.deque, range)) or is_iterable(value):
        return [item if type(item) in (int, str, bool) or item is None else to_json(item) for item in value]
    return str(value)


def is_iterable(value):
    return isinstance(value, collections.abc.Iterable) and not isinstance(value, (bytes, bytearray))


def java_double_text(value):
    if math.isnan(value):
        return "NaN"
    return "Infinity" if value > 0 else "-Infinity"


def structure_json(node, name):
    if name == "ListNode":
        return list_json(node)
    if name == "TreeNode":
        return tree_json(node)
    if hasattr(node, "random"):
        return random_list_json(node)
    if hasattr(node, "neighbors"):
        return graph_json(node)
    return str(node)


def list_json(head):
    out, seen = [], set()
    while head is not None and id(head) not in seen and len(out) < MAX_NODES:
        seen.add(id(head))
        out.append(to_json(head.val))
        head = getattr(head, "next", None)
    return out


def tree_json(root):
    out, nodes, k = [], [root], 0
    while k < len(nodes) and k < MAX_NODES:
        node = nodes[k]
        k += 1
        out.append(None if node is None else to_json(node.val))
        if node is not None:
            nodes.append(getattr(node, "left", None))
            nodes.append(getattr(node, "right", None))
    while out and out[-1] is None:
        out.pop()
    return out


def random_list_json(head):
    index, nodes = {}, []
    while head is not None and id(head) not in index and len(nodes) < MAX_NODES:
        index[id(head)] = len(nodes)
        nodes.append(head)
        head = head.next
    out = []
    for node in nodes:
        target = getattr(node, "random", None)
        out.append([int(node.val), None if target is None else index.get(id(target), -1)])
    return out


def graph_json(start):
    by_value, seen, queue = {}, {id(start)}, collections.deque([start])
    while queue and len(by_value) < 10_000:
        node = queue.popleft()
        by_value[int(node.val)] = node
        for neighbor in node.neighbors or []:
            if id(neighbor) not in seen:
                seen.add(id(neighbor))
                queue.append(neighbor)
    return [[int(n.val) for n in by_value[v].neighbors or []] for v in sorted(by_value)]


def is_node(value):
    return value is not None and getattr(type(value), "__module__", None) == "solution" and hasattr(value, "__dict__")


def reachable(root):
    seen, stack = {}, [root] if is_node(root) else []
    while stack and len(seen) < REACH_LIMIT:
        node = stack.pop()
        if id(node) in seen:
            continue
        seen[id(node)] = node
        for value in vars(node).values():
            if isinstance(value, (list, tuple, set)):
                stack.extend(item for item in value if is_node(item))
            elif is_node(value):
                stack.append(value)
    return seen


def shares_nodes(answer, original):
    before = reachable(original)
    return any(key in before for key in reachable(answer))


def execute(call, limit):
    box = {}
    capture = Capture()
    worker = threading.Thread(target=run_call, args=(call, box), name="solution", daemon=True)
    previous = sys.stdout
    sys.stdout = capture
    start = time.perf_counter()
    try:
        worker.start()
        worker.join(limit)
    finally:
        sys.stdout = previous
    if worker.is_alive():
        return {"timedOut": True, "millis": (time.perf_counter() - start) * 1000, "stdout": capture.text()}
    reply = {"millis": box["millis"], "stdout": capture.text()}
    if "wrong" in box:
        reply["wrong"] = box["wrong"]
    elif "error" in box:
        error = box["error"]
        reply["error"] = describe(error)
        reply["line"] = user_line(error)
    else:
        reply["value"] = box["value"]
    return reply


def run_call(call, box):
    start = time.perf_counter()
    try:
        box["value"] = call()
    except WrongAnswer as error:
        box["wrong"] = str(error)
    except BaseException as error:
        box["error"] = error
    box["millis"] = (time.perf_counter() - start) * 1000


def limit_resources(setup):
    sys.setrecursionlimit(1_000_000)
    if hasattr(sys, "set_int_max_str_digits"):
        sys.set_int_max_str_digits(0)
    try:
        threading.stack_size(setup.get("stackBytes", 256 << 20))
    except (ValueError, RuntimeError):
        pass
    data = setup.get("dataLimitBytes")
    if data and sys.platform.startswith("linux"):
        import resource
        resource.setrlimit(resource.RLIMIT_DATA, (data, data))


def take_over_stdio():
    requests = os.fdopen(os.dup(0), "r", encoding="utf-8")
    replies = os.fdopen(os.dup(1), "w", encoding="utf-8")
    empty = os.open(os.devnull, os.O_RDONLY)
    os.dup2(empty, 0)
    os.close(empty)
    os.dup2(2, 1)
    sys.stdin = io.StringIO("")
    return requests, replies


def send(replies, message):
    try:
        text = json.dumps(message, allow_nan=False, separators=(",", ":"))
    except (TypeError, ValueError, RecursionError) as error:
        text = json.dumps({"error": f"The answer could not be read: {describe(error)}", "line": None,
                           "millis": message.get("millis", 0.0), "stdout": message.get("stdout", "")})
    replies.write(text + "\n")
    replies.flush()


def main():
    requests, replies = take_over_stdio()
    setup = json.loads(requests.readline())
    limit_resources(setup)
    spec = setup["spec"]
    try:
        session = Session(load(setup["file"], spec.get("supportClasses", [])), spec)
    except Rejected as rejected:
        send(replies, rejected.reply)
        os._exit(0)
    send(replies, {"ready": True})
    for line in requests:
        send(replies, session.run(json.loads(line)))
        gc.collect()
    os._exit(0)


if __name__ == "__main__":
    main()
