import React, { useState, useEffect } from "react";
import {
  ArrowRight,
  Lightbulb,
  Check,
  LockKeyhole,
  KeyRound,
  Trophy,
  TimerOff,
  BookOpen,
  AlarmClock,
  UsersRound,
  Hash,
} from "lucide-react";
import { Briefing, Recovered, PuzzleForm, PuzzleHeading } from "./mission";
import {
  Header,
  Guide,
  ErrorText,
  Dialog,
  Info,
  Countdown,
  clock,
  useSession,
  useTime,
} from "./common";

function Join({ room, session }) {
  const [error, setError] = useState(null);
  async function submit(event) {
    event.preventDefault();
    setError(null);
    try {
      await session.mutate("join", Object.fromEntries(new FormData(event.currentTarget)));
      await session.refresh();
    } catch (e) {
      setError(e);
    }
  }
  return (
    <main className="landing">
      <section className="hero">
        <h1>
          Codebreaker
          <br />
          <span>
            Challenge
            <svg viewBox="0 0 364 28" aria-hidden="true">
              <path
                d="M7 23Q121 -1 351 14Q228 10 96 23"
                stroke="#ffd531"
                fill="none"
                strokeWidth="9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </h1>
        <Info />
        <img src="/sleuth.svg" className="mascot" alt="" />
      </section>
      <section className="paper join">
        <span className="tape" aria-hidden />
        <h2>Join a session</h2>
        <p>Use the codes from your teacher to join.</p>
        <form onSubmit={submit}>
          <label>
            Session code
            <div className="field">
              <Hash />
              <input
                className="code"
                name="code"
                placeholder="e.g. K7M4P"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck="false"
                required
                maxLength="5"
                minLength="5"
                defaultValue={room?.slice(0, 5)}
              />
            </div>
          </label>
          <label>
            Team code
            <div className="field">
              <KeyRound />
              <input
                className="code"
                name="ticket"
                placeholder="e.g. B8RN24"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck="false"
                required
                maxLength="6"
                minLength="6"
              />
            </div>
          </label>
          <label>
            Team name
            <div className="field">
              <UsersRound />
              <input
                name="name"
                placeholder="Choose a team name"
                autoComplete="off"
                required
                maxLength="24"
              />
            </div>
          </label>
          <ErrorText error={error || session.issue} />
          <button className="primary wide" disabled={session.busy}>
            {session.busy ? "Joining…" : "Join session"}
            <ArrowRight />
          </button>
        </form>
      </section>
    </main>
  );
}

function Waiting({ data }) {
  return (
    <main className="center">
      <section className="paper summary">
        <span className="tape" />
        <span className="badge">
          <AlarmClock />
          Session {data.code}
        </span>
        <h1>You're in, {data.name}!</h1>
        <p>
          Waiting for your teacher to start the clock. Your first puzzle will open automatically.
        </p>
        {data.mission && <Briefing radio={data.radio} letters={data.letters} />}
        <Info />
        <div className="rules">
          <h2>How to play</h2>
          <ul>
            <li>
              Solve each puzzle to unlock the next.{" "}
              {data.mission ? "Take turns entering answers." : "Enter four digits without spaces."}
            </li>
            <li>Earn 10 points per puzzle. One optional hint per puzzle costs 2 points.</li>
            <li>Three wrong answers trigger a 5-second pause. Faster finishes break ties.</li>
            <li>
              {data.mission
                ? "Each puzzle includes a free explanation and example."
                : "Use the cipher guide."}{" "}
              You can use scratch paper. No online searches.
            </li>
          </ul>
        </div>
        <button className="secondary" onClick={() => document.getElementById("guide").showModal()}>
          <BookOpen />
          Review {data.mission ? "CS guide" : "cipher guide"}
        </button>
      </section>
    </main>
  );
}

function Results({ data, session }) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  const [error, setError] = useState(null);
  async function leave() {
    try {
      await session.mutate("leave");
      location.hash = "home";
      await session.refresh();
    } catch (e) {
      setError(e);
    }
  }
  return (
    <main className="center">
      <section className="paper summary">
        <span className="tape" />
        {data.finished ? <Trophy className="bigIcon" /> : <TimerOff className="bigIcon" />}
        <h1>
          {data.finished
            ? data.mission
              ? "Data recovered!"
              : "Challenge complete!"
            : "Session closed"}
        </h1>
        <p>
          {data.name} · Session {data.code}
        </p>
        <h2 className="total">
          {data.score} <small>pts</small>
        </h2>
        <p>
          {data.solved}/6 puzzles solved · {data.hints} {data.hints === 1 ? "hint" : "hints"} used
          {data.finished && " · Finished in " + clock(data.finished - data.started)}
        </p>
        {data.recovered && <Recovered name={data.recovered} radio={data.radio || data.letters} />}
        <p>Your score is saved on the teacher dashboard.</p>
        <ErrorText error={error} />
        <button className="primary" disabled={session.busy} onClick={leave}>
          Back to join screen
          <ArrowRight />
        </button>
      </section>
    </main>
  );
}

