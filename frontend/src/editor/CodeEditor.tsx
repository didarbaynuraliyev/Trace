import Editor, { type OnMount } from '@monaco-editor/react';
import { useEffect, useRef, useState } from 'react';
import type { CompileError } from '../api/types';
import { Spinner } from '../components/ui';
import { DEFAULT_LANGUAGE, languageInfo, type LanguageId } from '../lib/languages';
import { applyEditorTheme, EDITOR_FONT, monaco } from './monaco';

export interface EditorMarker {
  line: number;
  column?: number;
  message: string;
}

export function toMarkers(errors: CompileError[] | null | undefined, file = languageInfo(DEFAULT_LANGUAGE).file): EditorMarker[] {
  return (errors ?? []).filter((e) => e.file === null || e.file === file).map((e) => ({
    line: e.line,
    column: e.column,
    message: e.message,
  }));
}

export function CodeEditor({
  value,
  onChange,
  markers,
  onRun,
  onSubmit,
  revealLine,
  path,
  readOnly = false,
  language = DEFAULT_LANGUAGE,
  label = `${languageInfo(language).name} code editor`,
}: {
  value: string;
  onChange: (code: string) => void;
  markers: EditorMarker[];
  onRun: () => void;
  onSubmit: () => void;
  revealLine: { line: number; nonce: number } | null;
  path?: string;
  readOnly?: boolean;
  language?: LanguageId;
  label?: string;
}) {
  const [themeName] = useState(applyEditorTheme);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const actions = useRef({ onRun, onSubmit });
  actions.current = { onRun, onSubmit };

  useEffect(() => {
    const model = editorRef.current?.getModel();
    if (!model) return;
    monaco.editor.setModelMarkers(model, 'trace', markers.map((m) => ({
      severity: monaco.MarkerSeverity.Error,
      message: m.message,
      startLineNumber: m.line,
      endLineNumber: m.line,
      startColumn: m.column ?? 1,
      endColumn: m.column ? m.column + 1 : model.getLineMaxColumn(Math.min(m.line, model.getLineCount())),
    })));
  }, [markers, path]);

  useEffect(() => {
    if (!revealLine || !editorRef.current) return;
    editorRef.current.revealLineInCenter(revealLine.line);
    editorRef.current.setPosition({ lineNumber: revealLine.line, column: 1 });
    editorRef.current.focus();
  }, [revealLine]);

  const onMount: OnMount = (editor) => {
    editorRef.current = editor;
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => actions.current.onSubmit());
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Quote, () => actions.current.onRun());
  };

  return (
    <Editor
      language={languageInfo(language).editor}
      theme={themeName}
      value={value}
      path={path}
      onChange={(v) => {
        if (!readOnly) onChange(v ?? '');
      }}
      onMount={onMount}
      loading={<Spinner label="Loading editor" />}
      options={{
        fontFamily: EDITOR_FONT,
        fontSize: 14,
        lineHeight: 22,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        padding: { top: 12, bottom: 12 },
        tabSize: 4,
        automaticLayout: true,
        fixedOverflowWidgets: true,
        quickSuggestions: false,
        suggestOnTriggerCharacters: false,
        wordBasedSuggestions: 'off',
        parameterHints: { enabled: false },
        renderLineHighlight: 'line',
        hideCursorInOverviewRuler: true,
        overviewRulerBorder: false,
        smoothScrolling: true,
        cursorSmoothCaretAnimation: 'on',
        bracketPairColorization: { enabled: true },
        guides: { bracketPairs: false, indentation: true },
        ariaLabel: label,
        readOnly,
        domReadOnly: readOnly,
      }}
    />
  );
}
