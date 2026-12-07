import type { LanguageId } from './languages';

export type TokenKind = 'kw' | 'str' | 'num' | 'comment' | 'type' | 'plain';

export interface Token {
  kind: TokenKind;
  text: string;
}

interface Grammar {
  keywords: Set<string>;
  pattern: RegExp;
  callsArePlain: boolean;
}

const C_COMMENT = String.raw`\/\/.*$|\/\*.*?\*\/`;
const QUOTED = String.raw`"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'`;
const NUMBER = String.raw`\b\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?[a-zA-Z]{0,2}\b`;
const REST = String.raw`\s+|.`;

function grammar(comment: string, string: string, number: string, word: string, keywords: string, callsArePlain = false): Grammar {
  return {
    keywords: new Set(keywords.split(' ')),
    pattern: new RegExp(`(${comment})|(${string})|(${number})|(${word})|(${REST})`, 'g'),
    callsArePlain,
  };
}

const GRAMMARS: Record<LanguageId, Grammar> = {
  java: grammar(
    C_COMMENT,
    QUOTED,
    String.raw`\b\d[\d_]*(?:\.\d+)?[lLdDfF]?\b`,
    String.raw`[A-Za-z_$][\w$]*`,
    'abstract boolean break byte case catch char class continue default do double else enum extends final finally ' +
      'float for if implements import instanceof int interface long new null package private protected public return ' +
      'short static super switch this throw throws true false try var void while record yield',
  ),
  python: grammar(
    '#.*$',
    String.raw`[rRbBfFuU]{0,2}(?:${QUOTED})`,
    NUMBER,
    String.raw`[A-Za-z_]\w*`,
    'False None True and as assert async await break class continue def del elif else except finally for from global ' +
      'if import in is lambda nonlocal not or pass raise return try while with yield match case self cls',
  ),
  csharp: grammar(
    C_COMMENT,
    String.raw`\$?@\$?"(?:""|[^"])*"|\$?${QUOTED}`,
    NUMBER,
    String.raw`@?[A-Za-z_]\w*`,
    'abstract as base bool break byte case catch char checked class const continue decimal default delegate do double ' +
      'else enum event explicit extern false finally fixed float for foreach goto if implicit in int interface internal ' +
      'is lock long namespace new null object operator out override params private protected public readonly ref return ' +
      'sbyte sealed short sizeof stackalloc static string struct switch this throw true try typeof uint ulong unchecked ' +
      'unsafe ushort using virtual void volatile while var get set init async await yield nameof record dynamic when where',
    true,
  ),
  typescript: grammar(
    C_COMMENT,
    String.raw`${QUOTED}|\`(?:\\.|[^\`\\])*\``,
    NUMBER,
    String.raw`[A-Za-z_$][\w$]*`,
    'abstract any as async await boolean break case catch class const constructor continue debugger declare default ' +
      'delete do else enum export extends false finally for from function get if implements import in infer instanceof ' +
      'interface is keyof let module namespace never new null number object of private protected public readonly return ' +
      'set static string super switch symbol this throw true try type typeof undefined unique unknown var void while with yield',
  ),
};

export function tokenizeLine(line: string, language: LanguageId = 'java'): Token[] {
  const { keywords, pattern, callsArePlain } = GRAMMARS[language];
  const tokens: Token[] = [];
  for (const m of line.matchAll(pattern)) {
    const [text, comment, str, num, word] = m;
    if (comment) tokens.push({ kind: 'comment', text });
    else if (str) tokens.push({ kind: 'str', text });
    else if (num) tokens.push({ kind: 'num', text });
    else if (word && keywords.has(word)) tokens.push({ kind: 'kw', text });
    else if (word && /^[A-Z]/.test(word) && !(callsArePlain && line[(m.index ?? 0) + text.length] === '(')) tokens.push({ kind: 'type', text });
    else tokens.push({ kind: 'plain', text });
  }
  return tokens;
}
