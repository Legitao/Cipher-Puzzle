import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { local } from "./runtime.js";
import { solve } from "./solve.js";
import previousRound from "./fixtures/previous-round.json" with { type: "json" };
import radioRound from "./fixtures/radio-round.json" with { type: "json" };
import votingRound from "./fixtures/voting-round.json" with { type: "json" };
let runtime, teacher;
before(async () => {
  runtime = await local();
  teacher = runtime.client();
  await teacher("login", { key: runtime.key });
});
after(async () => runtime.stop());

async function create(count = 2) {
  const room = await teacher("teacher/create", { count });
  const { teams } = await teacher("teacher/view", room);
  const join = (index, name = "Team " + index) => ({ ...room, ticket: teams[index].ticket, name });
  return { room, join };
}
function submit(row) {
  return { revision: row.revision, answer: solve(row.puzzle) };
}

test("teacher authorization, protocol limits and logout", async () => {
  const guest = runtime.client();
  for (const action of [
    "view",
    "project",
    "preview",
    "create",
    "delete",
    "start",
    "end",
    "reissue",
  ])
    await guest("teacher/" + action, {}, 401);
  await guest("login", { key: "not the teacher key" }, 403);
  await guest("login", { key: runtime.key });
  await guest("teacher/create", { count: 0 }, 400);
  await guest("teacher/create", { count: 33 }, 400);
  await guest("teacher/create", { count: 1.1 }, 400);
  await guest("teacher/logout");
  await guest("teacher/view", {}, 401);
  await guest("team", { extra: "a".repeat(2100) }, 413);
  const res = await runtime.mf.dispatchFetch("https://example.org/api/team", {
    headers: { "Content-Type": "application/json", Origin: "https://other.example" },
    method: "POST",
    body: "{}",
  });
  assert.equal(res.status, 403);
  assert.match(res.headers.get("cache-control"), /no-store/);
  const login = await runtime.mf.dispatchFetch("https://example.org/api/login", {
    headers: { "Content-Type": "application/json" },
    method: "POST",
    body: JSON.stringify({ key: runtime.key }),
  });
  for (const flag of ["Secure", "HttpOnly", "SameSite=Strict"])
    assert.ok(login.headers.get("set-cookie").includes(flag));
});
test("session links do not reveal puzzles, single-use tickets and late registration", async () => {
  const student = runtime.client(),
    guest = runtime.client();
  const { room, join } = await create(3);
  const other = await create(1);
  await teacher("teacher/start", room, 409);
  await guest("join", { ...join(0), ...other.room }, 403);
  await guest("join", join(1, "  "), 400);
  await guest("join", join(1, "<invalid>"), 400);
  await student("join", join(0, "Orbit"));
  await guest("join", join(0, "Orbit"), 403);
  await guest("join", join(1, "orbit"), 403);
  const waiting = await student("team");
  assert.equal(waiting.phase, "waiting");
  assert.equal(waiting.puzzle, undefined);
  await student("answer", { answer: "1234", revision: waiting.revision }, 409);
  await student("hint", { revision: waiting.revision }, 409);
  await student("teacher/view", room, 401);
  await teacher("teacher/start", room);
  await teacher("teacher/start", room, 409);
  await guest("join", join(1), 403);
  assert.deepEqual(await guest("team", room), {});
  const board = await teacher("teacher/project", room);
  assert.equal(board.teams.length, 1);
  assert.deepEqual(Object.keys(board.teams[0]).sort(), [
    "finished",
    "hints",
    "name",
    "score",
    "seat",
    "solved",
  ]);
  assert.equal(board.rooms.length, 0);
  assert.equal(board.deadline - board.started, 600000);
  const started = await student("team");
  assert.equal(started.puzzle.hint, null);
  assert.equal(started.puzzle.answer, undefined);
  assert.equal(started.puzzles, undefined);
  assert.equal(started.ticket, undefined);
  assert.equal(started.auth, undefined);
  assert.equal(started.puzzle.title, "Identify the station");
  await student("answer", { answer: "bad!", revision: started.revision }, 400);
  await student("answer", { answer: 1234, revision: started.revision }, 400);
  await teacher("teacher/delete", room, 409);
  await teacher("teacher/end", room);
  await student("answer", submit(started), 409);
  await student("hint", { revision: started.revision }, 409);
  assert.equal((await student("team")).puzzle, undefined);
  await teacher("teacher/delete", room);
  assert.equal((await student("team")).phase, undefined);
  await teacher("teacher/view", room, 404);
});
test("full playthrough, single hint, stale submission and final answer checking", async () => {
  const student = runtime.client(),
    { room, join } = await create();
  await student("join", join(0));
  await teacher("teacher/start", room);
  let row = await student("team");
  let recovered;
  for (let i = 0; i < 6; i++) {
    assert.equal(row.mission, true);
    assert.equal(row.radio, false);
    assert.equal(row.letters, true);
    assert.equal(row.recovered, undefined);
    assert.deepEqual(Object.keys(row.puzzle).sort(), ["data", "hint", "kind", "title"]);
    assert.equal(row.puzzle.hint, null);
    assert.doesNotMatch(JSON.stringify(row.puzzle.data), /"(answer|hint|correct|puzzles)":/);
    assert.deepEqual((await student("team")).puzzle, row.puzzle);
    assert.equal(row.solved, i);
    if (i === 1) {
      assert.equal(row.voting, false);
      assert.equal(row.twoRails, false);
      assert.equal(row.puzzle.kind, "repair");
      assert.deepEqual(Object.keys(row.puzzle.data).sort(), ["bits", "direction", "mask"]);
      const [rotated, output] = solve(row.puzzle).split("/");
      const flip = (value) => (value[0] === "1" ? "0" : "1") + value.slice(1);
      await student("answer", { revision: row.revision, answer: output }, 400);
      for (const answer of [flip(rotated) + "/" + output, rotated + "/" + flip(output)]) {
        row = await student("answer", { revision: row.revision, answer });
        assert.equal(row.correct, false);
        assert.equal(row.solved, 1);
        assert.equal(row.score, 10);
        assert.equal(row.puzzle.kind, "repair");
      }
    }
    if (i === 2) {
      row = await student("hint", { revision: row.revision });
      assert.match(row.puzzle.hint, /top rail/i);
      const again = await student("hint", { revision: row.revision });
      assert.equal(again.hints, 1);
      assert.equal(again.score, 18);
    }
    if (i === 4) {
      const correct = solve(row.puzzle);
      const almost = correct.slice(1) + correct[0];
      row = await student("answer", { revision: row.revision, answer: almost });
      assert.equal(row.solved, 4);
      assert.equal(row.correct, false);
    }
    if (i === 5) {
      assert.equal(row.puzzle.kind, "request");
      assert.deepEqual(Object.keys(row.puzzle.data).sort(), ["image", "shift"]);
      recovered = row.puzzle.data.image;
      await student("answer", { revision: row.revision, answer: "CFG" }, 400);
      const correct = solve(row.puzzle);
      const almost = correct[0] + correct[2] + correct[1] + correct[3];
      for (const answer of ["ZZZZ", almost]) {
        row = await student("answer", { revision: row.revision, answer });
        assert.equal(row.solved, 5);
        assert.equal(row.correct, false);
        assert.equal(row.finished, null);
        assert.equal(row.recovered, undefined);
      }
    }
    const action = submit(row);
    if (i === 5) action.answer = action.answer.split("").join(" ").toLowerCase();
    row = await student("answer", action);
    assert.equal(row.correct, true);
    await student("answer", action, 409);
  }
  assert.equal(row.puzzle, undefined);
  assert.equal(row.solved, 6);
  assert.equal(row.recovered, recovered);
  assert.equal(row.score, 58);
  assert.ok(row.finished >= row.started && row.finished < row.deadline);
  const board = await teacher("teacher/view", room);
  assert.equal(board.teams[0].score, 58);
  await student("leave");
  assert.deepEqual(await student("team"), {});
});
test("a replacement ticket revokes the old device and preserves the team puzzle", async () => {
  const old = runtime.client(),
    next = runtime.client(),
    { room, join } = await create();
  await old("join", join(0));
  await teacher("teacher/start", room);
  const before = await old("answer", submit(await old("team")));
  await teacher("teacher/reissue", { ...room, seat: 1 });
  assert.deepEqual(await old("team"), {});
  await old("answer", submit(before), 401);
  const ticket = (await teacher("teacher/view", room)).teams[0].ticket;
  await next("join", join(0), 403);
  await next("join", { ...join(0, "Another"), ticket }, 403);
  await next("join", { ...join(0), ticket });
  const now = await next("team");
  for (const key of ["deadline", "puzzle", "name", "solved", "score"])
    assert.deepEqual(now[key], before[key]);
});
test("the third wrong code forces a five-second cooldown, including after a reload", async () => {
  const { room, join } = await create(1),
    student = runtime.client();
  await student("join", join(0));
  await teacher("teacher/start", room);
  let row = await student("team");
  for (let n = 0; n < 3; n++)
    row = await student("answer", { answer: "ZZZZ", revision: row.revision });
  assert.ok(row.blocked - row.time > 4500 && row.blocked - row.time <= 5000);
  const refresh = await student("team");
  assert.equal(refresh.blocked, row.blocked);
  await student("answer", submit(row), 429);
  await new Promise((resolve) => setTimeout(resolve, 5050));
  assert.equal((await student("answer", submit(row))).solved, 1);
});
test("D1 deadline locks all clients even without a teacher tab", async () => {
  const { room, join } = await create(),
    student = runtime.client();
  await student("join", join(0));
  await teacher("teacher/start", room);
  const before = await student("team");
  await runtime.db
    .prepare("UPDATE sessions SET started=started-600000 WHERE code=?")
    .bind(room.code)
    .run();
  await student("answer", submit(before), 409);
  await student("hint", before, 409);
  await teacher("teacher/reissue", { ...room, seat: 1 }, 409);
  assert.equal((await student("team")).phase, "closed");
  assert.equal((await teacher("teacher/project", room)).phase, "closed");
});
test("simultaneous requests cannot claim a seat or award points twice", async () => {
  const { room, join } = await create(),
    students = [runtime.client(), runtime.client()];
  const joins = await Promise.allSettled(students.map((c) => c("join", join(0))));
  assert.equal(joins.filter((r) => r.status === "fulfilled").length, 1);
  const student = students[joins.findIndex((r) => r.status === "fulfilled")];
  await teacher("teacher/start", room);
  const action = submit(await student("team"));
  const attempts = await Promise.allSettled(
    Array.from({ length: 5 }, () => student("answer", action)),
  );
  assert.equal(attempts.filter((r) => r.status === "fulfilled").length, 1);
  for (const a of attempts)
    if (a.status === "rejected") assert.match(a.reason.message, /returned 409/);
  assert.equal((await student("team")).score, 10);
});
test("32 independent team clients can start and submit simultaneously", async () => {
  const { room, join } = await create(32);
  const students = Array.from({ length: 32 }, runtime.client);
  await Promise.all(students.map((s, i) => s("join", join(i))));
  await teacher("teacher/start", room);
  let rows = await Promise.all(students.map((s) => s("team")));
  assert.equal(new Set(rows.map((r) => r.deadline)).size, 1);
  for (let n = 0; n < 6; n++) {
    assert.equal(new Set(rows.map((r) => solve(r.puzzle))).size, 32);
    rows = await Promise.all(students.map((s, i) => s("answer", submit(rows[i]))));
    assert.ok(rows.every((r) => r.correct && r.solved === n + 1));
  }
  const board = await teacher("teacher/project", room);
  assert.equal(board.teams.length, 32);
  assert.ok(board.teams.every((team) => team.solved === 6 && team.score === 60));
});

