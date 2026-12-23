import { morse, marks } from "../src/morse.js";

// Only the current question's title, kind and data are sent to a team.
// All six questions are generated together, once, when the teacher creates a room.
function shuffled(items) {
  const result = [...items];
  const draws = crypto.getRandomValues(new Uint32Array(result.length));
  for (let i = result.length - 1; i > 0; --i) {
    const j = draws[i] % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const range = (n) => Array.from({ length: n }, (_, i) => i);
const pick = (items) => items[crypto.getRandomValues(new Uint32Array(1))[0] % items.length];
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
// Eight letters fill three rails in a full zigzag and a half.
const reports = (
  "SNOWFALL RAINFALL DOWNPOUR FORECAST HUMIDITY MOISTURE BLIZZARD CYCLONES MONSOONS TWISTERS " +
  "RAINBOWS SUNSHINE SUNLIGHT OVERCAST PRESSURE ALTITUDE LATITUDE SEASHORE MOUNTAIN LANDFALL " +
  "DAYLIGHT MIDNIGHT TWILIGHT HEADWIND TAILWIND SNOWBANK ICEBERGS GLACIERS WETLANDS CURRENTS " +
  "RAINDROP SNOWPACK FREEZING FLOODING DRENCHED HEATWAVE SEAWATER HIGHLAND LOWLANDS RIVERBED " +
  "SANDBARS SNOWLINE DEWPOINT"
).split(" ");
const shifts = [2, 3, 4, 5, 6, 7];

// These four-letter words remain distinct across all the shifts we use.
const stations =
  "NOVA LUNA ECHO IBIS LYNX KIWI HAWK DOVE WOLF WREN IRIS ONYX RUBY JADE BEAR LION MULE PUMA HARE LARK CRAB KITE SEAL MARS JAZZ BLUE CYAN GOLD NAVY RUST SAGE MINT TEAL ROSE VINE PINE OAKS BELL DUNE COVE FERN REED MOSS WISP SILK VELA ZERO ORCA WILD".split(
    " ",
  );
const images =
  "WIND GALE RAIN SNOW DUST MIST HAIL HAZE SAND DUSK DAWN NOON MOON STAR GLOW WAVE TIDE SURF REEF ROCK LAKE PEAK HILL ISLE LEAF PATH TREE PALM CALM LENS ARCH CAPE BEAM DARK EAST WEST VIEW LAND FLOW POOL HEAT GUST SEAS WAKE BEND CORE BOLT ZONE DEEP".split(
    " ",
  );

// A historical letter-shift exercise using the given key. Never used for app security.
export const shiftWord = (word, amount) =>
  Array.from(word, (letter) =>
    String.fromCharCode(65 + ((letter.charCodeAt(0) - 65 + amount) % 26)),
  ).join("");
export function rails(word) {
  const rows = ["", ""];
  for (let i = 0; i < word.length; i++) rows[i % 2] += word[i];
  return rows;
}
// Down and back up again: rows 1, 2, 3, 2, 1, 2, 3, 2.
export function threeRails(word) {
  const rows = ["", "", ""];
  Array.from(word).forEach((letter, i) => (rows[[0, 1, 2, 1][i % 4]] += letter));
  return rows;
}

function callSign(station) {
  const signals = Array.from(station, (c) => morse[c]);
  return {
    kind: "morse",
    title: "Identify the station",
    data: { signals },
    hint:
      "The first pattern, " +
      marks(signals[0]) +
      ", is " +
      station[0] +
      ". Now find the next pattern in the chart. Check the number of dots and dashes, and their order.",
    answer: station,
  };
}

// Every row has four switches on. Exclude repeating halves so turning left
// and right never gives the same result. At least one 1 must wrap around.
const bitRow = (n) => n.toString(2).padStart(8, "0");
const balanced = range(256).filter((n) => bitRow(n).split("1").length === 5);
const rotations = balanced.flatMap((n) => {
  const bits = bitRow(n);
  if (bits.slice(0, 4) === bits.slice(4)) return [];
  return ["left", "right"].flatMap((direction) => {
    const left = direction === "left";
    const wrapped = left ? bits.slice(0, 2) : bits.slice(-2);
    if (wrapped === "00") return [];
    const rotated = left ? bits.slice(2) + wrapped : wrapped + bits.slice(0, -2);
    return [{ bits, direction, rotated, wrapped }];
  });
});

// One set of pools per room. Each earlier team rules out at most three
// of the 100 rotations. Of 36 balanced XOR results for a given rotation,
// at most 31 have been used and at most four more are excluded below.
function signalFactory() {
  const inputs = new Set(),
    turns = new Set(),
    results = new Set(),
    masks = new Set();
  return () => {
    const { bits, direction, rotated, wrapped } = pick(
      rotations.filter((row) => !inputs.has(row.bits) && !turns.has(row.rotated)),
    );
    const value = parseInt(rotated, 2);
    const choices = balanced.filter((n) => {
      const m = n ^ value;
      return (
        !results.has(n) &&
        bitRow(n) !== bits &&
        bitRow(m) !== bits &&
        m !== 15 &&
        m !== 240 &&
        balanced.includes(m)
      );
    });
    const fresh = choices.filter((n) => !masks.has(value ^ n));
    const result = pick(fresh.length ? fresh : choices);
    const mask = bitRow(result ^ value);
    inputs.add(bits);
    turns.add(rotated);
    results.add(result);
    masks.add(result ^ value);
    const first = mask.indexOf("1");
    const from = direction === "left" ? "first" : "last";
    const to = direction === "left" ? "end" : "front";
    return {
      kind: "repair",
      title: "Repair the signal",
      data: { bits, direction, mask },
      hint:
        "Move the " +
        from +
        " two bits (" +
        wrapped +
        ") to the " +
        to +
        ". The rotated row is " +
        rotated +
        ". The first 1 in the mask is in column " +
        (first + 1) +
        ", so change the " +
        rotated[first] +
        " there to a " +
        bitRow(result)[first] +
        ".",
      answer: rotated + "/" + bitRow(result),
    };
  };
}

function scramble(report) {
  const rows = threeRails(report);
  return {
    kind: "fence",
    title: "Scramble the report",
    data: { report },
    hint:
      "The top rail gets letters 1 and 5, which gives you " +
      rows[0] +
      ". The middle rail gets letters 2, 4, 6 and 8, and the bottom rail gets letters 3 and 7.",
    answer: rows.join(""),
  };
}

function reply(station, shift) {
  const answer = shiftWord(station, shift);
  return {
    kind: "shift",
    title: "Send a coded reply",
    data: { station, shift },
    hint:
      "Start at " +
      station[0] +
      " and count " +
      shift +
      " steps forward to get " +
      answer[0] +
      ". Now do the same with " +
      station[1] +
      ". Remember, A comes after Z.",
    answer,
  };
}

const headings = ["Up", "Right", "Down", "Left"];
const vectors = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
const mapSize = 5;
// Four turns and two steps ahead. Never start facing up, where the drone's
// left and right match the map. Draw again if a route would leave the map
// or cross itself, so that every landing square is different.
function flightPath() {
  for (;;) {
    const facing = pick(headings.slice(1));
    const commands = shuffled(["Ahead", "Ahead", "Left", "Left", "Right", "Right"]);
    let direction = headings.indexOf(facing),
      x = 0,
      y = 0;
    const path = [[0, 0]];
    for (const command of commands) {
      direction = (direction + { Left: 3, Ahead: 0, Right: 1 }[command]) % 4;
      const [dx, dy] = vectors[direction];
      x += dx;
      y += dy;
      path.push([x, y]);
    }
    const fits = [0, 1].every((axis) => {
      const points = path.map((p) => p[axis]);
      return Math.max(...points) - Math.min(...points) < mapSize;
    });
    if (fits && new Set(path.map(String)).size === path.length) return { facing, commands, path };
  }
}
function flight(code) {
  const { facing, commands, path } = flightPath();
  function offset(axis) {
    const points = path.map((p) => p[axis]);
    const min = Math.min(...points);
    return pick(range(mapSize - Math.max(...points) + min)) - min;
  }
  const left = offset(0),
    top = offset(1);
  const cells = path.map(([x, y]) => (y + top) * mapSize + x + left);
  // The route and start replace seven tiles. The other 18 come from the 20 unused letters.
  const spare = shuffled(Array.from(alphabet).filter((c) => !code.includes(c)));
  const grid = range(mapSize * mapSize).map((i) => {
    const step = cells.indexOf(i);
    return step < 0 ? spare.pop() : ("@" + code)[step];
  });
  return {
    kind: "flight",
    title: "Guide the relay drone",
    data: { grid: grid.join(""), facing, commands },
    hint:
      "The drone starts out facing " +
      facing.toLowerCase() +
      ". The first command, " +
      commands[0] +
      ", takes it to " +
      code[0] +
      ". For the next command, remember that it’s still facing the way it just moved.",
    answer: code,
  };
}

function requestPhoto(image, shift) {
  const shifted = shiftWord(image, shift);
  const [top, bottom] = rails(shifted);
  return {
    kind: "request",
    title: "Request the storm photo",
    data: { image, shift },
    hint:
      "After the Caesar shift, " +
      image +
      " becomes " +
      shifted +
      ". Now write its first and third letters, then its second and fourth.",
    answer: top + bottom,
  };
}

// Removing repeated middle letters ensures the final transposition always changes
// the shifted ID. All valid shifted IDs are distinct, even across different shifts.
const photos = images.filter((name) => name[1] !== name[2]);
// Consonants only, so that a route never spells a word.
const routeLetters = Array.from("BCDFGHJKLMNPQRSTVWXYZ");

export function generateSets(count) {
  const calls = shuffled(stations),
    weather = shuffled(reports),
    names = shuffled(photos);
  const routes = new Set();
  while (routes.size < count) routes.add(shuffled(routeLetters).slice(0, 6).join(""));
  const flights = [...routes];
  const makeSignal = signalFactory();
  return range(count).map((i) => {
    const station = calls[i],
      report = weather[i],
      image = names[i];
    const coded = reply(station, pick(shifts));
    const keys = shifts.filter((n) => {
      const answer = rails(shiftWord(image, n)).join("");
      return n !== coded.data.shift && answer !== station && answer !== coded.answer;
    });
    const final = requestPhoto(image, pick(keys));
    return [callSign(station), makeSignal(), scramble(report), coded, flight(flights[i]), final];
  });
}

// Teams with a previously saved receiver question keep its corrected hint.
export const receiverHint =
  "Trace the loop until count reaches 8. Cross each ID off a list of 0–7 only once. Which fix checks the flag before marking the block as received?";
