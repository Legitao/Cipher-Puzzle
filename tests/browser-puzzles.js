// Work only with the student-visible clues.
import { solve } from "./solve.js";
export const titles = [
  "Identify the station",
  "Repair the signal",
  "Scramble the report",
  "Send a coded reply",
  "Guide the relay drone",
  "Request the storm photo",
];
export const kinds = ["morse", "repair", "fence", "shift", "flight", "request"];
export const submitLabel = (i) =>
  i === 1 ? "Check signal" : i === 5 ? "Send request" : i === 4 ? "Check route" : "Check answer";
export const topics = [
  "Reading Morse code",
  "Bit rotation and XOR",
  "The three-rail fence cipher",
  "The Caesar cipher",
  "Following directions",
  "Combining two ciphers",
];
export const noBases =
  /\b(?:hex|hexadecimal|binary|byte|ASCII|majority voting|number bases?|base[- ]?(?:2|10|16))\b/i;
export async function readPuzzle(page, i) {
  const data = {};
  const codes = (selector) => page.locator(selector + " code").allTextContents();
  switch (i) {
    case 0:
      data.signals = (await codes(".incomingMorse")).map((group) =>
        group.replaceAll("•", ".").replaceAll("−", "-"),
      );
      break;
    case 1:
      data.bits = (await codes(".inputBits")).join("");
      data.mask = (await codes(".maskBits")).join("");
      data.direction = (await page.locator(".rotateRule").textContent()).match(
        /Rotate (left|right) by 2/,
      )[1];
      break;
    case 2:
      data.report = (await codes(".reportWord")).join("");
      break;
    case 3:
      [data.station, data.shift] = await codes(".signalPair");
      data.shift = Number(data.shift);
      break;
    case 4: {
      data.commands = await page.locator(".flightPlan strong").allTextContents();
      const arrows = { "↑": "Up", "→": "Right", "↓": "Down", "←": "Left" };
      data.facing = arrows[await page.locator(".droneStart span").textContent()];
      data.grid = await page
        .locator(".flightMap button")
        .evaluateAll((tiles) =>
          tiles
            .map((t) => (t.classList.contains("droneStart") ? "@" : t.firstChild.textContent))
            .join(""),
        );
      break;
    }
    case 5:
      [data.image, data.shift] = await codes(".signalPair");
      data.shift = Number(data.shift);
      break;
    default:
      throw Error("Unknown stage");
  }
  return { kind: kinds[i], data };
}
export async function fillPuzzle(page, i, answer) {
  answer ??= solve(await readPuzzle(page, i));
  if (i === 1) {
    const switches = page.locator(".signalWorkbench .switches button");
    const current = await switches.allTextContents();
    const expected = answer.replace("/", "");
    for (const [j, bit] of current.entries()) {
      if (bit !== expected[j]) await switches.nth(j).click();
    }
  } else if (i === 4) {
    const reset = page.getByRole("button", { name: "Reset", exact: true });
    if (await reset.isEnabled()) await reset.click();
    for (const letter of answer)
      await page.getByRole("button", { name: new RegExp("^" + letter + ", row ") }).click();
  } else await page.locator("#answer").fill(answer);
  return answer;
}

export function workedAnswer(i, answer) {
  if (i !== 1) return answer;
  const output = answer.split("/")[1];
  return output.slice(0, 4) + " " + output.slice(4);
}
