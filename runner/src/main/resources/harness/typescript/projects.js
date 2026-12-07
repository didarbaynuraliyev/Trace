'use strict';

/*
 * Runs a TypeScript project exercise with Node's test runner for the Java judge.
 *
 * The judge passes a JSON config as the only argument. Results go to the events file, one
 * JSON object per line, in the shape projects.py writes:
 *
 *   {"event": "compile", "errors": [...]}   the files do not type-check, or a file fails to load
 *   {"event": "total", "count": n}          tests registered
 *   {"event": "start", "label", "group", "hidden", "atMs"}
 *   {"event": "report", ...}                one finished test, in the judge's report shape
 *   {"event": "internal", "message"}        the exercise itself is broken
 *   {"event": "done"}
 *
 * All files are copied into one folder, so they import each other as "./name", then type-checked
 * and emitted together. The tests run in a worker thread with node:test. A test that never
 * gives control back cannot be stopped from inside, so the main thread watches the clock: it
 * stops the worker, reports that test as a time-out and starts a new worker that skips every
 * test already reported.
 */

const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const fs = require('node:fs');
const path = require('node:path');
const common = require('./common.js');

const KINDS = ['user', 'tests', 'hidden'];
const TEST_FILE = /\.test\.ts$/;
const ERROR_LIMIT = 2_000;
const WATCHDOG_GRACE_MS = 200;
const REPORTER_SPINS = 200;
const STARTED = performance.timeOrigin + performance.now();

class Events {
  constructor(file) {
    this.file = file;
  }

  emit(event, fields = {}) {
    fs.appendFileSync(this.file, JSON.stringify({ event, ...fields }) + '\n');
  }
}

function sources(folder) {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder).filter((name) => name.endsWith('.ts')).sort();
}

function main() {
  common.preferOomKill();
  const config = JSON.parse(process.argv[2]);
  const events = new Events(config.events);
  prepare().then((project) => {
    if (!project) {
      process.exit(0);
      return;
    }
    new Supervisor(config, project, events).start();
  }, (error) => {
    events.emit('internal', { message: `The TypeScript test run could not start: ${common.describe(error)}` });
    process.exit(0);
  });

  async function prepare() {
    const work = path.join(config.root, 'work', 'typescript-project');
    const src = path.join(work, 'src');
    const out = path.join(work, 'out');
    fs.mkdirSync(src, { recursive: true });
    const kinds = {};
    for (const kind of KINDS) {
      for (const name of sources(path.join(config.root, kind))) {
        kinds[name] = kind;
        fs.copyFileSync(path.join(config.root, kind, name), path.join(src, name));
      }
    }
    const names = Object.keys(kinds).sort();
    const declarations = ['trace.d.ts', 'testing.d.ts'].map((name) => path.join(__dirname, name));
    const errors = await common.compile(config.tsc, [...names.map((name) => path.join(src, name)), ...declarations],
      { cwd: src, outDir: out, rootDir: src });
    if (errors.length > 0) {
      events.emit('compile', { errors: errors.map((error) => ({ file: path.basename(error.file), line: error.line,
        column: error.column, message: error.message })) });
      return null;
    }
    const tests = ['tests', 'hidden'].flatMap((kind) => names.filter((name) => kinds[name] === kind && TEST_FILE.test(name)));
    if (tests.length === 0) {
      events.emit('internal', { message: 'This exercise has no tests' });
      return null;
    }
    return { src, kinds, files: tests.map((name) => path.join(out, name.replace(/\.ts$/, '.js'))) };
  }
}

class Supervisor {
  constructor(config, project, events) {
    this.config = config;
    this.project = project;
    this.events = events;
    this.capture = common.Capture.create();
    this.skip = 0;
    this.totalSent = false;
    this.running = null;
    this.timer = null;
    this.worker = null;
  }

  start() {
    const worker = new Worker(__filename, {
      workerData: { ...this.project, skip: this.skip, limitMs: this.config.limitMs, events: this.config.events,
        capture: this.capture.buffer, started: STARTED },
      resourceLimits: { maxOldGenerationSizeMb: this.config.heapLimitMb || 1024, stackSizeMb: this.config.stackLimitMb || 256 },
      stdout: true,
      stderr: true,
    });
    worker.stdout.resume();
    worker.stderr.resume();
    worker.on('message', (message) => this.receive(worker, message));
    worker.on('error', (error) => this.crashed(worker, this.describeCrash(error)));
    worker.on('exit', (code) => this.crashed(worker, `The code stopped with exit code ${code} before the test finished`));
    this.worker = worker;
  }

