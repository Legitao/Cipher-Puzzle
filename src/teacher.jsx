import { createPortal } from "react-dom";
import { PuzzlePreview } from "./preview";
import { rankTeams, finalPoints } from "./standings";
import React, { useState, useEffect } from "react";
import {
  Eye,
  Pause,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Plus,
  Play,
  Square,
  Printer,
  LogOut,
  Monitor,
  KeyRound,
  Trash2,
  RefreshCw,
  LockKeyhole,
  Check,
  Copy,
} from "lucide-react";
import { ErrorText, Dialog, Countdown, clock, useSession, useTime } from "./common";

function Login({ session }) {
  const [error, setError] = useState(null);
  async function login(event) {
    event.preventDefault();
    const field = event.currentTarget.elements.key;
    try {
      await session.mutate("login", { key: field.value.trim() });
      field.value = "";
      session.refresh();
    } catch (e) {
      setError(e);
    }
  }
  return (
    <main className="center">
      <section className="paper join login">
        <span className="tape" />
        <LockKeyhole className="bigIcon" />
        <h1>Teacher dashboard</h1>
        <p>Sign in to preview puzzles and manage sessions.</p>
        <form onSubmit={login}>
          <label>
            Teacher key
            <div className="field">
              <KeyRound />
              <input
                name="key"
                type="password"
                autoComplete="current-password"
                required
                placeholder="Enter your private key"
              />
            </div>
          </label>
          <ErrorText error={error} />
          <button className="primary wide" disabled={session.busy}>
            Sign in
            <ArrowRight />
          </button>
        </form>
      </section>
    </main>
  );
}

function Registration({ data, project }) {
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);
  const url = location.origin + "/#join/" + data.code;
  useEffect(() => {
    import("qrcode")
      .then((mod) => mod.default.toDataURL(url, { width: 384, margin: 3 }))
      .then(setQr)
      .catch(() => setQr(""));
  }, [url]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy the join link", url);
    }
  }
  return (
    <div className="registration">
      {qr && <img src={qr} alt="Scan to join this session" />}
      <div>
        <span className="kicker">Session code</span>
        <h2>{data.code}</h2>
        {project ? (
          <p>{location.host}</p>
        ) : (
          <button className="link" onClick={copy}>
            {copied ? <Check /> : <Copy />}
            {copied ? "Copied" : "Copy join link"}
          </button>
        )}
      </div>
    </div>
  );
}

function Tickets({ data, act, busy }) {
  const [show, setShow] = useState(null);
  return (
    <>
      <p>
        Give each team one private code. Each code works once. Keep this window off the projector.
      </p>
      <div className="row">
        <strong>Session {data.code}</strong>
        <button
          className="secondary compact"
          disabled={!data.teams.some((t) => !t.connected && (data.phase === "waiting" || t.name))}
          onClick={() => window.print()}
        >
          <Printer />
          Print cards
        </button>
      </div>
      {createPortal(
        <div className="printTickets">
          <h2>Codebreaker Challenge · Session {data.code}</h2>
          <p>Cut along the dotted lines. Give one card to each team.</p>
          <div className="tickets">
            {data.teams
              .filter((t) => !t.connected && (data.phase === "waiting" || t.name))
              .map((t) => (
                <div className="card" key={t.seat}>
                  <strong>Codebreaker · {t.name || "Team " + t.seat}</strong>
                  <div>
                    Session code <b>{data.code}</b>
                  </div>
                  <div>
                    Team code <b>{t.ticket}</b>
                  </div>
                  <small>Share one device. Keep this code to yourselves.</small>
                </div>
              ))}
          </div>
        </div>,
        document.body,
      )}
      <div className="tickets">
        {data.teams.map((team) => (
          <div className="ticket" key={team.seat}>
            <div>
              <strong>{team.name || "Team " + team.seat}</strong>
              <span>{team.connected ? "Code claimed" : "Team code"}</span>
            </div>
            <b>{team.connected ? "••••••" : team.ticket}</b>
            {show === team.seat ? (
              <div className="confirm">
                <p>
                  Disconnect the old device and issue a new code? This team keeps its name and
                  progress.
                </p>
                <div className="actions">
                  <button className="secondary compact" onClick={() => setShow(null)}>
                    Cancel
                  </button>
                  <button
                    className="primary compact"
                    disabled={busy}
                    onClick={async () => {
                      await act("reissue", { seat: team.seat });
                      setShow(null);
                    }}
                  >
                    Replace code
                  </button>
                </div>
              </div>
            ) : (
              <button
                className="icon"
                disabled={busy || !!team.finished || (data.phase === "running" && !team.name)}
                aria-label={"Replace code for " + (team.name || "team " + team.seat)}
                onClick={() => setShow(team.seat)}
              >
                <RefreshCw />
              </button>
            )}
          </div>
        ))}
      </div>
      <p>
        To change devices, replace the code and rejoin using the same team name. The timer keeps
        running.
      </p>
    </>
  );
}

