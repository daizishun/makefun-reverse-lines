import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const mainTs = path.join(here, "main.ts");

function run(input) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "reverse-lines-"));
  const file = path.join(dir, "input.txt");
  try {
    fs.writeFileSync(file, input);
    const result = spawnSync(process.execPath, [mainTs, file], {
      maxBuffer: 128 * 1024 * 1024,
    });
    assert.equal(result.status, 0, result.stderr?.toString());
    return result.stdout;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function check(input, expected) {
  const actual = run(Buffer.from(input, "utf8"));
  assert.deepEqual(actual, Buffer.from(expected, "utf8"));
}

test("empty file produces empty output", () => {
  check("", "");
});

test("single line with trailing newline", () => {
  check("hello\n", "hello\n");
});

test("single line without trailing newline gets one added", () => {
  check("hello", "hello\n");
});

test("multiple lines are reversed", () => {
  check("one\ntwo\nthree\n", "three\ntwo\none\n");
});

test("multiple lines, last line without trailing newline", () => {
  check("one\ntwo\nthree", "three\ntwo\none\n");
});

test("empty line in the middle is preserved", () => {
  check("one\n\nthree\n", "three\n\none\n");
});

test("trailing empty line is preserved", () => {
  check("one\ntwo\n\n", "\ntwo\none\n");
});

test("only one newline is one empty line", () => {
  check("\n", "\n");
});

test("two newlines are two empty lines", () => {
  check("\n\n", "\n\n");
});

test("CRLF: the \\r stays as line content", () => {
  check("one\r\ntwo\r\n", "two\r\none\r\n");
});

test("bare CR inside a line is preserved", () => {
  check("a\rb\nc\n", "c\na\rb\n");
});

test("trailing CR without newline is preserved", () => {
  check("one\ntwo\r", "two\r\none\n");
});

test("Unicode is preserved", () => {
  check("你好\n世界 🌍\ncafé\n", "café\n世界 🌍\n你好\n");
});

test("tabs and leading/trailing spaces are preserved", () => {
  check("  spaced  \n\ttabbed\t\n", "\ttabbed\t\n  spaced  \n");
});

test("BOM is preserved as part of the first line", () => {
  check("\ufefffirst\nsecond\n", "second\n\ufefffirst\n");
});

test("1,000,000 lines", () => {
  const n = 1_000_000;
  const lines = new Array(n);
  for (let i = 0; i < n; i++) lines[i] = `line ${i}`;
  const input = Buffer.from(lines.join("\n") + "\n", "utf8");
  const expected = Buffer.from(lines.reverse().join("\n") + "\n", "utf8");
  const actual = run(input);
  assert.equal(actual.length, expected.length);
  assert.ok(actual.equals(expected));
});