  receive(worker, message) {
    if (worker !== this.worker) return;
    if (message.total !== undefined && !this.totalSent) {
      this.totalSent = true;
      this.events.emit('total', { count: message.total });
    } else if (message.started) {
      this.running = { ...message.started, at: performance.now() };
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.timedOut(worker), this.config.limitMs + WATCHDOG_GRACE_MS);
    } else if (message.finished !== undefined) {
      if (this.running && this.running.index === message.finished) this.running = null;
      clearTimeout(this.timer);
    } else if (message.complete) {
      clearTimeout(this.timer);
      this.events.emit('done');
      process.exit(0);
    }
  }

  timedOut(worker) {
    if (worker !== this.worker) return;
    this.worker = null;
    worker.terminate();
    this.interrupted('time_limit', `Still running after ${this.config.limitMs} ms, the limit for one test`);
  }

  crashed(worker, message) {
    if (worker !== this.worker) return;
    this.worker = null;
    clearTimeout(this.timer);
    if (!this.running) {
      this.events.emit('internal', { message: `The test run stopped between tests: ${message}` });
      process.exit(0);
      return;
    }
    this.interrupted('runtime_error', message);
  }

  interrupted(status, error) {
    const running = this.running;
    this.running = null;
    const report = { label: running.label, group: running.group, hidden: running.hidden, status,
      timeMs: round(performance.now() - running.at), error };
    const stdout = this.capture.text();
    if (stdout) report.stdout = stdout;
    this.events.emit('report', report);
    this.skip = running.index + 1;
    this.start();
  }

  describeCrash(error) {
    if (error && error.code === 'ERR_WORKER_OUT_OF_MEMORY') {
      return `JavaScript heap out of memory: the code needed more than ${this.config.heapLimitMb || 1024} MB`;
    }
    return common.describe(error);
  }
}

function round(ms) {
  return Math.round(ms * 100) / 100;
}

function worker() {
  const { kinds, src, files, skip, limitMs, started } = workerData;
  const events = new Events(workerData.events);
  const capture = new common.Capture(workerData.capture);
  capture.install();
  const registry = new Registry(kinds, src, skip, limitMs, events, capture, started);
  registry.patch(require('node:test'));
  const stream = require('node:test').run({ files, isolation: 'none', concurrency: false });
  stream.on('data', (event) => registry.observe(event));
  stream.on('end', () => parentPort.postMessage({ complete: true }));
}

class Registry {
  constructor(kinds, src, skip, limitMs, events, capture, started) {
    this.kinds = kinds;
    this.src = src;
    this.skip = skip;
    this.limitMs = limitMs;
    this.events = events;
    this.capture = capture;
    this.started = started;
    this.tests = [];
    this.suites = [];
    this.reported = 0;
    this.totalSent = false;
    this.loadErrors = new Set();
  }

  patch(nodeTest) {
    for (const name of ['test', 'it']) nodeTest[name] = this.wrapTest(nodeTest[name]);
    for (const name of ['describe', 'suite']) nodeTest[name] = this.wrapSuite(nodeTest[name]);
  }

  wrapTest(original) {
    const registry = this;
    const wrapped = function (...args) {
      return original.apply(this, registry.register(args, {}));
    };
    for (const variant of ['skip', 'todo', 'only']) {
      wrapped[variant] = function (...args) {
        return original.apply(this, registry.register(args, { [variant]: true }));
      };
    }
    return wrapped;
  }

  wrapSuite(original) {
    const registry = this;
    const wrapped = function (...args) {
      return original.apply(this, registry.suite(args, {}));
    };
    for (const variant of ['skip', 'todo', 'only']) {
      wrapped[variant] = function (...args) {
        return original.apply(this, registry.suite(args, { [variant]: true }));
      };
    }
    return wrapped;
  }

  suite(args, extra) {
    const { name, options, fn } = parse(args);
    const suites = this.suites;
    const body = typeof fn === 'function' ? function (...inner) {
      suites.push(name);
      try {
        return fn.apply(this, inner);
      } finally {
        suites.pop();
      }
    } : fn;
    return [name, { ...options, ...extra }, body];
  }

  register(args, extra) {
    const { name, options, fn } = parse(args);
    const index = this.tests.length;
    const file = this.callerFile();
    const group = this.suites.length > 0 ? this.suites[0] : file.replace(/\.test\.ts$/, '').replace(/\.ts$/, '');
    const label = [...this.suites.slice(1), name].join(' › ');
    this.tests.push({ index, label, group, hidden: this.kinds[file] === 'hidden' });
    const timeout = options.timeout === undefined ? this.limitMs : options.timeout;
    return [name, { ...options, ...extra, timeout }, this.guard(index, fn)];
  }

