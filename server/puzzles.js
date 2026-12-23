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
const reports = (
  "CLOUD STORM FRONT GUSTS FLOOD WINDS SMOKE FROST MISTY CLEAR SUNNY HUMID " +
  "FOGGY RAINY SNOWY WINDY SLEET BROOK " +
  "BANDS WAVES SURGE SWELL BLAST DRIFT SHORE SLOPE RIDGE " +
  "FIELD LIGHT SHINE FLASH STARS NIGHT NORTH SOUTH DELTA DUNES WATER " +
  "TRAIL COAST MARSH OCEAN RIVER CLIFF BEACH HILLS LAKES PEAKS"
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
  const [top, bottom] = rails(report);
  return {
    kind: "rail",
    title: "Scramble the report",
    data: { report },
    hint:
      "The top rail gets the first, third and fifth letters, which gives you " +
      top +
      ". Now add the second and fourth letters.",
    answer: top + bottom,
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
// Work out the shape first, then place it anywhere it fits on the map.
// With two steps ahead and one turn in each direction the drone travels
// along two perpendicular directions, with at most three steps on either axis.
function flight(code) {
  const facing = pick(headings);
  const commands = shuffled(["Ahead", "Ahead", "Left", "Right"]);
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
  function offset(axis) {
    const points = path.map((p) => p[axis]);
    const min = Math.min(...points);
    return pick(range(4 - Math.max(...points) + min)) - min;
  }
  const left = offset(0),
    top = offset(1);
  const cells = path.map(([x, y]) => (y + top) * 4 + x + left);
  const grid = shuffled(Array.from(alphabet).filter((c) => !code.includes(c))).slice(0, 16);
  cells.forEach((index, i) => {
    grid[index] = ("@" + code)[i];
  });
  return {
    kind: "drone",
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
// Scrambled location codes give the map four different letters without requiring
// a guessable dictionary word. Reserve a different route for every team.
const routes = [...stations, ...images]
  .filter((word) => new Set(word).size === 4)
  .map((word) => word[2] + word[0] + word[3] + word[1]);

export function generateSets(count) {
  const calls = shuffled(stations),
    weather = shuffled(reports),
    names = shuffled(photos);
  const available = new Set(routes);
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
    const route = pick(
      [...available].filter((code) => ![station, coded.answer, final.answer].includes(code)),
    );
    available.delete(route);
    return [callSign(station), makeSignal(), scramble(report), coded, flight(route), final];
  });
}

// Teams with a previously saved receiver question keep its corrected hint.
export const receiverHint =
  "Trace the loop until count reaches 8. Cross each ID off a list of 0–7 only once. Which fix checks the flag before marking the block as received?";
