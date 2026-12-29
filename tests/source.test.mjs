// Source hygiene: a method defined twice in one class silently replaces the first (the later wins), so a new
// scene written under an old name hides the old one. Each class-body method name must appear once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

for (const f of ['src/js/render/renderer.js', 'src/js/main.js', 'src/js/audio/audio.js']) {
  test(`no method is defined twice in ${f}`, () => {
    const seen = new Map(), dup = [];
    readFileSync(new URL('../' + f, import.meta.url), 'utf8').split('\n').forEach((l, i) => {
      const m = /^  (?:async )?([a-zA-Z_$][\w$]*)\s*\([^)]*\)\s*\{/.exec(l); // a method at class-body indentation
      if (!m || ['if', 'for', 'while', 'switch', 'catch', 'function'].includes(m[1])) return;
      if (seen.has(m[1])) dup.push(`${m[1]} (lines ${seen.get(m[1])} and ${i + 1})`); else seen.set(m[1], i + 1);
    });
    assert.deepEqual(dup, []);
  });
}