  callerFile() {
    const stack = String(new Error().stack);
    for (const match of stack.matchAll(/([^\s/()]+\.ts):\d+:\d+/g)) {
      if (Object.hasOwn(this.kinds, match[1])) return match[1];
    }
    return '';
  }

  guard(index, fn) {
    if (typeof fn !== 'function') return fn;
    const registry = this;
    const guarded = fn.length >= 2
      ? function (...args) {
        if (index < registry.skip) return args[1]();
        registry.begin(index);
        return fn.apply(this, args);
      }
      : async function (...args) {
        if (index < registry.skip) return undefined;
        await registry.settle(index);
        registry.begin(index);
        return fn.apply(this, args);
      };
    Object.defineProperty(guarded, 'length', { value: fn.length });
    return guarded;
  }

  async settle(index) {
    for (let spins = 0; this.reported < index && spins < REPORTER_SPINS; spins++) {
      await new Promise((resolve) => setImmediate(resolve));
    }
  }

  begin(index) {
    if (!this.totalSent) {
      this.totalSent = true;
      parentPort.postMessage({ total: this.tests.length });
    }
    const test = this.tests[index];
    this.capture.reset();
    const atMs = round(performance.timeOrigin + performance.now() - this.started);
    this.events.emit('start', { label: test.label, group: test.group, hidden: test.hidden, atMs });
    parentPort.postMessage({ started: test });
  }

  observe(event) {
    const data = event.data || {};
    if (event.type !== 'test:complete') return;
    const details = data.details || {};
    if (details.type !== 'test') return;
    const loadFailure = this.loadFailure(data, details);
    if (loadFailure) {
      const key = JSON.stringify(loadFailure);
      if (!this.loadErrors.has(key)) this.events.emit('compile', { errors: [loadFailure] });
      this.loadErrors.add(key);
      return;
    }
    const index = this.reported++;
    if (index < this.skip || index >= this.tests.length) return;
    this.events.emit('report', this.report(this.tests[index], data, details));
    parentPort.postMessage({ finished: index });
  }

  loadFailure(data, details) {
    const error = details.error;
    if (!error || data.nesting !== 0 || !String(data.name || '').endsWith('.js')) return null;
    const cause = error.cause || error;
    const at = this.location(cause, ['user', 'tests', 'hidden']) || {};
    return { file: at.errorFile || null, line: at.errorLine || 1, column: 1, message: common.describe(cause) };
  }

  report(test, data, details) {
    const report = { label: test.label, group: test.group, hidden: test.hidden, status: 'passed',
      timeMs: round(details.duration_ms || 0) };
    if (data.skip !== undefined || data.todo !== undefined) report.status = 'skipped';
    const stdout = this.capture.text();
    if (stdout) report.stdout = stdout;
    if (details.error && report.status !== 'skipped') Object.assign(report, this.failure(details.error));
    return report;
  }

  failure(error) {
    const cause = error.cause !== undefined ? error.cause : error;
    if (error.failureType === 'testTimeoutFailure') {
      return { status: 'time_limit', error: `Still running after ${this.limitMs} ms, the limit for one test` };
    }
    const wrong = cause && (cause.code === 'ERR_ASSERTION' || cause.name === 'AssertionError');
    const failure = { status: wrong ? 'wrong_answer' : 'runtime_error' };
    if (wrong) {
      const text = String(cause.message || '').trim() || 'Assertion failed';
      failure.error = text.length <= ERROR_LIMIT ? text : text.slice(0, ERROR_LIMIT) + '…';
    } else {
      failure.error = common.describe(cause);
    }
    return { ...failure, ...this.location(cause, ['user', 'tests']) };
  }

  location(error, kinds) {
    const chain = [];
    for (let e = error; e && typeof e === 'object' && chain.length < 8 && !chain.includes(e); e = e.cause) chain.push(e);
    for (const kind of kinds) {
      const ordered = kind === 'user' ? [...chain].reverse() : chain;
      for (const each of ordered) {
        const at = this.firstFrame(each, kind);
        if (at) return at;
      }
    }
    return null;
  }

  firstFrame(error, kind) {
    const stack = String(error.stack || '');
    for (const match of stack.matchAll(/([^\s/()]+\.ts):(\d+):\d+/g)) {
      if (this.kinds[match[1]] === kind) return { errorFile: match[1], errorLine: Number(match[2]) };
    }
    return null;
  }
}

function parse(args) {
  const rest = [...args];
  let name;
  let options = {};
  let fn;
  if (typeof rest[0] === 'string') name = rest.shift();
  if (rest[0] && typeof rest[0] === 'object') options = rest.shift();
  if (typeof rest[0] === 'function') fn = rest.shift();
  if (name === undefined) name = (fn && fn.name) || '<anonymous>';
  return { name, options, fn };
}

if (isMainThread) main();
else worker();
