import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { LanguageId } from '../lib/languages';
import { LanguagePicker } from './LanguagePicker';

const render = (offered: string[], value: LanguageId, wanted: LanguageId = value) =>
  renderToStaticMarkup(createElement(LanguagePicker, { offered, value, wanted, onChange: () => undefined }));

const options = (html: string) => [...html.matchAll(/<option value="([a-z]+)"( selected="")?>([^<]+)<\/option>/g)].map((m) => [m[1], m[3], !!m[2]]);

describe('the language picker', () => {
  it('lists only the languages the problem offers, in a fixed order, with the current one chosen', () => {
    const html = render(['typescript', 'java', 'python'], 'python');

    expect(html).toContain('<select');
    expect(html).toContain('Language');
    expect(options(html)).toEqual([
      ['java', 'Java', false],
      ['python', 'Python', true],
      ['typescript', 'TypeScript', false],
    ]);
  });

  it('shows the language as plain text when there is nothing to choose', () => {
    const html = render(['java'], 'java');

    expect(html).not.toContain('<select');
    expect(html).toContain('Java');
  });

  it('says when the problem is not written in the preferred language yet', () => {
    expect(render(['java'], 'java', 'csharp')).toContain('Not in C# yet');
    expect(render(['java', 'python'], 'python')).not.toContain('yet');
  });
});
