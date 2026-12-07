import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import { cssVar } from '../lib/theme';
import EditorWorker from './editor.worker.ts?worker';

self.MonacoEnvironment = { getWorker: () => new EditorWorker() };
loader.config({ monaco });

function highlightTypeScriptWithoutItsLanguageWorker() {
  monaco.typescript.typescriptDefaults.setModeConfiguration({});
  monaco.typescript.typescriptDefaults.setDiagnosticsOptions({ noSemanticValidation: true, noSyntaxValidation: true });
}

highlightTypeScriptWithoutItsLanguageWorker();

export const EDITOR_FONT = "'IBM Plex Mono', ui-monospace, 'SF Mono', Menlo, monospace";

if (typeof document !== 'undefined' && document.fonts) {
  void document.fonts.load("400 14px 'IBM Plex Mono'").then(() => monaco.editor.remeasureFonts());
}

export function hex6(value: string): string {
  const v = value.trim();
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])([0-9a-f])?$/i.exec(v);
  if (!short) return v;
  return `#${short.slice(1).filter(Boolean).map((c) => c + c).join('')}`;
}

const color = (name: string) => hex6(cssVar(name));
const token = (name: string) => color(name).replace('#', '');

export function applyEditorTheme(): string {
  const name = 'trace';
  const base = 'vs-dark';
  try {
    monaco.editor.defineTheme(name, {
      base,
      inherit: true,
      rules: [
        { token: 'keyword', foreground: token('--c-kw') },
        { token: 'string', foreground: token('--c-str') },
        { token: 'number', foreground: token('--c-num') },
        { token: 'comment', foreground: token('--c-comment'), fontStyle: 'italic' },
        { token: 'type', foreground: token('--c-type') },
        { token: 'type.identifier', foreground: token('--c-type') },
      ],
      colors: {
        'editor.background': color('--c-panel'),
        'editor.foreground': color('--c-fg'),
        'editorLineNumber.foreground': color('--c-fg-3'),
        'editorLineNumber.activeForeground': color('--c-accent'),
        'editor.lineHighlightBackground': color('--c-panel-2'),
        'editor.selectionBackground': `${color('--c-accent')}33`,
        'editorCursor.foreground': color('--c-accent'),
        'editorIndentGuide.background1': color('--c-line'),
        'editorWidget.background': color('--c-raised'),
        'editorWidget.border': color('--c-line-strong'),
        'editorBracketHighlight.foreground1': color('--c-medium'),
        'editorBracketHighlight.foreground2': color('--c-kw'),
        'editorBracketHighlight.foreground3': color('--c-type'),
        'editorBracketHighlight.unexpectedBracket.foreground': color('--c-bad'),
        'editorOverviewRuler.border': color('--c-panel'),
      },
    });
    return name;
  } catch {
    return base;
  }
}

export { monaco };
