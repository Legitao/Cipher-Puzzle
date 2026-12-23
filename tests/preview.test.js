import { test } from "node:test";
import assert from "node:assert/strict";
import { generateSets } from "../server/puzzles.js";
import { solutionFor } from "../server/solutions.js";
import { codebook, solve } from "./solve.js";
import { titles, kinds, noBases, workedAnswer } from "./browser-puzzles.js";
import { morse } from "../src/morse.js";

test("all six teacher solutions show the steps and match independently solved answers", () => {
  for (let trial = 0; trial < 5; trial++) {
    for (const questions of generateSets(32)) {
      const steps = (p) => solutionFor(p).steps.join(" ");
      for (const [i, p] of questions.entries()) {
        assert.equal(p.kind, kinds[i]);
        assert.equal(p.title, titles[i]);
        assert.equal(solutionFor(p).result, workedAnswer(i, solve(p)));
        assert.ok(solutionFor(p).steps.length >= 2);
        assert.doesNotMatch(steps(p), /undefined|NaN/);
        assert.doesNotMatch([p.title, p.hint, steps(p)].join(" "), noBases);
      }
      const [call, signal, rail, reply, map, final] = questions;
      for (let i = 0; i < 4; i++)
        assert.ok(steps(reply).includes(call.answer[i] + " → " + reply.answer[i]));
      for (let i = 0; i < 6; i++) {
        const cell = map.data.grid.indexOf(map.answer[i]);
        assert.ok(
          steps(map).includes(
            "to " +
              map.answer[i] +
              " (row " +
              (Math.floor(cell / 5) + 1) +
              ", column " +
              ((cell % 5) + 1) +
              ")",
          ),
        );
      }
      const [rotated, output] = solve(signal).split("/");
      const flips = Array.from(signal.data.mask, (digit, i) => (digit === "1" ? i + 1 : 0)).filter(
        Boolean,
      );
      assert.ok(steps(signal).includes(rotated));
      assert.ok(steps(signal).includes(output));
      assert.ok(steps(signal).includes(flips.join(", ")));
      assert.ok(steps(signal).includes(signal.data.direction));
      assert.ok(signal.hint.includes(rotated));
      assert.ok(!signal.hint.includes(output));
      assert.ok(rail.hint.includes(rail.answer.slice(0, 2)));
      assert.ok(!rail.hint.includes(rail.answer.slice(2, 6)));
      const rows = [rail.answer.slice(0, 2), rail.answer.slice(2, 6), rail.answer.slice(6)];
      assert.ok(steps(rail).includes(rows.join(" + ")));
      const shifted = solve({
        kind: "shift",
        data: { station: final.data.image, shift: final.data.shift },
      });
      assert.notEqual(shifted, final.answer);
      assert.ok(steps(final).includes("shifted ID is " + shifted));
      assert.ok(final.hint.includes(shifted));
    }
  }
});

test("Morse chart, rail diagram, wraparound, relative directions and final example agree with the rules", () => {
  assert.equal(Object.keys(morse).join(""), "ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  assert.deepEqual(Object.values(morse), codebook);
  const examples = [
    ["morse", { signals: ["...", "---", "..."] }, "SOS"],

    ["fence", { report: "ABCDEFGH" }, "AEBDFHCG"],
    ["shift", { station: "BOX", shift: 3 }, "ERA"],
    [
      "flight",
      { facing: "Down", grid: "ABCD@EFGHIJKLMNO", commands: ["Left", "Ahead", "Right", "Ahead"] },
      "EFJN",
    ],
    ["request", { image: "LAMP", shift: 2 }, "NOCR"],
    ["request", { image: "WXYZ", shift: 4 }, "ACBD"],
  ];
  for (const [kind, data, answer] of examples) {
    assert.equal(solve({ kind, data }), answer);
    assert.equal(solutionFor({ kind, data, answer }).result, answer);
  }
});

test("left and right rotations keep the wrapped pair in order, and XOR uses the rotated row", () => {
  for (const [direction, expected] of [
    ["left", "10110001/01100101"],
    ["right", "00011011/11001111"],
  ]) {
    const data = { bits: "01101100", mask: "11010100", direction };
    const example = { kind: "repair", data, answer: expected };
    assert.equal(solve(example), expected);
    assert.equal(solutionFor(example).result, workedAnswer(1, expected));
  }
  const example = "1001";
  const turned = example.slice(2) + example.slice(0, 2);
  assert.equal(turned, "0110");
  assert.equal(solve({ kind: "mask", data: { bits: turned, mask: "0101" } }), "0011");
});
