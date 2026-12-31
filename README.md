# Reverse the lines of a file

Node 22 program for the make.fun bounty "First to pass: reverse the lines
of a file".

## Usage

```sh
node main.js <input-file>
```

Reads a UTF-8 text file (at most 1,000,000 lines and 64 MiB, lines
separated by `\n`) and writes its lines to standard output in reverse
order, each line followed by a single `\n`. An empty input produces
empty output. Every line keeps exactly the characters it had in the
input, including any carriage returns.

## Tests

```sh
node test.js
```
