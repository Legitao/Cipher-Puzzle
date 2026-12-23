// Derive each submission using only information shown on the team's screen.
import assert from "node:assert/strict";
function move(text, n) {
  const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const rotated = abc.slice(n) + abc.slice(0, n);
  return Array.from(text, (c) => rotated[abc.indexOf(c)]).join("");
}

// Independent reference table in A–Z order.
export const codebook =
  ".- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --..".split(
    " ",
  );
function follow({ grid, facing, commands }) {
  const n = Math.sqrt(grid.length);
  assert.ok(Number.isInteger(n));
  const right = { [-n]: 1, 1: n, [n]: -1, "-1": -n };
  const left = { [-n]: -1, 1: -n, [n]: 1, "-1": n };
  let pos = grid.indexOf("@");
  assert.notEqual(pos, -1);
  let step = { Up: -n, Down: n, Left: -1, Right: 1 }[facing];
  return commands
    .map((command) => {
      if (command === "Left") step = left[step];
      else if (command === "Right") step = right[step];
      else assert.equal(command, "Ahead");
      const next = pos + step;
      if (Math.abs(step) === 1) assert.equal(Math.floor(next / n), Math.floor(pos / n));
      assert.ok(next >= 0 && next < grid.length);
      pos = next;
      assert.notEqual(grid[pos], "@");
      return grid[pos];
    })
    .join("");
}
export function solve({ kind, data }) {
  switch (kind) {
    case "morse":
      return data.signals
        .map((signal) => {
          const i = codebook.indexOf(signal);
          assert.notEqual(i, -1);
          return "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[i];
        })
        .join("");
    case "repair": {
      assert.ok(["left", "right"].includes(data.direction));
      const start = data.direction === "left" ? 2 : data.bits.length - 2;
      const turned = Array.from(
        data.bits,
        (_, i) => data.bits[(i + start) % data.bits.length],
      ).join("");
      const out = Array.from(turned, (digit, i) => (digit === data.mask[i] ? "0" : "1")).join("");
      return turned + "/" + out;
    }
    case "vote":
      return [...data.copies[0]]
        .map((_, i) => {
          const group = data.copies.map((copy) => copy[i]).sort();
          assert.equal(new Set(group).size, 2);
          return group[1];
        })
        .join("");
    case "rail":
      return [0, 2, 4, 1, 3].map((i) => data.report[i]).join("");
    case "fence": {
      assert.equal(data.report.length, 8);
      return [0, 4, 1, 3, 5, 7, 2, 6].map((i) => data.report[i]).join("");
    }
    case "drone":
    case "flight":
      return follow(data);
    case "request": {
      const word = move(data.image, data.shift);
      return [0, 2, 1, 3].map((i) => word[i]).join("");
    }
    case "battery":
      return String(parseInt(data.bits, 2));
    case "channel":
      return [data.bits.slice(0, 4), data.bits.slice(4)]
        .map((part) => "0123456789ABCDEF"[parseInt(part, 2)])
        .join("");
    case "station":
      return Buffer.from(data.bytes.join(""), "hex").toString("ascii");
    case "shift":
      return move(data.station, data.shift);
    case "mask":
      return Array.from(data.bits, (bit, i) => (bit === data.mask[i] ? "0" : "1")).join("");
    case "uplink": {
      const amount = [...data.key].reduce((sum, b) => 2 * sum + Number(b), 0);
      return Buffer.from(move(data.image, amount), "ascii").toString("hex").toUpperCase();
    }
    case "filename":
      return [...data.packets]
        .sort((a, b) => a.sequence - b.sequence)
        .map((p) => String.fromCharCode(...p.hex.split(" ").map((byte) => parseInt(byte, 16))))
        .join("");
    case "flags": {
      const matches = data.files.filter((f) => (parseInt(f.bits, 2) & 240) === 160);
      assert.equal(matches.length, 1);
      return matches[0].id;
    }
    case "memory":
      return String((data.width * data.height * Math.ceil(Math.log2(data.levels))) / 8);
    case "pixels":
      return data.rows.map((row) => row.map(([n, p]) => String(p).repeat(n)).join("")).join("");
    case "link": {
      const options = data.methods.map((m) => ({
        ...m,
        total: (m.bytes * 8) / data.bps + m.seconds,
      }));
      const valid = options.filter((m) => m.lossless && m.total <= data.deadline);
      assert.equal(valid.length, 1);
      return valid[0].method + "-" + valid[0].total;
    }
    case "signal":
      return String(Math.min(...data.readings));
    case "python": {
      const missing = Array.from("01234567").filter((n) => !data.incoming.slice(0, 8).includes(+n));
      assert.equal(missing.length, 2);
      const correct = data.options.findIndex((code) => code.startsWith("if not received[block]"));
      assert.ok(correct >= 0);
      return missing.join("") + "ABCD"[correct];
    }
    default:
      throw Error("Unexpected question type " + kind);
  }
}