test("sessions saved before the mission upgrade retain their classic guide and four-digit validation", async () => {
  const { room, join } = await create(1),
    student = runtime.client();
  const original = Array.from({ length: 6 }, (_, i) => ({
    title: "Caesar shift",
    symbols: ["D", "E", "F", "G"],
    instructions: ["Shift each letter back three places."],
    hint: "D becomes A.",
    answer: "1234",
  }));
  await runtime.db
    .prepare("UPDATE teams SET puzzles=? WHERE session=?")
    .bind(JSON.stringify(original), room.code)
    .run();
  await student("join", join(0));
  assert.equal((await student("team")).mission, false);
  await teacher("teacher/start", room);
  let row = await student("team");
  for (const classic of original) {
    assert.deepEqual(row.puzzle.symbols, classic.symbols);
    await student("answer", { revision: row.revision, answer: "CLOUD" }, 400);
    row = await student("answer", { revision: row.revision, answer: classic.answer });
  }
  assert.equal(row.score, 60);
  assert.ok(row.finished);
  assert.equal(row.recovered, undefined);
});

test("teacher previews use independent examples and never write a room, score, answer or ticket", async () => {
  const guest = runtime.client();
  await guest("teacher/preview", { verifyOnly: true }, 401);
  const snapshots = async () =>
    Promise.all(
      ["sessions", "teams"].map(
        async (table) =>
          (await runtime.db.prepare("SELECT * FROM " + table + " ORDER BY rowid").all()).results,
      ),
    );
  const before = await snapshots();
  const sample = await teacher("teacher/preview");
  assert.deepEqual(await snapshots(), before);
  assert.deepEqual(Object.keys(sample), ["puzzles"]);
  assert.deepEqual(
    sample.puzzles.map((p) => p.kind),
    ["morse", "repair", "fence", "shift", "flight", "request"],
  );
  for (const p of sample.puzzles) {
    assert.equal(solve(p), p.answer);
    assert.ok(p.hint);
    assert.ok(p.solution.result);
    assert.ok(p.solution.steps.length >= 2);
  }
  const { room, join } = await create(1);
  const student = runtime.client();
  await student("join", join(0));
  await student("teacher/preview", room, 401);
  const waiting = await snapshots();
  await teacher("teacher/preview", room);
  assert.deepEqual(await snapshots(), waiting);
  await teacher("teacher/start", room);
  const active = await snapshots();
  const current = await student("team");
  assert.equal(current.puzzle.solution, undefined);
  const random = await teacher("teacher/preview", { ...room, seat: 1, puzzles: [{}] });
  assert.notDeepEqual(random.puzzles, sample.puzzles);
  assert.deepEqual(await teacher("teacher/preview", { verifyOnly: true }), { authorized: true });
  assert.deepEqual(await snapshots(), active);
  assert.equal((await student("team")).revision, current.revision);
  const board = await teacher("teacher/project", room);
  assert.doesNotMatch(JSON.stringify(board), /"(?:puzzles|solution|answer)":/);
  await teacher("teacher/end", room);
  await teacher("teacher/delete", room);
});
test("the signal hint reveals the rotation only and costs two points once", async () => {
  const { room, join } = await create(1);
  const student = runtime.client();
  await student("join", join(0));
  await teacher("teacher/start", room);
  let row = await student("answer", submit(await student("team")));
  const [rotation, output] = solve(row.puzzle).split("/");
  assert.equal(row.puzzle.hint, null);
  row = await student("hint", { revision: row.revision });
  assert.ok(row.puzzle.hint.includes(rotation));
  assert.ok(!row.puzzle.hint.includes(output));
  assert.equal(row.score, 8);
  const again = await student("hint", { revision: row.revision });
  assert.equal(again.score, 8);
  const current = await student("team");
  assert.equal(current.puzzle.hint, row.puzzle.hint);
  row = await student("answer", submit(current));
  assert.equal(row.score, 18);
  assert.equal(row.solved, 2);
  assert.equal(row.puzzle.kind, "fence");
  assert.match(row.puzzle.data.report, /^[A-Z]{8}$/);
});

