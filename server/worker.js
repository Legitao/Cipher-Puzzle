import { generateSets, receiverHint } from "./puzzles.js";
import { normalize } from "./normalize.js";
import { solutionFor } from "./solutions.js";
import { finishedFirst } from "../src/standings.js";

const duration = 600_000;
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const code = (size) =>
  Array.from(crypto.getRandomValues(new Uint8Array(size)), (b) => alphabet[b % 32]).join("");
// Evaluate the clock inside each write, including when several teams submit at once.
const now = "CAST(ROUND((julianday('now') - 2440587.5) * 86400000) AS INTEGER)";
const active = `ended IS NULL AND started IS NOT NULL AND started + ${duration} > ${now}`;

class Problem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
function check(condition, message, status = 400) {
  if (!condition) throw new Problem(status, message);
}
function respond(data, cookie) {
  return Response.json(data, { headers: cookie ? { "Set-Cookie": cookie } : {} });
}
const hash = (value) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
const digest = async (value) =>
  Array.from(new Uint8Array(await hash(value)), (n) => n.toString(16).padStart(2, "0")).join("");

function credentials(request, role) {
  const match = (request.headers.get("Cookie") || "").match(
    new RegExp(`(?:^|; *)cb_${role}=([A-Z2-9]{32})(?:;|$)`),
  );
  return match?.[1] || "";
}
function cookie(url, role, value) {
  return `cb_${role}=${value}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${value ? 28800 : 0}${url.protocol === "https:" ? "; Secure" : ""}`;
}

async function readBody(request) {
  check(request.method === "POST", "Use POST.", 405);
  check(
    request.headers.get("Content-Type")?.split(";")[0] === "application/json",
    "Expected JSON.",
    415,
  );
  check(
    !request.headers.has("Origin") || request.headers.get("Origin") === new URL(request.url).origin,
    "Invalid request origin.",
    403,
  );
  let size = 0,
    text = "";
  const decoder = new TextDecoder();
  if (request.body) {
    for await (const chunk of request.body) {
      size += chunk.byteLength;
      check(size <= 2048, "Request too large.", 413);
      text += decoder.decode(chunk, { stream: true });
    }
  }
  let result;
  try {
    result = JSON.parse(text + decoder.decode());
  } catch {
    throw new Problem(400, "Invalid JSON.");
  }
  check(result && typeof result === "object" && !Array.isArray(result), "Invalid data.");
  return result;
}

function session(row) {
  const deadline = row.started ? row.started + duration : null;
  return {
    code: row.session ?? row.code,
    started: row.started,
    deadline,
    ended: row.ended,
    phase:
      row.ended || (deadline && deadline <= row.time)
        ? "closed"
        : row.started
          ? "running"
          : "waiting",
    time: row.time,
  };
}
function progress(row) {
  const hints = row.hints.toString(2).split("1").length - 1;
  return {
    name: row.name,
    solved: row.solved,
    hints,
    score: row.solved * 10 - hints * 2,
    finished: row.finished,
  };
}
function studentView(row) {
  const puzzles = JSON.parse(row.puzzles);
  // The first stored question identifies the round without migrating existing rooms.
  const letters = puzzles[0].kind === "morse";
  const radio = puzzles[0].kind === "battery";
  const result = {
    radio,
    letters,
    // Older rounds scramble the report on two rails.
    twoRails: letters && puzzles[2].kind === "rail",
    voting: letters && puzzles[1].kind === "vote",
    mission: letters || radio || puzzles[0].kind === "filename",
    ...session(row),
    ...progress(row),
    first: finishedFirst(row.finished, row.earliest, row.started),
    blocked: row.blocked,
    revision: row.revision,
  };
  if (result.phase === "running" && !row.finished) {
    const { kind, data, title, symbols, instructions, clues, hint } = puzzles[row.solved];
    result.puzzle = {
      kind,
      data,
      title,
      symbols,
      instructions,
      clues,
      // Previously saved missions must use the updated loop hint too.
      hint: row.hints & (1 << row.solved) ? (kind === "python" ? receiverHint : hint) : null,
    };
  }
  if (result.mission && result.finished)
    result.recovered = letters || radio ? puzzles[5].data.image : puzzles[1].data.name;
  return result;
}

