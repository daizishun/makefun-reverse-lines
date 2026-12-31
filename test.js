'use strict';

const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reverse-lines-test-'));
const inputPath = path.join(dir, 'input.txt');
const program = path.join(__dirname, 'main.js');

function run(input) {
  fs.writeFileSync(inputPath, input);
  return execFileSync(process.execPath, [program, inputPath], {
    maxBuffer: 128 * 1024 * 1024,
  });
}

const cases = [
  ['empty file', '', ''],
  ['single line, no trailing newline', 'hello', 'hello\n'],
  ['single line, trailing newline', 'hello\n', 'hello\n'],
  ['three lines', 'one\ntwo\nthree\n', 'three\ntwo\none\n'],
  ['no trailing newline', 'one\ntwo\nthree', 'three\ntwo\none\n'],
  ['empty line in middle', 'one\n\nthree\n', 'three\n\none\n'],
  ['trailing empty line', 'one\n\n', '\none\n'],
  ['only a newline', '\n', '\n'],
  ['CRLF preserved', 'one\r\ntwo\r\n', 'two\r\none\r\n'],
  ['bare CR inside line preserved', 'a\rb\nc\n', 'c\na\rb\n'],
  ['unicode preserved', '你好\n🌏世界\ncafé\n', 'café\n🌏世界\n你好\n'],
  ['tabs and spaces preserved', '  a\t \n b \n', ' b \n  a\t \n'],
];

for (const [name, input, expected] of cases) {
  const actual = run(Buffer.from(input, 'utf8'));
  assert.deepStrictEqual(actual, Buffer.from(expected, 'utf8'), name);
  console.log(`ok - ${name}`);
}

// Boundary: 1,000,000 lines.
{
  const lines = new Array(1_000_000);
  for (let i = 0; i < lines.length; i++) lines[i] = `line-${i}`;
  const input = Buffer.from(lines.join('\n') + '\n', 'utf8');
  const started = Date.now();
  const actual = run(input);
  const elapsedMs = Date.now() - started;
  const expected = Buffer.from(lines.reverse().join('\n') + '\n', 'utf8');
  assert.deepStrictEqual(actual, expected, '1,000,000 lines');
  console.log(`ok - 1,000,000 lines (${input.length} bytes, ${elapsedMs} ms)`);
}

// Boundary: just under 64 MiB in a few very long lines.
{
  const mib = 1024 * 1024;
  const a = 'a'.repeat(21 * mib);
  const b = 'b'.repeat(21 * mib);
  const c = 'c'.repeat(21 * mib);
  const input = Buffer.from(`${a}\n${b}\n${c}\n`, 'utf8');
  assert.ok(input.length < 64 * mib);
  const started = Date.now();
  const actual = run(input);
  const elapsedMs = Date.now() - started;
  const expected = Buffer.from(`${c}\n${b}\n${a}\n`, 'utf8');
  assert.deepStrictEqual(actual, expected, 'near 64 MiB');
  console.log(`ok - near 64 MiB (${input.length} bytes, ${elapsedMs} ms)`);
}

fs.rmSync(dir, { recursive: true, force: true });
console.log('all tests passed');
