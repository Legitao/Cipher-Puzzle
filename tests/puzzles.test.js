import { test } from "node:test";
import assert from "node:assert/strict";
import { generateSets } from "../server/puzzles.js";
import { normalize } from "../server/normalize.js";
import { solve } from "./solve.js";

test("6,144 randomized puzzles have unique solutions and no same-stage repeats", () => {
  for (let i = 0; i < 32; i++) {
    const sets = generateSets(32);
    for (const set of sets) {
      assert.equal(set.length, 6);
      assert.equal(new Set(set.map((p) => p.answer)).size, 6);
      for (const puzzle of set) {
        assert.equal(solve(puzzle), puzzle.answer);
        assert.equal(normalize(puzzle.kind, puzzle.answer), puzzle.answer);
        assert.ok(puzzle.hint && puzzle.title);
      }
      const [station, repair, rails, reply, map, photo] = set;
      assert.deepEqual(
        set.map((p) => p.kind),
        ["morse", "repair", "fence", "shift", "flight", "request"],
      );
      assert.equal(station.data.signals.length, 4);
      for (const group of station.data.signals) assert.match(group, /^[.-]{1,4}$/);
      assert.match(station.answer, /^[A-Z]{4}$/);
      const { bits, direction, mask } = repair.data;
      const [turned, corrected] = repair.answer.split("/");
      assert.ok(["left", "right"].includes(direction));
      for (const row of [bits, mask, turned, corrected]) {
        assert.match(row, /^[01]{8}$/);
        assert.equal(row.match(/1/g).length, 4);
      }
      const wrapped = direction === "left" ? bits.slice(0, 2) : bits.slice(-2);
      assert.notEqual(wrapped, "00");
      assert.notEqual(bits.slice(0, 4), bits.slice(4));
      assert.notEqual(turned, bits);
      assert.notEqual(turned, corrected);
      assert.notEqual(corrected, bits);
      assert.notEqual(mask, bits);
      assert.ok(mask.slice(0, 4).includes("1") && mask.slice(4).includes("1"));
      assert.match(rails.data.report, /^[A-Z]{8}$/);
      assert.match(rails.answer, /^[A-Z]{8}$/);
      assert.notEqual(rails.answer, rails.data.report);
      assert.equal(reply.data.station, station.answer);
      assert.ok(reply.data.shift >= 2 && reply.data.shift <= 7);
      assert.match(reply.answer, /^[A-Z]{4}$/);
      assert.match(map.data.grid, /^[A-Z@]{25}$/);
      assert.equal(new Set(map.data.grid).size, 25);
      assert.equal(new Set(map.answer).size, 6);
      assert.deepEqual([...map.data.commands].sort(), [
        "Ahead",
        "Ahead",
        "Left",
        "Left",
        "Right",
        "Right",
      ]);
      assert.ok(["Down", "Right", "Left"].includes(map.data.facing));
      assert.match(map.answer, /^[A-Z]{6}$/);
      assert.match(photo.data.image, /^[A-Z]{4}$/);
      assert.notEqual(photo.data.image[1], photo.data.image[2]);
      assert.notEqual(photo.data.shift, reply.data.shift);
      assert.ok(photo.data.shift >= 2 && photo.data.shift <= 7);
      assert.match(photo.answer, /^[A-Z]{4}$/);
      assert.notEqual(photo.answer, photo.data.image);
    }
    assert.equal(new Set(sets.map((s) => s[1].data.bits)).size, 32);
    for (const i of [0, 1])
      assert.equal(new Set(sets.map((s) => s[1].answer.split("/")[i])).size, 32);
    assert.equal(new Set(sets.map((set) => set[5].data.image)).size, 32);
    for (let stage = 0; stage < 6; stage++) {
      assert.equal(new Set(sets.map((set) => JSON.stringify(set[stage].data))).size, 32);
      assert.equal(new Set(sets.map((set) => set[stage].answer)).size, 32);
    }
  }
});

