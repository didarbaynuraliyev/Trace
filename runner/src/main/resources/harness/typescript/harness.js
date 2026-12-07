'use strict';

/*
 * Runs a TypeScript submission for the Java judge, inside the same sandbox, with the
 * line protocol of harness.py: the judge writes the setup and then one test case per line
 * to stdin, and every request gets exactly one JSON line back on stdout. The Java
 * reference computes the expected answers and compares them; this file type-checks the
 * user's file with tsc, runs it in a worker thread (large stack, capped heap) and converts
 * inputs and answers. The main thread keeps the clock, so it can stop a worker that never
 * returns and still report what it printed.
 */

const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const common = require('./common.js');

const USER_FILE = 'solution.ts';
const EXPORTS_KEY = '__traceNames';
const DEFAULT_LIMIT_MS = 2000;
const MAX_NODES = 1_000_000;
const MAX_GRAPH = 10_000;
const REACH_LIMIT = 200_000;
const STRUCTURES = new Set(['ListNode', 'TreeNode', 'Node']);
const SUPPORT = ['ListNode', 'TreeNode', 'RandomNode', 'GraphNode'];
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;
const COPY_MESSAGE = 'The answer reuses nodes from the input. It must be a deep copy made of new nodes.';
const SIGNATURE_HINT = 'Keep the method signature from the starter code.';
const SCALARS = {
  int: 'number', Integer: 'number', long: 'number', Long: 'number', double: 'number', Double: 'number',
  boolean: 'boolean', Boolean: 'boolean', char: 'string', Character: 'string', String: 'string',
  void: 'void', Object: 'unknown',
};
const RESERVED = new Set(['arguments', 'debugger', 'delete', 'eval', 'export', 'function', 'in', 'let', 'typeof',
  'var', 'with', 'yield', 'await']);

class Rejected extends Error {
  constructor(reply) {
    super('rejected');
    this.reply = reply;
  }
}

class InvalidInput extends Error {}

class WrongAnswer extends Error {}

class Unreadable extends Error {}

function outDir() {
  return path.resolve(__dirname, '..', '..', 'typescript-out');
}

function send(message) {
  process.stdout.write((typeof message === 'string' ? message : JSON.stringify(message)) + '\n');
}

function main() {
  common.preferOomKill();
  const queue = [];
  let waiting = null;
  let ended = false;
  const deliver = (line) => {
    if (waiting) {
      const take = waiting;
      waiting = null;
      take(line);
    } else {
      queue.push(line);
    }
  };
  common.lines(process.stdin, deliver, () => {
    ended = true;
    deliver(null);
  });
  const next = () => {
    if (queue.length > 0) return Promise.resolve(queue.shift());
    if (ended) return Promise.resolve(null);
    return new Promise((resolve) => { waiting = resolve; });
  };
  serve(next).then(() => process.exit(0), (error) => {
    process.stderr.write(`The TypeScript harness failed: ${error && error.stack ? error.stack : error}\n`);
    process.exit(70);
  });
}

async function serve(next) {
  const setup = JSON.parse(await next());
  const host = new Host(setup);
  const [errors] = await Promise.all([build(setup), host.start()]);
  if (errors.length > 0) {
    send({ compileErrors: errors });
    return;
  }
  const loaded = await host.load();
  send(loaded);
  if (!loaded.ready) return;
  for (let line = await next(); line !== null; line = await next()) {
    if (line.trim()) send(await host.run(line));
  }
}

async function build(setup) {
  const userDir = path.dirname(setup.file);
  const declarations = ['trace.d.ts', ...support(setup.spec).map((name) => `${name}.d.ts`)]
    .map((name) => path.join(__dirname, name));
  const errors = await common.compile(setup.tsc, [setup.file, ...declarations],
    { cwd: userDir, outDir: outDir(), rootDir: userDir });
  return errors.map((error) => ({ file: path.basename(error.file), line: error.line, column: error.column,
    message: error.message }));
}

function support(spec) {
  const listed = new Set(spec.supportClasses || []);
  return SUPPORT.filter((name) => listed.has(name));
}

class Host {
  constructor(setup) {
    this.setup = setup;
    this.capture = common.Capture.create();
    this.heapMb = setup.heapLimitMb || 1024;
    this.worker = null;
    this.pending = null;
  }

