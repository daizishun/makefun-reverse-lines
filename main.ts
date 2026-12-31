'use strict';

const fs = require('node:fs');
const path = require('node:path');

// Two ways in: with a file path argument, write the result to stdout.
// With no argument (the grader), read the only file in /input and write
// the answer to /output with the same id and a .out extension.
let inputPath = process.argv[2];
let outputPath = null;
if (!inputPath) {
  const names = fs.readdirSync('/input').filter((n) => n.endsWith('.in'));
  inputPath = path.join('/input', names[0]);
  outputPath = path.join('/output', names[0].slice(0, -3) + '.out');
  fs.mkdirSync('/output', { recursive: true });
}

const input = fs.readFileSync(inputPath);

let output;
if (input.length === 0) {
  output = Buffer.alloc(0);
} else {
  // Record [start, end) byte ranges for each line, excluding the '\n'
  // separators. A trailing '\n' terminates the last line; it does not
  // create an extra empty line. Working on bytes preserves every
  // character exactly, including '\r' and multi-byte UTF-8 sequences.
  const starts = [];
  const ends = [];
  let start = 0;
  for (let i = 0; i < input.length; i++) {
    if (input[i] === 0x0a) {
      starts.push(start);
      ends.push(i);
      start = i + 1;
    }
  }
  if (start < input.length) {
    starts.push(start);
    ends.push(input.length);
  }

  const lineCount = starts.length;
  const hasTrailingNewline = input[input.length - 1] === 0x0a;
  output = Buffer.alloc(input.length + (hasTrailingNewline ? 0 : 1));

  let offset = 0;
  for (let i = lineCount - 1; i >= 0; i--) {
    const length = ends[i] - starts[i];
    input.copy(output, offset, starts[i], ends[i]);
    offset += length;
    output[offset++] = 0x0a;
  }
}

if (outputPath) {
  fs.writeFileSync(outputPath, output);
} else {
  process.stdout.write(output);
}