async function handle(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  check(path.startsWith("/api/"), "Page not found.", 404);
  const input = await readBody(request);
  const db = env.DB;
  const query = (sql, ...args) => (args.length ? db.prepare(sql).bind(...args) : db.prepare(sql));
  const one = (sql, ...args) => query(sql, ...args).first();
  const run = (sql, ...args) => query(sql, ...args).run();
  const all = async (sql, ...args) => (await query(sql, ...args).all()).results;

  if (path === "/api/login" || path === "/api/join") {
    const teacher = path === "/api/login";
    const bucket = await digest(path + (request.headers.get("CF-Connecting-IP") || "local"));
    const attempts = await one(
      `SELECT failures FROM attempts WHERE bucket=? AND until_ms>${now}`,
      bucket,
    );
    check(
      !attempts || attempts.failures < (teacher ? 8 : 100),
      "Too many attempts. Please wait one minute.",
      429,
    );
    async function invalid(message) {
      await run(
        `INSERT INTO attempts VALUES (?,1,${now}+60000) ON CONFLICT(bucket) DO UPDATE SET
        failures=CASE WHEN until_ms<=${now} THEN 1 ELSE failures+1 END,
        until_ms=CASE WHEN until_ms<=${now} THEN excluded.until_ms ELSE until_ms END`,
        bucket,
      );
      throw new Problem(403, message);
    }
    const token = code(32);
    const auth = await digest(token);
    if (teacher) {
      check(
        env.TEACHER_KEY?.length >= 16,
        "Teacher access needs a configured key of at least 16 characters.",
        503,
      );
      if (
        typeof input.key !== "string" ||
        !crypto.subtle.timingSafeEqual(await hash(input.key), await hash(env.TEACHER_KEY))
      ) {
        await invalid("That teacher key is incorrect.");
      }
      await db.batch([
        query(`DELETE FROM teachers WHERE expires<=${now}`),
        query(`DELETE FROM attempts WHERE until_ms<=${now}`),
        query(`INSERT INTO teachers VALUES (?,${now}+28800000)`, auth),
      ]);
      return respond({ ok: true }, cookie(url, "teacher", token));
    }
    const name = typeof input.name === "string" ? input.name.trim().replace(/\s+/g, " ") : "";
    check(
      /^[\p{L}\p{N}][\p{L}\p{M}\p{N} &'’._-]{0,23}$/u.test(name),
      "Team names can be up to 24 characters long and must start with a letter or number.",
    );
    const room = String(input.code || "")
      .trim()
      .toUpperCase();
    const ticket = String(input.ticket || "")
      .trim()
      .toUpperCase();
    // Only unclaimed seats may join. During play a teacher must issue a replacement
    // ticket for an existing team to be able to reconnect on another browser.
    const result = await run(
      `UPDATE OR IGNORE teams SET name=COALESCE(name,?), auth=?,revision=revision+1
      WHERE session=? AND ticket=? AND auth IS NULL AND (name IS NULL OR name=?)
      AND EXISTS(SELECT 1 FROM sessions WHERE code=teams.session AND ended IS NULL
        AND (started IS NULL OR (teams.name IS NOT NULL AND ${active})))`,
      name,
      auth,
      room,
      ticket,
      name,
    );
    if (!result.meta.changes) {
      await invalid(
        "We couldn’t add you to the session. Check both codes. If another team has the same name, pick a new one. If your code has already been used, ask your teacher for help.",
      );
    }
    return respond({ ok: true }, cookie(url, "team", token));
  }

  if (path.startsWith("/api/teacher/")) {
    const auth = await digest(credentials(request, "teacher"));
    check(
      await one(`SELECT 1 FROM teachers WHERE auth=? AND expires>${now}`, auth),
      "Sign in with your teacher key.",
      401,
    );
    if (path === "/api/teacher/preview") {
      // A preview never accepts a room, ticket or puzzle as its source.
      if (input.verifyOnly === true) return { authorized: true };
      const [sample] = generateSets(1);
      return { puzzles: sample.map((p) => ({ ...p, solution: solutionFor(p) })) };
    }
    if (path === "/api/teacher/logout") {
      await run("DELETE FROM teachers WHERE auth=?", auth);
      return respond({ ok: true }, cookie(url, "teacher", ""));
    }
    if (path === "/api/teacher/create") {
      check(
        Number.isInteger(input.count) && input.count >= 1 && input.count <= 32,
        "Choose 1 to 32 teams.",
      );
      const room = code(5);
      const sets = generateSets(input.count);
      const tickets = new Set();
      while (tickets.size < input.count) tickets.add(code(6));
      await db.batch([
        query(`INSERT INTO sessions(code,created) VALUES(?,${now})`, room),
        ...Array.from(tickets, (ticket, i) =>
          query(
            "INSERT INTO teams(session,seat,ticket,puzzles) VALUES (?,?,?,?)",
            room,
            i + 1,
            ticket,
            JSON.stringify(sets[i]),
          ),
        ),
      ]);
      return { code: room };
    }
    const room = typeof input.code === "string" ? input.code : "";
    if (path === "/api/teacher/view" || path === "/api/teacher/project") {
      const project = path.endsWith("/project");
      const rooms = project
        ? []
        : await all("SELECT code,created FROM sessions ORDER BY created DESC");
      const current = room || rooms[0]?.code;
      if (!current) return { rooms };
      const [s, teams] = await db.batch([
        query(`SELECT *,${now} AS time FROM sessions WHERE code=?`, current),
        query(
          `SELECT name,solved,finished,hints,seat${project ? "" : ",ticket,auth IS NOT NULL AS connected"} FROM teams WHERE session=? ${project ? "AND name IS NOT NULL" : ""} ORDER BY seat`,
          current,
        ),
      ]);
      check(s.results[0], "Session not found.", 404);
      return {
        ...session(s.results[0]),
        rooms,
        teams: teams.results.map((row) => ({
          ...progress(row),
          seat: row.seat,
          ticket: row.ticket,
          connected: row.connected,
        })),
      };
    }
    let changed;
    if (path === "/api/teacher/start") {
      changed = await run(
        `UPDATE sessions SET started=${now} WHERE code=? AND started IS NULL AND ended IS NULL
        AND EXISTS(SELECT 1 FROM teams WHERE session=? AND auth IS NOT NULL)`,
        room,
        room,
      );
    } else if (path === "/api/teacher/end") {
      changed = await run(
        `UPDATE sessions SET ended=${now} WHERE code=? AND ended IS NULL AND (started IS NULL OR ${active})`,
        room,
      );
    } else if (path === "/api/teacher/reissue") {
      check(Number.isInteger(input.seat), "Invalid seat.");
      changed = await run(
        `UPDATE teams SET ticket=?,auth=NULL,revision=revision+1 WHERE session=? AND seat=? AND finished IS NULL
        AND EXISTS (SELECT 1 FROM sessions WHERE code=teams.session AND ended IS NULL AND (started IS NULL OR (teams.name IS NOT NULL AND ${active})))`,
        code(6),
        room,
        input.seat,
      );
    } else if (path === "/api/teacher/delete") {
      changed = await run(
        `DELETE FROM sessions WHERE code=? AND (ended IS NOT NULL OR started+${duration}<=${now})`,
        room,
      );
    } else throw new Problem(404, "Unknown teacher action.");
    check(
      changed.meta.changes,
      "That action is unavailable. Check the session and registered teams.",
      409,
    );
    return { ok: true };
  }

  const auth = await digest(credentials(request, "team"));
  const load = () =>
    one(
      `SELECT t.*,s.started,s.ended,${now} AS time,
      (SELECT MIN(finished) FROM teams WHERE session=t.session) AS earliest FROM teams t JOIN sessions s ON s.code=t.session WHERE t.auth=?`,
      auth,
    );
  const row = await load();
  if (path === "/api/team") return row ? studentView(row) : {};
  check(row, "Your team code no longer works. Ask your teacher for a new one.", 401);
  if (path === "/api/leave") {
    check(session(row).phase === "closed" || row.finished, "Finish the session first.", 409);
    return respond({ ok: true }, cookie(url, "team", ""));
  }
  check(path === "/api/hint" || path === "/api/answer", "Unknown action.", 404);
  check(
    session(row).phase === "running" && !row.finished,
    "This session isn’t running right now.",
    409,
  );
  check(input.revision === row.revision, "Your team has already updated this puzzle.", 409);
  const solving = path === "/api/answer";
  let update, correct;
  if (!solving) {
    if (row.hints & (1 << row.solved)) return studentView(row);
    update = "hints=hints | (1 << solved)";
  } else {
    const current = JSON.parse(row.puzzles)[row.solved];
    const answer = normalize(current.kind, input.answer);
    check(answer !== null, "Something is missing or in the wrong format. Check your answer.");
    check(row.blocked <= row.time, "Wait a few seconds before you try again.", 429);
    correct = answer === current.answer;
    update = correct
      ? `solved=solved+1, misses=0, blocked=0, finished=CASE WHEN solved=5 THEN ${now} END`
      : `misses=(misses+1)%3, blocked=CASE WHEN misses=2 THEN ${now}+5000 ELSE 0 END`;
  }
  // Compare-and-set protects both score and attempts against duplicate tabs,
  // concurrent hints and a teacher ending the session while a request is in flight.
  const result = await run(
    `UPDATE teams SET ${update}, revision=revision+1 WHERE auth=? AND revision=? AND
    EXISTS (SELECT 1 FROM sessions WHERE code=teams.session AND ${active})`,
    auth,
    row.revision,
  );
  check(
    result.meta.changes,
    "The session or puzzle has changed. We’re updating your progress.",
    409,
  );
  const fresh = await load();
  check(fresh, "Your team code no longer works. Ask your teacher for a new one.", 401);
  return { ...studentView(fresh), correct };
}

export default {
  async fetch(request, env) {
    let response;
    try {
      const result = await handle(request, env);
      response = result instanceof Response ? result : Response.json(result);
    } catch (error) {
      const known = error instanceof Problem;
      if (!known)
        console.error(
          JSON.stringify({
            event: "classroom_error",
            type: error.name,
            message: error.message?.slice(0, 120),
          }),
        );
      response = Response.json(
        {
          error: known ? error.message : "We couldn’t save or load the session. Please try again.",
        },
        { status: known ? error.status : 500 },
      );
    }
    response.headers.set("Cache-Control", "private, no-store");
    response.headers.set("X-Content-Type-Options", "nosniff");
    return response;
  },
};