test("an existing session can still play its assigned voting puzzle and see the same field report", async () => {
  const { room, join } = await create(1);
  const student = runtime.client();
  await runtime.db
    .prepare("UPDATE teams SET puzzles=? WHERE session=?")
    .bind(JSON.stringify(votingRound), room.code)
    .run();
  await student("join", join(0));
  const lobby = await student("team");
  assert.equal(lobby.letters, true);
  assert.equal(lobby.voting, true);
  assert.equal(lobby.twoRails, true);
  await teacher("teacher/start", room);
  let row = await student("team");
  for (const saved of votingRound) {
    assert.equal(row.puzzle.kind, saved.kind);
    assert.deepEqual(row.puzzle.data, saved.data);
    if (saved.kind === "rail") assert.equal(row.puzzle.data.report, votingRound[1].answer);
    row = await student("answer", submit(row));
    assert.equal(row.correct, true);
  }
  assert.equal(row.score, 60);
  assert.equal(row.recovered, votingRound.at(-1).data.image);
});

test("a saved radio session keeps its original guide, six puzzles, score and photo", async () => {
  const { room, join } = await create(1);
  const student = runtime.client();
  await runtime.db
    .prepare("UPDATE teams SET puzzles=? WHERE session=?")
    .bind(JSON.stringify(radioRound), room.code)
    .run();
  await student("join", join(0));
  const lobby = await student("team");
  assert.equal(lobby.radio, true);
  assert.equal(lobby.letters, false);
  await teacher("teacher/start", room);
  let row = await student("team");
  for (const saved of radioRound) {
    assert.equal(row.puzzle.kind, saved.kind);
    assert.deepEqual(row.puzzle.data, saved.data);
    row = await student("answer", submit(row));
    assert.ok(row.correct);
  }
  assert.equal(row.score, 60);
  assert.equal(row.recovered, radioRound.at(-1).data.image);
  assert.ok(row.finished);
});

