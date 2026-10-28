export type TokenKind = 'kw' | 'str' | 'num' | 'comment' | 'type' | 'plain';

export interface Token {
  kind: TokenKind;
  text: string;
}

const KEYWORDS = new Set(
  ('abstract boolean break byte case catch char class continue default do double else enum extends final finally ' +
    'float for if implements import instanceof int interface long new null package private protected public return ' +
    'short static super switch this throw throws true false try var void while record yield')
    .split(' '),
);

const PATTERN =
  /(\/\/.*$|\/\*.*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d[\d_]*(?:\.\d+)?[lLdDfF]?\b)|([A-Za-z_$][\w$]*)|(\s+|.)/g;

export function tokenizeLine(line: string): Token[] {
  const tokens: Token[] = [];
  for (const m of line.matchAll(PATTERN)) {
    const [text, comment, str, num, word] = m;
    if (comment) tokens.push({ kind: 'comment', text });
    else if (str) tokens.push({ kind: 'str', text });
    else if (num) tokens.push({ kind: 'num', text });
    else if (word && KEYWORDS.has(word)) tokens.push({ kind: 'kw', text });
    else if (word && /^[A-Z]/.test(word)) tokens.push({ kind: 'type', text });
    else tokens.push({ kind: 'plain', text });
  }
  return tokens;
}
