import type { LanguageId } from '../lib/languages';

export type Difficulty = 'easy' | 'medium' | 'hard';
export type ProgressStatus = 'new' | 'attempted' | 'solved';
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
export type ProblemKind = 'function' | 'roundtrip' | 'design' | 'project';

export interface ProblemSummary {
  number: number;
  slug: string;
  title: string;
  difficulty: Difficulty;
  available: boolean;
  approaches: number;
  status: ProgressStatus;
  solvedClean: boolean;
  updatedAt: string | null;
  solvedAt: string | null;
  kind: ProblemKind;
  languages: string[];
  availableInLanguage: boolean;
}

export interface Category {
  id: string;
  title: string;
  summary: string;
  problems: ProblemSummary[];
}

export interface Stats {
  total: number;
  available: number;
  solved: number;
  solvedClean: number;
  attempted: number;
  timeSpentSec: number;
}

export interface Roadmap {
  language: LanguageId;
  languages: string[];
  categories: Category[];
  stats: Stats;
}

export interface Param {
  name: string;
  type: string;
}

export interface Example {
  input: Record<string, Json>;
  expected: Json;
  explanation: string | null;
}

export interface HintView {
  title: string;
  body: string;
  visual: { example: number; until: string | null; caption: string | null } | null;
}

export interface Neighbor {
  slug: string;
  title: string;
}

export interface Approach {
  id: string;
  title: string;
  time: string;
  space: string;
  tle: boolean;
  oom: boolean;
  verdict: string;
  explanation: string;
  code: string;
}

export interface ProblemDetail {
  number: number;
  slug: string;
  title: string;
  difficulty: Difficulty;
  categoryId: string;
  categoryTitle: string;
  statement: string;
  examples: Example[];
  pattern: string | null;
  complexity: { time: string; space: string } | null;
  signature: { method: string; params: Param[]; returns: string } | null;
  starterCode: string;
  hints: HintView[];
  solution: {
    explanation: string;
    code: string;
    bestTitle: string | null;
    bestWhy: string | null;
    approaches: Approach[];
    files: SourceFile[];
  };
  previous: Neighbor | null;
  next: Neighbor | null;
  kind: ProblemKind;
  files: SourceFile[];
  language: LanguageId;
  languages: string[];
}

export interface SourceFile {
  name: string;
  content: string;
  editable: boolean;
}

export interface Progress {
  slug: string;
  language: LanguageId;
  status: ProgressStatus;
  code: string | null;
  notes: string | null;
  hintsRevealed: number;
  solutionViewed: boolean;
  solvedClean: boolean;
  timeSpentSec: number;
  firstSolvedAt: string | null;
}

export interface ProgressUpdate {
  code?: string;
  notes?: string;
  hintsRevealed?: number;
  solutionViewed?: boolean;
  addSeconds?: number;
}

export interface Attempt {
  id: number;
  language: LanguageId;
  status: string;
  passed: number | null;
  total: number | null;
  runtimeMs: number | null;
  code: string;
  createdAt: string;
}

export type JudgeStatus =
  | 'accepted'
  | 'wrong_answer'
  | 'time_limit'
  | 'runtime_error'
  | 'compile_error'
  | 'signature_error'
  | 'invalid_input'
  | 'internal_error';

export interface TestResult {
  label: string;
  hidden: boolean;
  status: 'passed' | 'skipped' | JudgeStatus;
  input: Record<string, Json>;
  expected: Json;
  actual: Json;
  timeMs: number | null;
  stdout: string | null;
  error: string | null;
  errorLine: number | null;
  errorFile?: string | null;
  group?: string | null;
}

export interface CompileError {
  file: string | null;
  line: number;
  column: number;
  message: string;
}

export interface JudgeResult {
  status: JudgeStatus;
  message: string | null;
  mode: 'run' | 'submit' | null;
  passed: number | null;
  total: number | null;
  runtimeMs: number | null;
  tests: TestResult[] | null;
  compileErrors: CompileError[] | null;
}

export type Rep = number | string | boolean | null | { r: string } | { ch: string };

export interface HeapNode {
  k: 'array' | 'list' | 'set' | 'map' | 'deque' | 'stack' | 'pq' | 'str' | 'text' | 'obj';
  type: string;
  len?: number;
  v?: unknown;
  f?: Record<string, Rep>;
}

export interface TraceStep {
  line: number;
  event: 'line' | 'return' | 'exception';
  stack: { method: string; line: number; locals?: Record<string, Rep> }[];
  heap: Record<string, HeapNode>;
  ret?: Rep;
  exception?: string;
}

export interface TraceResult {
  status: 'ok' | 'truncated' | 'runtime_error' | 'compile_error' | 'invalid_input' | 'internal_error';
  message: string | null;
  input: Record<string, Json> | null;
  result: Json;
  error: string | null;
  errorLine: number | null;
  stdout: string | null;
  compileErrors: CompileError[] | null;
  steps: TraceStep[] | null;
}

export interface SystemInfo {
  runner: string;
  javaVersion: string;
  languages: string[];
}
