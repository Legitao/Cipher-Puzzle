import { shiftWord, rails } from "./puzzles.js";
import { marks } from "../src/morse.js";

function correspond(from, to) {
  return Array.from(from, (item, i) => item + " → " + to[i]).join(" · ");
}

function flightSteps({ grid, facing, commands }, answer) {
  const directions = ["up", "right", "down", "left"];
  let heading = directions.indexOf(facing.toLowerCase());
  return commands.map((command, i) => {
    heading = (heading + { Ahead: 0, Right: 1, Left: 3 }[command]) % 4;
    const index = grid.indexOf(answer[i]);
    return (
      command +
      " → move " +
      directions[heading] +
      " to " +
      answer[i] +
      " (row " +
      (Math.floor(index / 4) + 1) +
      ", column " +
      ((index % 4) + 1) +
      ")."
    );
  });
}

// These steps are returned only for an authenticated, independent teacher sample.
export function solutionFor({ kind, data, answer }) {
  let steps;
  switch (kind) {
    case "morse":
      steps = [
        "Match each group with one complete entry in the Morse chart.",
        correspond(data.signals.map(marks), answer),
        "Read the letters in order to get the call sign " + answer + ".",
      ];
      break;
    case "repair": {
      const [rotated, corrected] = answer.split("/");
      const left = data.direction === "left";
      const wrapped = left ? data.bits.slice(0, 2) : data.bits.slice(-2);
      const flips = Array.from(data.mask, (bit, i) => (bit === "1" ? i + 1 : null)).filter(Boolean);
      return {
        result: corrected.slice(0, 4) + " " + corrected.slice(4),
        steps: [
          "Rotate " +
            data.direction +
            " by two places. Move the " +
            (left ? "first" : "last") +
            " pair, " +
            wrapped +
            ", to the " +
            (left ? "end" : "front") +
            ". Keep the pair in order.",
          "The rotated row is " + rotated + ".",
          "Read the mask from the left. Flip columns " +
            flips.join(", ") +
            " and copy the remaining bits.",
          rotated + " XOR " + data.mask + " gives " + corrected + ".",
        ],
      };
    }
    case "rail": {
      const [top, bottom] = rails(data.report);
      steps = [
        "Letters 1, 3 and 5 form the top rail, " + top + ".",
        "Letters 2 and 4 form the bottom rail, " + bottom + ".",
        "Join the rows to get " + top + " + " + bottom + " → " + answer + ".",
      ];
      break;
    }
    case "shift":
      steps = [
        "Count " +
          data.shift +
          " places forward from each letter. Start at zero and continue at A after Z.",
        correspond(data.station, answer),
      ];
      break;
    case "drone":
      steps = [
        "Start facing " + data.facing.toLowerCase() + ". Turn from the drone’s point of view.",
        ...flightSteps(data, answer),
      ];
      break;
    case "request": {
      const shifted = shiftWord(data.image, data.shift);
      const [top, bottom] = rails(shifted);
      steps = [
        "Shift each letter forward by " + data.shift + ".",
        correspond(data.image, shifted),
        "The shifted ID is " + shifted + ". Take letters 1 and 3 for the top rail, " + top + ".",
        "Take letters 2 and 4 for the bottom rail, " +
          bottom +
          ". Send " +
          top +
          " + " +
          bottom +
          " → " +
          answer +
          ".",
      ];
      break;
    }
    default:
      throw new Error("Missing preview solution");
  }
  return { result: answer, steps };
}
