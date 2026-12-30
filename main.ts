// Reverse the order of lines in a text file, byte-exactly.
//
// Protocol: MAKEFUN_INPUT_FILE/MAKEFUN_OUTPUT_FILE take priority; otherwise
// argv[2] is the input path and the result goes to stdout; otherwise the
// sole file in /input is read and written to /output/<stem>.out.
//
// Line semantics: lines are separated/terminated by '\n'. A trailing '\n'
// terminates the last line rather than adding an empty one, so "a\nb\n"
// yields "b\na\n" while "a\n\n" yields "\na\n". Empty input stays empty.
// '\r' is ordinary line content and is preserved. Every output line is
// followed by '\n'.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

function transform(data: Buffer): Buffer {
  if (data.length === 0) return data;
  const lines: Buffer[] = [];
  let start = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i] === 10) {
      lines.push(data.subarray(start, i));
      start = i + 1;
    }
  }
  if (start < data.length) lines.push(data.subarray(start));
  lines.reverse();
  return Buffer.concat(lines.flatMap((line) => [line, Buffer.from([10])]));
}

const inputEnv = process.env.MAKEFUN_INPUT_FILE;
const outputEnv = process.env.MAKEFUN_OUTPUT_FILE;
let inputPath: string;
let outputPath: string | undefined;

if (inputEnv) {
  inputPath = inputEnv;
  outputPath = outputEnv;
} else if (process.argv[2]) {
  inputPath = process.argv[2];
  outputPath = outputEnv;
} else {
  const names = readdirSync("/input").sort();
  if (names.length === 0) process.exit(0);
  const name = names[0];
  inputPath = join("/input", name);
  if (outputEnv) {
    outputPath = outputEnv;
  } else {
    const stem = name.endsWith(".in")
      ? name.slice(0, -3)
      : name.replace(/\.[^.]*$/, "");
    outputPath = join("/output", stem + ".out");
  }
}

const result = transform(readFileSync(inputPath));
if (outputPath) {
  const parent = dirname(outputPath);
  if (parent) mkdirSync(parent, { recursive: true });
  writeFileSync(outputPath, result);
} else {
  process.stdout.write(result);
}