  start() {
    const worker = new Worker(__filename, {
      workerData: { spec: this.setup.spec, file: this.setup.file, capture: this.capture.buffer,
        script: path.join(outDir(), path.basename(this.setup.file, '.ts') + '.js') },
      resourceLimits: { maxOldGenerationSizeMb: this.heapMb, stackSizeMb: this.setup.stackLimitMb || 256 },
      stdout: true,
      stderr: true,
    });
    worker.stdout.resume();
    worker.stderr.resume();
    worker.on('message', (message) => this.receive(worker, message));
    worker.on('error', (error) => this.crashed(worker, this.describeCrash(error)));
    worker.on('exit', (code) => this.crashed(worker, `The code stopped with exit code ${code} before the test finished`));
    this.worker = worker;
    return new Promise((resolve, reject) => {
      this.pending = { up: resolve, failed: (message) => reject(new Error(message)) };
    });
  }

  load() {
    return new Promise((resolve) => {
      this.pending = {
        loaded: resolve,
        failed: (message) => resolve({ compileErrors: [{ file: USER_FILE, line: 1, column: 1, message }] }),
      };
      this.worker.postMessage({ load: true });
    });
  }

  async run(line) {
    if (!this.worker) {
      await this.start();
      const loaded = await this.load();
      if (!loaded.ready) {
        return JSON.stringify({ error: 'The solution could not be loaded again after the last test', line: null,
          millis: 0, stdout: '' });
      }
    }
    return this.request(line);
  }

  request(line) {
    this.capture.reset();
    const worker = this.worker;
    return new Promise((resolve) => {
      let startedAt = performance.now();
      let timer = null;
      const settle = (reply) => {
        clearTimeout(timer);
        this.pending = null;
        resolve(reply);
      };
      this.pending = {
        started: (limitMs) => {
          startedAt = performance.now();
          timer = setTimeout(() => {
            this.stop(worker);
            settle(JSON.stringify({ timedOut: true, millis: performance.now() - startedAt, stdout: this.capture.text() }));
          }, limitMs);
        },
        done: (result) => settle(this.reply(result)),
        failed: (message) => settle(JSON.stringify({ error: message, line: null, millis: performance.now() - startedAt,
          stdout: this.capture.text() })),
      };
      worker.postMessage({ run: line });
    });
  }

  reply(result) {
    if (result.invalid !== undefined) return JSON.stringify({ invalid: result.invalid });
    const stdout = JSON.stringify(this.capture.text());
    if (result.json !== undefined) return `{"value":${result.json},"millis":${result.millis},"stdout":${stdout}}`;
    if (result.wrong !== undefined) {
      return JSON.stringify({ wrong: result.wrong, millis: result.millis, stdout: this.capture.text() });
    }
    return JSON.stringify({ error: result.error, line: result.line, millis: result.millis, stdout: this.capture.text() });
  }

  receive(worker, message) {
    if (worker !== this.worker || !this.pending) return;
    const [kind] = Object.keys(message);
    const handler = this.pending[kind];
    if (handler) handler(message[kind]);
  }

  crashed(worker, message) {
    if (worker !== this.worker) return;
    this.worker = null;
    const pending = this.pending;
    this.pending = null;
    if (pending) pending.failed(message);
  }

  describeCrash(error) {
    if (error && error.code === 'ERR_WORKER_OUT_OF_MEMORY') {
      return `JavaScript heap out of memory: the solution needed more than ${this.heapMb} MB`;
    }
    return common.describe(error);
  }

  stop(worker) {
    if (this.worker === worker) this.worker = null;
    worker.terminate();
  }
}

function worker() {
  const capture = new common.Capture(workerData.capture);
  capture.install();
  process.on('uncaughtException', () => {});
  process.on('unhandledRejection', () => {});
  installSupport(workerData.spec);
  let session = null;
  parentPort.on('message', (message) => {
    if (message.load) {
      const result = load();
      session = result.session;
      parentPort.postMessage({ loaded: result.reply });
    } else if (message.run !== undefined) {
      parentPort.postMessage({ done: session.run(message.run) });
    }
  });
  parentPort.postMessage({ up: true });
}

function installSupport(spec) {
  const listed = support(spec);
  if (listed.includes('ListNode')) globalThis.ListNode = ListNode;
  if (listed.includes('TreeNode')) globalThis.TreeNode = TreeNode;
  if (listed.includes('RandomNode')) globalThis.Node = RandomNode;
  else if (listed.includes('GraphNode')) globalThis.Node = GraphNode;
}

class ListNode {
  constructor(val = 0, next = null) {
    this.val = val;
    this.next = next;
  }
}

