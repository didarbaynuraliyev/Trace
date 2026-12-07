'use strict';

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const util = require('node:util');
const { Writable } = require('node:stream');

const STDOUT_LIMIT = 16_384;
const IGNORED = new Set([2355]);
const COMPILER_OPTIONS = [
  '--strict', '--target', 'es2024', '--lib', 'es2025', '--types', '',
  '--module', 'commonjs', '--moduleResolution', 'bundler', '--moduleDetection', 'force',
  '--skipLibCheck', '--sourceMap', '--newLine', 'lf', '--pretty', 'false',
];
const DIAGNOSTIC = /^(.+?)\((\d+),(\d+)\): error TS(\d+): (.*)$/;
const GLOBAL_DIAGNOSTIC = /^error TS(\d+): (.*)$/;

function compile(tsc, files, { cwd, outDir, rootDir }) {
  const args = [...COMPILER_OPTIONS, '--outDir', outDir, '--rootDir', rootDir, ...files];
  return new Promise((resolve, reject) => {
    let output = '';
    const child = spawn(tsc, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.on('error', (error) => reject(new Error(`The TypeScript compiler at ${tsc} could not start: ${error.message}`)));
    child.on('close', (code) => {
      if (code !== 0 && code !== 1 && code !== 2) {
        reject(new Error(`The TypeScript compiler stopped with exit code ${code}: ${output.trim()}`));
        return;
      }
      resolve(diagnostics(output, cwd));
    });
  });
}

function diagnostics(output, cwd) {
  const errors = [];
  for (const line of output.split('\n')) {
    const found = DIAGNOSTIC.exec(line);
    const global = found ? null : GLOBAL_DIAGNOSTIC.exec(line);
    if (found) {
      errors.push({ file: path.resolve(cwd, found[1]), line: Number(found[2]), column: Number(found[3]),
        code: Number(found[4]), message: found[5] });
    } else if (global) {
      throw new Error(`The TypeScript compiler rejected its options: TS${global[1]} ${global[2]}`);
    } else if (/^\s+\S/.test(line) && errors.length > 0) {
      errors[errors.length - 1].message += '\n' + line.trim();
    }
  }
  return errors.filter((error) => !IGNORED.has(error.code));
}

function describe(error) {
  if (error instanceof Error || (error && typeof error === 'object' && 'message' in error && 'name' in error)) {
    const name = String(error.name || 'Error');
    const message = String(error.message ?? '');
    return message ? `${name}: ${message}` : name;
  }
  return `Uncaught ${typeof error === 'string' ? error : util.inspect(error)}`;
}

function frames(error, file) {
  let stack;
  try {
    stack = error && typeof error === 'object' ? String(error.stack ?? '') : '';
  } catch {
    stack = '';
  }
  const found = [];
  const pattern = new RegExp(`${escape(file)}:(\\d+):(\\d+)`, 'g');
  for (const match of stack.matchAll(pattern)) found.push({ line: Number(match[1]), column: Number(match[2]) });
  return found;
}

function escape(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function preferOomKill() {
  try {
    fs.writeFileSync('/proc/self/oom_score_adj', '1000');
  } catch {
    return;
  }
}

class Capture {
  constructor(buffer) {
    this.buffer = buffer;
    this.size = new Int32Array(buffer, 0, 1);
    this.bytes = new Uint8Array(buffer, 4);
  }

  static create() {
    return new Capture(new SharedArrayBuffer(4 + STDOUT_LIMIT));
  }

  reset() {
    Atomics.store(this.size, 0, 0);
  }

  write(text) {
    const used = Atomics.load(this.size, 0);
    if (used >= STDOUT_LIMIT) return;
    const encoded = Buffer.from(String(text), 'utf8');
    const room = Math.min(encoded.length, STDOUT_LIMIT - used);
    this.bytes.set(encoded.subarray(0, room), used);
    Atomics.store(this.size, 0, used + room);
  }

  text() {
    const used = Math.min(Atomics.load(this.size, 0), STDOUT_LIMIT);
    return Buffer.from(this.bytes.slice(0, used)).toString('utf8');
  }

  install() {
    const sink = new Writable({
      decodeStrings: false,
      write: (chunk, encoding, done) => {
        this.write(typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8'));
        done();
      },
    });
    const console = new globalThis.console.Console({ stdout: sink, stderr: sink, colorMode: false });
    globalThis.console = console;
    for (const stream of [process.stdout, process.stderr]) {
      stream.write = (chunk, encoding, done) => {
        this.write(typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8'));
        if (typeof encoding === 'function') encoding();
        else if (typeof done === 'function') done();
        return true;
      };
    }
  }
}

function lines(stream, onLine, onEnd) {
  let pending = '';
  stream.setEncoding('utf8');
  stream.on('data', (chunk) => {
    pending += chunk;
    let at = pending.indexOf('\n');
    while (at >= 0) {
      onLine(pending.slice(0, at));
      pending = pending.slice(at + 1);
      at = pending.indexOf('\n');
    }
  });
  stream.on('end', () => {
    if (pending.trim()) onLine(pending);
    onEnd();
  });
}

module.exports = { STDOUT_LIMIT, compile, describe, frames, preferOomKill, Capture, lines };
