// Optional real-time local run. No simulated clocks.
import { local } from "./runtime.js";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
import { solve } from "./solve.js";

const { client, key, stop } = await local();
try {
  const teacher = client(),
    student = client();
  await teacher("login", { key });
  const room = await teacher("teacher/create", { count: 1 });
  const view = await teacher("teacher/view", room);
  await student("join", { ...room, ticket: view.teams[0].ticket, name: "Timer" });
  await teacher("teacher/start", room);
  let data = await student("team");
  assert.equal(data.deadline - data.started, 600000);
  console.log("Running a full 10-minute session", new Date().toISOString());
  const start = performance.now();
  await wait(595000);
  data = await student("answer", { answer: solve(data.puzzle), revision: data.revision });
  assert.equal(data.solved, 1);
  console.log("Accepted before expiration at", performance.now() - start);
  await wait(Math.max(1000, 601000 - (performance.now() - start)));
  await student("answer", { answer: solve(data.puzzle), revision: data.revision }, 409);
  const end = await student("team");
  assert.equal(end.phase, "closed");
  assert.equal(end.score, 10);
  assert.equal(end.puzzle, undefined);
  assert.equal((await teacher("teacher/view", room)).phase, "closed");
  console.log("Expired, score locked and late submission rejected at", performance.now() - start);
} finally {
  await stop();
}