class TreeNode {
  constructor(val = 0, left = null, right = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

const RandomNode = class Node {
  constructor(val = 0, next = null, random = null) {
    this.val = val;
    this.next = next;
    this.random = random;
  }
};

const GraphNode = class Node {
  constructor(val = 0, neighbors = []) {
    this.val = val;
    this.neighbors = neighbors;
  }
};

function load() {
  const spec = workerData.spec;
  const className = (spec.kind === 'design' ? (spec.design || {}).className : spec.className) || 'Solution';
  if (!IDENTIFIER.test(className)) {
    return { reply: { signatureError: `Your code must define a class named ${className}` } };
  }
  let names;
  try {
    names = evaluate(workerData.script, [className, 'ListNode', 'TreeNode', 'Node']);
  } catch (error) {
    const at = common.frames(error, workerData.file)[0];
    return { reply: { compileErrors: [{ file: USER_FILE, line: at ? at.line : 1, column: at ? at.column : 1,
      message: common.describe(error) }] } };
  }
  try {
    return { session: new Session(names, spec), reply: { ready: true } };
  } catch (error) {
    if (error instanceof Rejected) return { reply: error.reply };
    throw error;
  }
}

function evaluate(script, names) {
  const code = fs.readFileSync(script, 'utf8');
  const captured = names.map((name) => `${JSON.stringify(name)}: typeof ${name} === "undefined" ? undefined : ${name}`);
  const epilogue = `\n;module.exports[${JSON.stringify(EXPORTS_KEY)}] = { ${captured.join(', ')} };\n`;
  const user = new Module(script, null);
  user.filename = script;
  user.paths = Module._nodeModulePaths(path.dirname(script));
  user._compile(code + epilogue, script);
  return user.exports[EXPORTS_KEY];
}

function userLine(error) {
  const at = common.frames(error, workerData.file)[0];
  return at ? at.line : null;
}

function typeOf(java) {
  const t = String(java || 'void').trim();
  if (t.endsWith('[]')) return arrayOf(typeOf(t.slice(0, -2)));
  if (t.startsWith('List<') && t.endsWith('>')) return arrayOf(typeOf(t.slice(5, -1)));
  if (STRUCTURES.has(t)) return `${t} | null`;
  return SCALARS[t] || t;
}

function arrayOf(element) {
  return element.includes(' ') ? `Array<${element}>` : `${element}[]`;
}

function describeMethod(signature) {
  const params = (signature.params || []).map((p) => `${RESERVED.has(p.name) ? p.name + '_' : p.name}: ${typeOf(p.type)}`);
  return `${signature.method}(${params.join(', ')}): ${typeOf(signature.returns)}`;
}

function invoke(target, cls, name, args) {
  if (typeof target[name] === 'function') return target[name](...args);
  if (typeof cls[name] === 'function') return cls[name](...args);
  throw new TypeError(`${name} is not a function`);
}

class Session {
  constructor(names, spec) {
    this.names = names;
    this.spec = spec;
    this.kind = spec.kind;
    this.support = spec.supportClasses || [];
    this.cls = this.validate();
  }

  validate() {
    if (this.kind === 'design') {
      const design = this.spec.design || {};
      const cls = this.findClass(design.className || 'Solution');
      this.checkConstructor(cls, own(design, 'constructor').params || [], true);
      for (const method of design.methods || []) this.checkMethod(cls, method);
      return cls;
    }
    const cls = this.findClass(this.spec.className || 'Solution');
    this.checkConstructor(cls, [], false);
    this.checkMethod(cls, this.spec.signature || {});
    if (this.kind === 'roundtrip') this.checkMethod(cls, (this.spec.roundtrip || {}).signature || {});
    return cls;
  }

  findClass(name) {
    const cls = this.names[name];
    if (typeof cls !== 'function') throw new Rejected({ signatureError: `Your code must define a class named ${name}` });
    return cls;
  }

  checkMethod(cls, signature) {
    const name = signature.method || '';
    const count = (signature.params || []).length;
    const method = this.findMethod(cls, name);
    if (method === undefined || (typeof method === 'function' && method.length > count)) {
      const message = `Class ${cls.name} has no method ${describeMethod(signature)}. ${SIGNATURE_HINT}`;
      throw new Rejected({ signatureError: message });
    }
  }

  findMethod(cls, name) {
    if (cls.prototype && typeof cls.prototype[name] === 'function') return cls.prototype[name];
    if (typeof cls[name] === 'function') return cls[name];
    const field = new RegExp(`(^|[\\s;{}])(readonly\\s+)?${name}\\s*=`);
    return field.test(Function.prototype.toString.call(cls)) ? true : undefined;
  }

  checkConstructor(cls, params, design) {
    if (cls.length <= params.length) return;
    const message = design ? `Class ${cls.name} needs a constructor with ${params.length} parameter(s)`
      : `Class ${cls.name} needs a constructor without arguments`;
    throw new Rejected({ signatureError: message });
  }

  nodeClass(name) {
    let fallback;
    if (name === 'Node') fallback = this.support.includes('RandomNode') ? RandomNode : GraphNode;
    else fallback = name === 'ListNode' ? ListNode : TreeNode;
    const found = this.names[name];
    return typeof found === 'function' ? found : fallback;
  }

  convert(value, java) {
    const t = String(java).trim();
    if (value === null || value === undefined) return null;
    if (t.endsWith('[]') || t.startsWith('List<')) {
      const inner = t.endsWith('[]') ? t.slice(0, -2) : t.slice(5, -1);
      const list = expectList(value, t);
      return inner.includes('Node') ? list.map((item) => this.convert(item, inner)) : list;
    }
    if (t === 'ListNode') return this.buildList(expectList(value, t));
    if (t === 'TreeNode') return this.buildTree(expectList(value, t));
    if (t === 'Node') return this.buildNode(expectList(value, t));
    return value;
  }

  newNode(name, value) {
    try {
      return new (this.nodeClass(name))(value);
    } catch (error) {
      if (error instanceof TypeError) throw new InvalidInput(`${name} needs a constructor taking a value`);
      throw error;
    }
  }

  buildList(values) {
    let head = null;
    let tail = null;
    for (const value of values) {
      const node = this.newNode('ListNode', value);
      if (head === null) head = node;
      else tail.next = node;
      tail = node;
    }
    return head;
  }

  buildTree(values) {
    if (values.length === 0 || values[0] === null) return null;
    const root = this.newNode('TreeNode', values[0]);
    const queue = [root];
    let k = 1;
    for (let at = 0; at < queue.length && k < values.length; at++) {
      const parent = queue[at];
      for (const side of ['left', 'right']) {
        if (k < values.length && values[k] !== null) {
          const child = this.newNode('TreeNode', values[k]);
          parent[side] = child;
          queue.push(child);
        }
        k++;
      }
    }
    return root;
  }

  buildNode(values) {
    return this.support.includes('RandomNode') ? this.buildRandomList(values) : this.buildGraph(values);
  }

  buildRandomList(values) {
    const nodes = values.map((item) => this.newNode('Node', item[0]));
    nodes.forEach((node, i) => {
      node.next = i + 1 < nodes.length ? nodes[i + 1] : null;
      const target = values[i][1];
      node.random = target === null || target === undefined ? null : nodes[target];
    });
    return nodes.length > 0 ? nodes[0] : null;
  }

  buildGraph(adjacency) {
    if (adjacency.length === 0) return null;
    const nodes = adjacency.map((_, i) => this.newNode('Node', i + 1));
    nodes.forEach((node, i) => { node.neighbors = adjacency[i].map((v) => nodes[v - 1]); });
    return nodes[0];
  }

  arguments(params, data) {
    const refs = this.spec.nodeRefs || {};
    const args = params.map((param) => {
      if (!Object.hasOwn(data, param.name)) throw new InvalidInput(`Missing input value for '${param.name}'`);
      return Object.hasOwn(refs, param.name) ? null : this.convert(data[param.name], param.type);
    });
    this.linkCycle(params, data, args);
    this.resolveNodeRefs(params, refs, data, args);
    return args;
  }

  linkCycle(params, data, args) {
    const cycle = this.spec.cycle;
    if (!cycle) return;
    const position = data[cycle.pos || 'pos'];
    const listName = cycle.list || 'head';
    params.forEach((param, k) => {
      if (param.name !== listName || args[k] === null || position < 0) return;
      const nodes = [];
      for (let node = args[k]; node !== null; node = node.next) nodes.push(node);
      nodes[nodes.length - 1].next = nodes[position];
    });
  }

  resolveNodeRefs(params, refs, data, args) {
    params.forEach((param, k) => {
      if (!Object.hasOwn(refs, param.name)) return;
      const tree = indexOf(params, refs[param.name]);
      args[k] = findInTree(args[tree], data[param.name]);
    });
  }

  prepare(data) {
    if (this.kind === 'design') return this.prepareDesign(data);
    const signature = this.spec.signature;
    const args = this.arguments(signature.params || [], data);
    const name = signature.method;
    if (this.kind === 'roundtrip') return this.prepareRoundtrip(name, args);
    const inPlace = this.spec.inPlace;
    const position = inPlace ? indexOf(signature.params, inPlace) : -1;
    return () => {
      const result = invoke(new this.cls(), this.cls, name, args);
      return this.output(position >= 0 ? args[position] : result, args, signature);
    };
  }

  prepareRoundtrip(encode, args) {
    const decoder = this.spec.roundtrip.signature;
    return () => {
      const encoded = invoke(new this.cls(), this.cls, encode, args);
      const decoded = invoke(new this.cls(), this.cls, decoder.method, [encoded]);
      return emptyIfMissing(decoded, decoder.returns || '');
    };
  }

  prepareDesign(data) {
    const design = this.spec.design;
    const ops = data.ops || [];
    const values = data.args || [];
    const ctorArgs = zip(values[0] || [], own(design, 'constructor').params || [])
      .map(([value, param]) => this.convert(value, param.type));
    const steps = zip(ops.slice(1), values.slice(1)).map(([op, raw]) => {
      const method = (design.methods || []).find((m) => m.method === op);
      if (!method) throw new InvalidInput(`Unknown operation ${op}`);
      const stepArgs = zip(raw || [], method.params || []).map(([value, param]) => this.convert(value, param.type));
      return { name: op, args: stepArgs, isVoid: (method.returns || 'void') === 'void' };
    });
    return () => {
      const target = new this.cls(...ctorArgs);
      const out = [null];
      for (const step of steps) {
        const result = invoke(target, this.cls, step.name, step.args);
        out.push(step.isVoid ? null : toJson(result));
      }
      return out;
    };
  }

  output(value, args, signature) {
    const distinct = this.spec.distinctFrom;
    if (distinct && sharesNodes(value, args[indexOf(signature.params, distinct)])) throw new WrongAnswer(COPY_MESSAGE);
    if (this.spec.output === 'nodeValue') return value === null || value === undefined ? null : toJson(value.val);
    const inPlace = this.spec.inPlace;
    const declared = inPlace ? signature.params[indexOf(signature.params, inPlace)].type : signature.returns || '';
    return emptyIfMissing(value, declared);
  }

  run(line) {
    let request;
    let call;
    try {
      request = JSON.parse(line);
      call = this.prepare(request.input || {});
    } catch (error) {
      if (error instanceof InvalidInput || error instanceof SyntaxError) return { invalid: error.message };
      return { error: common.describe(error), line: userLine(error), millis: 0 };
    }
    parentPort.postMessage({ started: request.limitMs || DEFAULT_LIMIT_MS });
    const start = performance.now();
    let value;
    try {
      value = call();
    } catch (error) {
      const millis = performance.now() - start;
      if (error instanceof WrongAnswer) return { wrong: error.message, millis };
      if (error instanceof Unreadable) return { error: `The answer could not be read: ${error.message}`, line: null, millis };
      return { error: common.describe(error), line: userLine(error), millis };
    }
    const millis = performance.now() - start;
    return { json: JSON.stringify(value), millis };
  }
}

function own(object, key) {
  return object && Object.hasOwn(object, key) ? object[key] || {} : {};
}

function zip(a, b) {
  const n = Math.min(a.length, b.length);
  const out = [];
  for (let i = 0; i < n; i++) out.push([a[i], b[i]]);
  return out;
}

function expectList(value, java) {
  if (!Array.isArray(value)) throw new InvalidInput(`Expected a JSON array for ${java} but got ${JSON.stringify(value)}`);
  return value;
}

function indexOf(params, name) {
  const k = (params || []).findIndex((param) => param.name === name);
  if (k < 0) throw new InvalidInput(`Unknown parameter ${name}`);
  return k;
}

function findInTree(root, value) {
  const stack = root === null || root === undefined ? [] : [root];
  while (stack.length > 0) {
    const node = stack.pop();
    if (node.val === value) return node;
    for (const child of [node.left, node.right]) if (child !== null && child !== undefined) stack.push(child);
  }
  throw new InvalidInput(`No node with value ${value} in the tree`);
}

function emptyIfMissing(value, java) {
  if ((value === null || value === undefined) && STRUCTURES.has(String(java).trim())) return [];
  return toJson(value);
}

function toJson(value, path = new Set()) {
  if (value === null || value === undefined) return null;
  switch (typeof value) {
    case 'boolean':
    case 'string':
      return value;
    case 'number':
      return Number.isFinite(value) ? value : javaDoubleText(value);
    case 'bigint':
      return JSON.rawJSON(value.toString());
    case 'object':
      return objectJson(value, path);
    default:
      return String(value);
  }
}

function objectJson(value, path) {
  const name = value.constructor ? value.constructor.name : '';
  if (STRUCTURES.has(name) && 'val' in value) return structureJson(value, name);
  if (path.has(value)) throw new Unreadable('it contains itself');
  path.add(value);
  try {
    if (Array.isArray(value)) return arrayJson(value, path);
    if (ArrayBuffer.isView(value) && !(value instanceof DataView)) return Array.from(value, (item) => toJson(item, path));
    if (value instanceof Map) {
      const out = {};
      for (const [key, item] of value) out[String(key)] = toJson(item, path);
      return out;
    }
    if (typeof value[Symbol.iterator] === 'function') return Array.from(value, (item) => toJson(item, path));
    const out = {};
    for (const [key, item] of Object.entries(value)) out[key] = toJson(item, path);
    return out;
  } finally {
    path.delete(value);
  }
}

function arrayJson(list, path) {
  let copy = null;
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    const type = typeof item;
    if ((type === 'number' && Number.isFinite(item)) || type === 'string' || type === 'boolean' || item === null) {
      if (copy) copy[i] = item;
      continue;
    }
    if (!copy) copy = list.slice(0, i);
    copy[i] = toJson(item, path);
  }
  return copy || list;
}

function javaDoubleText(value) {
  if (Number.isNaN(value)) return 'NaN';
  return value > 0 ? 'Infinity' : '-Infinity';
}

function structureJson(node, name) {
  if (name === 'ListNode') return linkedListJson(node);
  if (name === 'TreeNode') return treeJson(node);
  if ('random' in node) return randomListJson(node);
  if ('neighbors' in node) return graphJson(node);
  return String(node);
}

function linkedListJson(head) {
  const out = [];
  const seen = new Set();
  while (head !== null && head !== undefined && !seen.has(head) && out.length < MAX_NODES) {
    seen.add(head);
    out.push(toJson(head.val));
    head = head.next;
  }
  return out;
}

function treeJson(root) {
  const out = [];
  const nodes = [root];
  for (let k = 0; k < nodes.length && k < MAX_NODES; k++) {
    const node = nodes[k];
    out.push(node === null || node === undefined ? null : toJson(node.val));
    if (node !== null && node !== undefined) nodes.push(node.left ?? null, node.right ?? null);
  }
  while (out.length > 0 && out[out.length - 1] === null) out.pop();
  return out;
}

function randomListJson(head) {
  const index = new Map();
  const nodes = [];
  while (head !== null && head !== undefined && !index.has(head) && nodes.length < MAX_NODES) {
    index.set(head, nodes.length);
    nodes.push(head);
    head = head.next;
  }
  return nodes.map((node) => {
    const target = node.random;
    return [node.val, target === null || target === undefined ? null : (index.has(target) ? index.get(target) : -1)];
  });
}

function graphJson(start) {
  const byValue = new Map();
  const seen = new Set([start]);
  const queue = [start];
  for (let at = 0; at < queue.length && byValue.size < MAX_GRAPH; at++) {
    const node = queue[at];
    byValue.set(node.val, node);
    for (const neighbor of node.neighbors || []) {
      if (!seen.has(neighbor)) {
        seen.add(neighbor);
        queue.push(neighbor);
      }
    }
  }
  return [...byValue.keys()].sort((a, b) => a - b).map((v) => (byValue.get(v).neighbors || []).map((n) => n.val));
}

function isNode(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) && 'val' in value;
}

function reachable(root) {
  const seen = new Set();
  const stack = isNode(root) ? [root] : [];
  while (stack.length > 0 && seen.size < REACH_LIMIT) {
    const node = stack.pop();
    if (seen.has(node)) continue;
    seen.add(node);
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) stack.push(...value.filter(isNode));
      else if (isNode(value)) stack.push(value);
    }
  }
  return seen;
}

function sharesNodes(answer, original) {
  const before = reachable(original);
  for (const node of reachable(answer)) if (before.has(node)) return true;
  return false;
}

if (isMainThread) main();
else worker();
