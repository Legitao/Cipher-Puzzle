// The text students see is also the program exercised in the Python tests.
export function signalProgram(readings) {
  return `signal = [${readings.slice(0, 4).join(", ")},
          ${readings.slice(4).join(", ")}]
level = 100
for value in signal:
    if value < level:
        level = value
print(level)`;
}

// Previously saved sessions keep their original question and controls.
export function receiverProgram(blocks, update = "received[block] = True\ncount += 1") {
  const body = update
    .split("\n")
    .map((line) => "    " + line)
    .join("\n");
  return `blocks = [${blocks.slice(0, 5).join(", ")},
          ${blocks.slice(5).join(", ")}]
received = [False] * 8
n = len(blocks)
i = 0
count = 0

while i < n and count < 8:
    block = blocks[i]
    i += 1
${body}

if count == 8:
    print("Complete")`;
}
