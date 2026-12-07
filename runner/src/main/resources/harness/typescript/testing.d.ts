declare module "node:test" {
    interface TestContext {
        readonly name: string;
        readonly fullName: string;
        diagnostic(message: string): void;
        skip(message?: string): void;
        todo(message?: string): void;
    }

    interface SuiteContext {
        readonly name: string;
    }

    interface TestOptions {
        timeout?: number;
        skip?: boolean | string;
        todo?: boolean | string;
        only?: boolean;
    }

    type TestFn = (t: TestContext) => void | Promise<void>;
    type SuiteFn = (s: SuiteContext) => void;
    type HookFn = (t: TestContext) => void | Promise<void>;

    interface TestFunction {
        (name: string, fn?: TestFn): Promise<void>;
        (name: string, options: TestOptions, fn?: TestFn): Promise<void>;
        (fn: TestFn): Promise<void>;
        skip(name: string, fn?: TestFn): Promise<void>;
        todo(name: string, fn?: TestFn): Promise<void>;
        only(name: string, fn?: TestFn): Promise<void>;
    }

    interface SuiteFunction {
        (name: string, fn: SuiteFn): Promise<void>;
        (name: string, options: TestOptions, fn: SuiteFn): Promise<void>;
        skip(name: string, fn?: SuiteFn): Promise<void>;
        todo(name: string, fn?: SuiteFn): Promise<void>;
        only(name: string, fn?: SuiteFn): Promise<void>;
    }

    export const test: TestFunction;
    export const it: TestFunction;
    export const describe: SuiteFunction;
    export const suite: SuiteFunction;
    export function before(fn: HookFn): void;
    export function after(fn: HookFn): void;
    export function beforeEach(fn: HookFn): void;
    export function afterEach(fn: HookFn): void;
    export default test;
}

declare module "node:assert" {
    type ErrorCheck = (new (...args: any[]) => Error) | RegExp | ((error: unknown) => boolean) | object;

    function assert(value: unknown, message?: string | Error): asserts value;

    namespace assert {
        class AssertionError extends Error {
            actual: unknown;
            expected: unknown;
            operator: string;
            generatedMessage: boolean;
            code: "ERR_ASSERTION";
            constructor(options: { message?: string; actual?: unknown; expected?: unknown; operator?: string });
        }

        function ok(value: unknown, message?: string | Error): asserts value;
        function fail(message?: string | Error): never;
        function equal(actual: unknown, expected: unknown, message?: string | Error): void;
        function notEqual(actual: unknown, expected: unknown, message?: string | Error): void;
        function strictEqual<T>(actual: unknown, expected: T, message?: string | Error): asserts actual is T;
        function notStrictEqual(actual: unknown, expected: unknown, message?: string | Error): void;
        function deepEqual(actual: unknown, expected: unknown, message?: string | Error): void;
        function notDeepEqual(actual: unknown, expected: unknown, message?: string | Error): void;
        function deepStrictEqual<T>(actual: unknown, expected: T, message?: string | Error): asserts actual is T;
        function notDeepStrictEqual(actual: unknown, expected: unknown, message?: string | Error): void;
        function partialDeepStrictEqual(actual: unknown, expected: unknown, message?: string | Error): void;
        function throws(block: () => unknown, error?: ErrorCheck, message?: string | Error): void;
        function doesNotThrow(block: () => unknown, message?: string | Error): void;
        function rejects(block: (() => Promise<unknown>) | Promise<unknown>, error?: ErrorCheck, message?: string | Error): Promise<void>;
        function doesNotReject(block: (() => Promise<unknown>) | Promise<unknown>, message?: string | Error): Promise<void>;
        function match(value: string, regExp: RegExp, message?: string | Error): void;
        function doesNotMatch(value: string, regExp: RegExp, message?: string | Error): void;

        const strict: typeof assert;
    }

    export = assert;
}

declare module "node:assert/strict" {
    import assert = require("node:assert");
    export = assert;
}