test("accept equivalent answers and reject incomplete or malformed entries", () => {
  const valid = [
    ["repair", "00011011/01001011", "00011011/01001011"],
    ["morse", " N ova ", "NOVA"],
    ["vote", "s n o w y", "SNOWY"],
    ["rail", "rdo ai", "RDOAI"],
    ["fence", "wx yz abcd", "WXYZABCD"],
    ["drone", "T b E g", "TBEG"],
    ["flight", "T b E g k R", "TBEGKR"],
    ["request", "No cr", "NOCR"],
    ["battery", "073 %", "73"],
    ["battery", "100", "100"],
    ["battery", "0", "0"],
    ["channel", "0x6b", "6B"],
    ["channel", "e3", "E3"],
    ["station", " Lu na ", "LUNA"],
    ["shift", "D a B Z", "DABZ"],
    ["mask", "1011 0010", "10110010"],
    ["uplink", " 49 5a 45 4f ", "495A454F"],
    ["uplink", "495a454f", "495A454F"],
    ["filename", " cloud.Raw ", "CLOUD"],
    ["flags", "img-530", "530"],
    ["memory", "38,400", "38400"],
    ["memory", "004000", "4000"],
    ["pixels", "01".repeat(24) + "1", "01".repeat(24) + "1"],
    ["link", "rle-0042", "RLE-42"],
    ["signal", " 042 ", "42"],
    ["signal", "100", "100"],
    ["python", "70c", "07C"],
    [undefined, "0010", "0010"],
  ];
  for (const [kind, input, expected] of valid) assert.equal(normalize(kind, input), expected);
  const invalid = [
    ["repair", "01001011"],
    ["repair", "0001101101001011"],
    ["repair", "00011011/0100101X"],
    ["repair", "1234/00001111"],
    ["repair", "STORM"],
    ["morse", "...."],
    ["vote", "ECHO"],
    ["rail", "23514"],
    ["fence", "RDOAI"],
    ["drone", "A7JK"],
    ["flight", "TBEG"],
    ["request", "49 50 51 52"],
    ["request", "NOCRX"],
    ["battery", "101"],
    ["battery", "2.4"],
    ["battery", "35%%"],
    ["channel", "00C"],
    ["channel", "G1"],
    ["station", "CAB"],
    ["station", "12AB"],
    ["shift", "SHIFT"],
    ["mask", "0012 0010"],
    ["mask", "1111111"],
    ["uplink", "00 11 22"],
    ["uplink", "5 555 55 55"],
    ["uplink", "4455455G"],
    ["filename", " .RAW"],
    ["flags", "1234"],
    ["memory", "5,2000"],
    ["memory", "5e4"],
    ["memory", "100.5"],
    ["pixels", "0".repeat(48)],
    ["pixels", "X".repeat(49)],
    ["signal", "101"],
    ["signal", "42.0"],
    ["signal", "12A"],
    ["signal", "42 34"],
    ["signal", ""],
    ["python", "44B"],
    ["python", "09A"],
    ["python", "12"],
    ["python", "45E"],
    ["link", "ZIP-12.0"],
    ["link", "7Z-12"],
    ["link", "RAW"],
    [undefined, "110"],
    ["other", "1234"],
  ];
  for (const [kind, input] of invalid) {
    assert.equal(normalize(kind, input), null);
    for (const malformed of [undefined, 1234, null, {}, []])
      assert.equal(normalize(kind, malformed), null);
  }
});

import { rankTeams, finalPoints } from "../src/standings.js";
test("scores outrank time, tied seconds share rank, unused seats stay off the board", () => {
  const result = rankTeams({
    started: 2000,
    teams: [
      { seat: 5, name: "Last", score: 50, finished: null },
      { seat: 3, name: "Fourth", score: 56, finished: 45000 },
      { seat: 2, name: "Second", score: 56, finished: 43001 },
      { seat: 1, name: "Tie", score: 56, finished: 43999 },
      { seat: 4, name: "First", score: 60, finished: 60000 },
      { seat: 6, name: null, score: 0 },
    ],
  });
  assert.deepEqual(
    result.map((t) => [t.name, t.rank]),
    [
      ["First", 1],
      ["Tie", 2],
      ["Second", 2],
      ["Fourth", 4],
      ["Last", 5],
    ],
  );
});

test("scores convert to 1-5 final points, plus one for finishing first", () => {
  const cases = [
    [-2, 1],
    [0, 1],
    [1, 2],
    [6, 2],
    [10, 2],
    [22, 2],
    [23, 3],
    [30, 3],
    [37, 3],
    [38, 4],
    [50, 4],
    [52, 4],
    [53, 5],
    [54, 5],
    [60, 5],
  ];
  for (const [score, points] of cases) {
    assert.equal(finalPoints(score), points, "score " + score);
    assert.equal(finalPoints(score, true), points + 1, "first with score " + score);
  }
});

test("the bonus goes to the earliest finisher, is shared in a tied second, and needs a finish", () => {
  const first = (...finishes) =>
    rankTeams({
      started: 2000,
      teams: finishes.map((finished, i) => ({ seat: i, name: "T" + i, score: 10 * i, finished })),
    })
      .filter((t) => t.first)
      .map((t) => t.name)
      .sort();
  assert.deepEqual(first(9000, 12000, null), ["T0"]);
  assert.deepEqual(first(9001, 9999, 10000), ["T0", "T1"]);
  assert.deepEqual(first(null, null), []);
});
