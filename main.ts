import * as fs from "node:fs";
import * as path from "node:path";

// Reverse the order of lines in a file.
//
// Lines are separated by "\n" (0x0A) only. A "\r" is ordinary line
// content and is preserved. The work is done on raw bytes so that
// spaces, tabs, empty lines, Unicode and a BOM all pass through
// unchanged.
//
// Rules:
// - Empty input produces empty output.
// - A trailing "\n" terminates the last line; it does not add an
//   extra empty line.
// - A final line without a trailing "\n" still counts as a line.
// - Every output line ends with a single "\n".

export function reverseLines(data: Buffer): Buffer {
  if (data.length === 0) {
    return Buffer.alloc(0);
  }

  // Collect [start, end) ranges for each line, excluding the "\n".
  const ranges: Array<[number, number]> = [];
  let start = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i] === 0x0a) {
      ranges.push([start, i]);
      start = i + 1;
    }
  }
  // Anything after the last "\n" is a final line without a terminator.
  // If the data ended with "\n", start === data.length and there is
  // no extra line.
  if (start < data.length) {
    ranges.push([start, data.length]);
  }

  // Total output size: every line's bytes plus one "\n" per line.
  let total = ranges.length;
  for (const [s, e] of ranges) {
    total += e - s;
  }

  const out = Buffer.alloc(total);
  let pos = 0;
  for (let i = ranges.length - 1; i >= 0; i--) {
    const [s, e] = ranges[i];
    data.copy(out, pos, s, e);
    pos += e - s;
    out[pos] = 0x0a;
    pos += 1;
  }
  return out;
}

function main(): void {
  const arg = process.argv[2];

  if (arg !== undefined) {
    const data = fs.readFileSync(arg);
    process.stdout.write(reverseLines(data));
    return;
  }

  // No argument: read the single .in file in the input directory and
  // write the result to the output directory under the same name
  // with a .out extension. The grader names those directories in
  // MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR; they default to /input
  // and /output.
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const entries = fs
    .readdirSync(inputDir)
    .filter((name) => name.endsWith(".in"))
    .sort();
  if (entries.length !== 1) {
    process.stderr.write(
      `expected exactly one .in file in ${inputDir}, found ${entries.length}\n`,
    );
    process.exitCode = 1;
    return;
  }

  const inputName = entries[0];
  const data = fs.readFileSync(path.join(inputDir, inputName));
  fs.mkdirSync(outputDir, { recursive: true });
  const outputName = inputName.slice(0, -".in".length) + ".out";
  fs.writeFileSync(path.join(outputDir, outputName), reverseLines(data));
}

main();