function Board({ data, project }) {
  const waiting = data.phase === "waiting";
  const showFinal = !project && data.phase === "closed";
  const teams = rankTeams(data);
  const [page, setPage] = useState(0);
  const [paused, setPaused] = useState(false);
  const perPage = project ? (waiting ? 6 : 8) : 32;
  const pages = Math.ceil(teams.length / perPage);
  const index = page < pages ? page : 0;
  useEffect(() => {
    setPage(0);
    setPaused(false);
  }, [data.phase, data.code]);
  useEffect(() => {
    if (paused || pages <= 1) return;
    const timer = setTimeout(() => setPage((index + 1) % pages), 8000);
    return () => clearTimeout(timer);
  }, [index, pages, paused, data.phase]);
  const visible = teams.slice(index * perPage, (index + 1) * perPage);
  return (
    <section className="paper board">
      <div className="row">
        <h2>
          {waiting ? "Lobby" : data.phase === "closed" ? "Final standings" : "Live standings"}
        </h2>
        {pages > 1 && (
          <div className="pager">
            <button
              className="icon"
              aria-label="Previous page"
              onClick={() => setPage((index + pages - 1) % pages)}
            >
              <ChevronLeft />
            </button>
            {index + 1} / {pages}
            <button
              className="icon"
              aria-label="Next page"
              onClick={() => setPage((index + 1) % pages)}
            >
              <ChevronRight />
            </button>
            <button
              className="icon"
              aria-label={paused ? "Resume rotation" : "Pause rotation"}
              onClick={() => setPaused(!paused)}
            >
              {paused ? <Play /> : <Pause />}
            </button>
          </div>
        )}
        <span className="badge">
          {teams.length}
          {!project && "/" + data.teams.length} {project && teams.length === 1 ? "team" : "teams"}
        </span>
      </div>
      {!teams.length ? (
        <p className="empty">{waiting ? "Waiting for teams to join…" : "No teams joined."}</p>
      ) : waiting ? (
        <div className="names">
          {visible.map((t) => (
            <span key={t.seat}>
              <Check />
              {t.name}
            </span>
          ))}
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Team</th>
              <th>Solved</th>
              <th>Hints</th>
              <th>Time</th>
              <th>Pts</th>
              {showFinal && <th>Final</th>}
            </tr>
          </thead>
          <tbody>
            {visible.map((t) => {
              return (
                <tr key={t.seat}>
                  <td>{t.rank}</td>
                  <th title={t.name}>{t.name}</th>
                  <td>
                    <span className="steps" aria-hidden>
                      {[0, 1, 2, 3, 4, 5].map((n) => (
                        <i key={n} className={n < t.solved ? "filled" : ""} />
                      ))}
                    </span>
                    {t.solved}/6
                  </td>
                  <td>{t.hints}</td>
                  <td>{t.finished ? clock(t.finished - data.started) : "—"}</td>
                  <td>
                    <b>{t.score}</b>
                  </td>
                  {showFinal && (
                    <td>
                      <b>{finalPoints(t.score, t.first)}</b>
                      {t.first && <small className="bonus">+1 bonus</small>}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}

export function Teacher({ room, project, preview }) {
  const [selected, setSelected] = useState(room);
  const session = useSession(
    preview ? "teacher/preview" : project ? "teacher/project" : "teacher/view",
    preview ? "" : selected,
  );
  const { data, issue, busy, refresh, mutate } = session;
  const [modal, setModal] = useState("");
  const [error, setError] = useState(null);
  const time = useTime(data, refresh);
  useEffect(() => {
    if (!room && data?.code) setSelected(data.code);
  }, [data?.code, room]);
  const open = (name) => {
    setModal(name);
    setError(null);
  };
  const close = () => open("");
  async function act(action, params = {}) {
    setError(null);
    try {
      const result = await mutate("teacher/" + action, { code: data?.code, ...params });
      if (action !== "reissue") close();
      if (action === "create") location.hash = "teacher/" + result.code;
      else if (action === "delete") {
        if (room) location.hash = "teacher";
        else setSelected("");
      } else await refresh();
    } catch (e) {
      setError(e);
      refresh();
    }
  }
  if (!data) {
    if (issue?.status === 401) return <Login session={session} />;
    return (
      <main className="center">
        {issue ? (
          <div>
            <ErrorText error={issue} />
            <a href="#teacher">Go to dashboard</a>
          </div>
        ) : (
          "Loading classroom…"
        )}
      </main>
    );
  }
  if (preview) return <PuzzlePreview key={data.received} session={session} room={room} />;
  const waiting = data.phase === "waiting";
  const closed = data.phase === "closed";
  const count = data.teams?.filter((t) => t.name).length || 0;
  const ready = project ? count : data.teams?.filter((t) => t.connected).length || 0;
  const start = (
    <button className="primary" disabled={busy || !ready} onClick={() => open("Start session?")}>
      <Play />
      Start session
    </button>
  );
  const create = (
    <button className="primary" onClick={() => open("New session")}>
      <Plus />
      New session
    </button>
  );
  return (
    <main className={project ? "dashboard project " + data.phase : "dashboard"}>
      {project ? (
        <div className="row">
          <span className="brand">
            <img alt="" src="/mark.svg" />
            Codebreaker
          </span>
          {!waiting && (
            <>
              {closed ? (
                <strong>
                  {data.teams.filter((t) => t.finished).length} of {count} finished
                </strong>
              ) : (
                <Countdown data={data} time={time} />
              )}
              <span className="kicker">Session {data.code}</span>
            </>
          )}
        </div>
      ) : (
        <div className="row tools">
          <h1>Teacher dashboard</h1>
          <div className="actions">
            {!!data.rooms.length && (
              <select
                aria-label="Choose session"
                value={data.code}
                onChange={(e) => (location.hash = "teacher/" + e.target.value)}
              >
                {data.rooms.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} ·{" "}
                    {new Date(s.created).toLocaleDateString("en", {
                      month: "short",
                      day: "numeric",
                    })}
                  </option>
                ))}
              </select>
            )}
            <a
              className="secondary previewLink"
              href={"#teacher/preview" + (room ? "/" + room : "")}
            >
              <Eye />
              Preview puzzles
            </a>
            {!!data.code && create}
            <button
              className="icon"
              aria-label="Sign out"
              title="Sign out"
              disabled={busy}
              onClick={() => act("logout")}
            >
              <LogOut />
            </button>
          </div>
        </div>
      )}
      <ErrorText error={issue || (!modal && error)} />
      {!data.code ? (
        <section className="paper summary">
          <span className="tape" />
          <img src="/sleuth.svg" alt="" width="220" />
          <h2>Ready for a challenge?</h2>
          <p>
            Create a 10-minute session and give each team a private code. You control when the clock
            starts.
          </p>
          {create}
        </section>
      ) : (
        <>
          {(!project || waiting) && (
            <section className="paper control">
              {waiting ? (
                <Registration data={data} project={project} />
              ) : (
                <div>
                  <span className="kicker">{closed ? "Session closed" : "Time remaining"}</span>
                  {closed ? (
                    <h2>
                      {data.teams.filter((t) => t.finished).length} of {count} finished
                    </h2>
                  ) : (
                    <Countdown data={data} time={time} />
                  )}
                </div>
              )}
              {project ? (
                <div>
                  {waiting && (
                    <>
                      <p>
                        Scan to join, then enter your team code.
                        <br />6 puzzles · 10 minutes · 4–5 per team
                      </p>
                      {start}
                    </>
                  )}
                </div>
              ) : (
                <div className="commands">
                  <div className="actions">
                    <a
                      className="secondary"
                      target="_blank"
                      rel="noopener"
                      href={"#project/" + data.code}
                    >
                      <Monitor />
                      Projector
                    </a>
                    {!closed && (
                      <button className="secondary" onClick={() => open("Team codes")}>
                        <KeyRound />
                        Team codes
                      </button>
                    )}
                  </div>
                  <div className="actions">
                    {closed ? (
                      <button className="link danger" onClick={() => open("Delete session?")}>
                        <Trash2 />
                        Delete session
                      </button>
                    ) : (
                      <>
                        <button className="link danger" onClick={() => open("End session?")}>
                          <Square />
                          End session
                        </button>
                        {waiting && start}
                      </>
                    )}
                  </div>
                </div>
              )}
            </section>
          )}
          <Board data={data} project={project} />
          {!project && (
            <p className="caption">
              {waiting
                ? "Share the session code on the projector. Give each team a different private code before you start."
                : closed
                  ? "Final points: 0 or below = 1 · 1–22 = 2 · 23–37 = 3 · 38–52 = 4 · 53–60 = 5. The first team to finish all six puzzles gets 1 bonus point, already included."
                  : "Each solve earns 10 points. Each hint costs 2. Faster finishes break ties."}
            </p>
          )}
        </>
      )}
      {modal && (
        <Dialog title={modal} close={close}>
          {modal === "New session" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                act("create", { count: Number(e.currentTarget.elements.count.value) });
              }}
            >
              <p>
                Six randomized puzzles per team. The 10-minute clock starts when you press Start
                session.
              </p>
              <label>
                Number of teams
                <input type="number" name="count" min="1" max="32" required defaultValue="6" />
              </label>
              <p className="caption">1–32 teams, with 4–5 students per team.</p>
              <button className="primary wide" disabled={busy}>
                Create session
                <ArrowRight />
              </button>
            </form>
          )}
          {modal === "Team codes" && <Tickets data={data} act={act} busy={busy} />}
          {modal === "Start session?" && (
            <>
              <p>
                {count} {count === 1 ? "team has" : "teams have"} joined. Starting locks
                registration and begins the 10-minute countdown for everyone.
              </p>
              <button className="primary wide" disabled={busy} onClick={() => act("start")}>
                Start now
                <Play />
              </button>
            </>
          )}
          {modal === "End session?" && (
            <>
              <p>Stop submissions and lock the current scores? This session cannot be restarted.</p>
              <button className="primary wide" disabled={busy} onClick={() => act("end")}>
                End now
              </button>
            </>
          )}
          {modal === "Delete session?" && (
            <>
              <p>
                Permanently delete session {data.code}, all team names and scores? This cannot be
                undone.
              </p>
              <button className="primary wide" disabled={busy} onClick={() => act("delete")}>
                Delete permanently
              </button>
            </>
          )}
          <ErrorText error={error} />
        </Dialog>
      )}
    </main>
  );
}
