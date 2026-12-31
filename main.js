'use strict';

const fs = require('node:fs');

const input = fs.readFileSync(process.argv[2]);

if (input.length === 0) {
  process.exit(0);
}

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
const output = Buffer.alloc(input.length + (hasTrailingNewline ? 0 : 1));

let offset = 0;
for (let i = lineCount - 1; i >= 0; i--) {
  const length = ends[i] - starts[i];
  input.copy(output, offset, starts[i], ends[i]);
  offset += length;
  output[offset++] = 0x0a;
}

process.stdout.write(output);
