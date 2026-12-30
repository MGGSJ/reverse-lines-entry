"""Reverse the order of lines in a UTF-8 text file.

Protocol: MAKEFUN_INPUT_FILE/MAKEFUN_OUTPUT_FILE take priority; otherwise
argv[1] is the input path and the result goes to stdout; otherwise the sole
file in /input is read and written to /output/<stem>.out.

Line semantics: lines are separated/terminated by '\\n'. A trailing '\\n' is
the terminator of the last line, not an extra empty line, so "a\\nb\\n" has
lines a and b and yields "b\\na\\n", while "a\\n\\n" has lines a and "" and
yields "\\na\\n". Empty input yields empty output. '\\r' is ordinary line
content and is preserved. Every output line is followed by '\\n'.
"""

import os
import sys


def transform(data: bytes) -> bytes:
    if not data:
        return b""
    lines = data.split(b"\n")
    if data.endswith(b"\n"):
        lines.pop()
    return b"\n".join(reversed(lines)) + b"\n"


def main() -> None:
    input_env = os.environ.get("MAKEFUN_INPUT_FILE")
    output_env = os.environ.get("MAKEFUN_OUTPUT_FILE")

    if input_env:
        with open(input_env, "rb") as fh:
            data = fh.read()
        output_path = output_env
    elif len(sys.argv) > 1:
        with open(sys.argv[1], "rb") as fh:
            data = fh.read()
        output_path = output_env
    else:
        names = sorted(os.listdir("/input"))
        if not names:
            return
        name = names[0]
        with open(os.path.join("/input", name), "rb") as fh:
            data = fh.read()
        if output_env:
            output_path = output_env
        else:
            stem = name[:-3] if name.endswith(".in") else os.path.splitext(name)[0]
            output_path = os.path.join("/output", stem + ".out")

    result = transform(data)
    if output_path:
        parent = os.path.dirname(output_path)
        if parent:
            os.makedirs(parent, exist_ok=True)
        with open(output_path, "wb") as fh:
            fh.write(result)
    else:
        sys.stdout.buffer.write(result)


if __name__ == "__main__":
    main()