test("a saved photo recovery round keeps all six original questions and answers", async () => {
  const { room, join } = await create(1),
    student = runtime.client();
  await runtime.db
    .prepare("UPDATE teams SET puzzles=? WHERE session=?")
    .bind(JSON.stringify(previousRound), room.code)
    .run();
  await student("join", join(0));
  const lobby = await student("team");
  assert.equal(lobby.mission, true);
  assert.equal(lobby.radio, false);
  await teacher("teacher/start", room);
  let row = await student("team");
  for (const saved of previousRound) {
    assert.equal(row.radio, false);
    assert.equal(row.puzzle.kind, saved.kind);
    assert.deepEqual(row.puzzle.data, saved.data);
    row = await student("answer", submit(row));
    assert.equal(row.correct, true);
  }
  assert.equal(row.score, 60);
  assert.equal(row.recovered, previousRound[0].answer);
  assert.ok(row.finished);
});

test("pre-update Python questions keep their answers and receive the while-loop hint", async () => {
  const { room, join } = await create(1),
    student = runtime.client();
  await student("join", join(0));
  const puzzles = structuredClone(previousRound);
  puzzles[5] = {
    kind: "python",
    title: "Debug the receiver",
    data: {
      method: "ZIP",
      incoming: [2, 1, 3, 2, 4, 5, 6, 4, 7, 0],
      options: [
        "if not received[block]:\n    received[block] = True\n    count += 1",
        "received[block] = True\nif block < 8:\n    count += 1",
        "received[block] = True\nif count < 8:\n    count += 1",
        "received[block] = True\ncount = block + 1",
      ],
    },
    hint: "Old instructions",
    answer: "07A",
  };
  await runtime.db
    .prepare("UPDATE teams SET solved=5,puzzles=? WHERE session=?")
    .bind(JSON.stringify(puzzles), room.code)
    .run();
  await teacher("teacher/start", room);
  const current = await student("team");
  const hint = await student("hint", { revision: current.revision });
  assert.equal(hint.puzzle.kind, "python");
  assert.match(hint.puzzle.hint, /until count reaches 8/);
  assert.doesNotMatch(hint.puzzle.hint, /break/i);
  const result = await student("answer", submit(hint));
  assert.equal(result.score, 58);
  assert.ok(result.finished);
});

test("students see the finishing bonus only when their team finished first", async () => {
  const { room, join } = await create(3);
  const students = [0, 1, 2].map(() => runtime.client());
  for (const [i, student] of students.entries()) await student("join", join(i));
  await teacher("teacher/start", room);
  for (const student of students.slice(0, 2)) {
    let row = await student("team");
    assert.equal(row.first, false);
    for (let i = 0; i < 6; i++) row = await student("answer", submit(row));
    assert.ok(row.finished);
  }
  const { started } = await students[0]("team");
  const finish = (seat, ms) =>
    runtime.db
      .prepare("UPDATE teams SET finished=? WHERE session=? AND seat=?")
      .bind(started + ms, room.code, seat)
      .run();
  const flags = () => Promise.all(students.map(async (s) => (await s("team")).first));
  await finish(1, 9000);
  await finish(2, 7000);
  assert.deepEqual(await flags(), [false, true, false]);
  await finish(1, 7900);
  assert.deepEqual(await flags(), [true, true, false]);
  await teacher("teacher/end", room);
  await teacher("teacher/delete", room);
});