function Challenge({ data, session, time }) {
  const [message, setMessage] = useState(null);
  const [hintDialog, setHintDialog] = useState(false);
  const puzzle = data.puzzle;
  const seconds = Math.max(0, Math.ceil((data.blocked - time) / 1000));
  const ended = time >= data.deadline;
  useEffect(() => {
    setHintDialog(false);
    window.scrollTo(0, 0);
  }, [data.solved]);
  async function act(path, answer) {
    setHintDialog(false);
    setMessage(null);
    try {
      const result = await session.mutate(path, { revision: data.revision, answer });
      if (result?.correct === false) {
        setMessage({ error: "That answer didn’t match. Try again." });
      } else if (result?.correct) {
        setMessage({ ok: "Correct! Pass control to a teammate." });
      }
      return result?.correct;
    } catch (e) {
      setMessage({ error: e.message });
      session.refresh();
    }
  }
  return (
    <main className="play">
      <div className="status row">
        <strong>{data.name}</strong>
        <div className="actions">
          <span className="badge">{data.score} pts</span>
          <Countdown data={data} time={time} />
        </div>
      </div>
      <ol className="progress" aria-label="Puzzle progress">
        {Array.from({ length: 6 }, (_, i) => (
          <li
            key={i}
            className={data.solved > i ? "done" : data.solved === i ? "current" : ""}
            aria-label={
              "Puzzle " +
              (i + 1) +
              (data.solved > i ? ", solved" : data.solved === i ? ", current" : ", locked")
            }
          >
            {data.solved > i ? <Check /> : data.solved === i ? i + 1 : <LockKeyhole />}
          </li>
        ))}
      </ol>
      <section className="paper challenge">
        <PuzzleHeading key={puzzle.kind || "classic"} puzzle={puzzle} number={data.solved + 1}>
          <button
            className="link hint"
            disabled={session.busy || ended}
            onClick={() =>
              puzzle.hint
                ? document.getElementById("hint").scrollIntoView({ block: "nearest" })
                : setHintDialog(true)
            }
          >
            <Lightbulb />
            {puzzle.hint ? "Hint used" : "Hint (−2 pts)"}
          </button>
        </PuzzleHeading>
        {message?.ok && (
          <p role="status" className="success">
            {message.ok}
          </p>
        )}
        {puzzle.hint && (
          <p id="hint" role="status" className="note">
            <strong>Hint · </strong>
            {puzzle.hint}
          </p>
        )}
        <PuzzleForm
          key={data.solved}
          data={data}
          disabled={session.busy}
          seconds={seconds}
          ended={ended}
          submit={(answer) => act("answer", answer)}
          clearMessage={() => setMessage(null)}
        />
        <ErrorText error={message?.error} />
      </section>
      {hintDialog && (
        <Dialog title="Use your hint?" close={() => setHintDialog(false)}>
          <p>
            {puzzle.kind === "memory"
              ? "Spend 2 points to see how to calculate bits per pixel from the number of grey levels."
              : "This costs 2 points. You get one hint per puzzle."}
          </p>
          <button className="primary wide" onClick={() => act("hint")}>
            Reveal hint
            <Lightbulb />
          </button>
        </Dialog>
      )}
    </main>
  );
}

export function Student({ room }) {
  const session = useSession("team");
  const { data, refresh } = session;
  const time = useTime(data, refresh);
  const classic = data?.mission === false;
  const showGuide = !data?.puzzle?.kind;
  return (
    <>
      <Header classic={classic} showGuide={showGuide} />
      <StudentView session={session} time={time} room={room} />
      {showGuide && (
        <Guide
          classic={classic}
          radio={data?.radio}
          voting={data?.voting}
          previous={data?.mission && !data?.radio && !data?.letters}
        />
      )}
    </>
  );
}
function StudentView({ session, time, room }) {
  const { data, issue, refresh } = session;
  if (!data)
    return (
      <main className="center">
        {issue ? (
          <div>
            <ErrorText error={issue} />
            <button className="secondary" onClick={refresh}>
              Retry
            </button>
          </div>
        ) : (
          "Connecting…"
        )}
      </main>
    );
  if (!data.phase) return <Join session={session} room={room} />;
  return (
    <>
      {issue && (
        <div className="banner" role="alert">
          {issue.message} Reconnecting…
        </div>
      )}
      {data.phase === "closed" || data.finished ? (
        <Results data={data} session={session} />
      ) : data.phase === "waiting" ? (
        <Waiting data={data} />
      ) : (
        <Challenge session={session} data={data} time={time} />
      )}
    </>
  );
}
