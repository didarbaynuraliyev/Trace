import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { vi } from 'vitest';

const STEP = 100;

export interface HookHandle<T> {
  readonly current: T;
  rerender: () => Promise<void>;
  unmount: () => Promise<void>;
}

const mounted = new Set<Root>();

export async function renderHook<T>(hook: () => T): Promise<HookHandle<T>> {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  if (typeof window === 'undefined') vi.stubGlobal('window', globalThis);
  let value: T | undefined;
  function Probe() {
    value = hook();
    return null;
  }
  const root = createRoot(fakeContainer());
  mounted.add(root);
  await act(async () => root.render(createElement(Probe)));
  return {
    get current() {
      return value as T;
    },
    rerender: () => act(async () => root.render(createElement(Probe))),
    unmount: () => unmount(root),
  };
}

export async function advance(ms: number): Promise<void> {
  const steps = Math.max(1, Math.ceil(ms / STEP));
  for (let step = 0; step < steps; step++) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(Math.min(STEP, ms - step * STEP));
    });
  }
}

export async function cleanup(): Promise<void> {
  for (const root of [...mounted]) await unmount(root);
}

async function unmount(root: Root): Promise<void> {
  if (!mounted.delete(root)) return;
  await act(async () => root.unmount());
}

// React DOM reads only these fields when the rendered component returns null, so hooks run in Node without a DOM.
function fakeContainer(): Element {
  const ignore = () => undefined;
  const view = { document: { activeElement: null }, HTMLIFrameElement: class {} };
  const document = { nodeType: 9, defaultView: view, addEventListener: ignore, removeEventListener: ignore };
  const container = {
    nodeType: 1,
    tagName: 'DIV',
    namespaceURI: 'http://www.w3.org/1999/xhtml',
    ownerDocument: document,
    addEventListener: ignore,
    removeEventListener: ignore,
  };
  return container as unknown as Element;
}
