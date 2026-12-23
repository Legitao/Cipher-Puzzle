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
import { finalPoints } from "./standings";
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
        <p>Enter the codes your teacher gave you, then pick a team name.</p>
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
        <p>Your first puzzle will open as soon as your teacher starts the clock.</p>
        {data.mission && <Briefing radio={data.radio} letters={data.letters} />}
        <div className="rules">
          <h2>How to play</h2>
          <ul>
            <li>
              Solve each puzzle to unlock the next.{" "}
              {data.mission ? "Take turns entering answers." : "Enter four digits without spaces."}
            </li>
            <li>
              Each puzzle is worth 10 points. You can use one hint per puzzle, but it costs 2
              points.
            </li>
            <li>
              At the end, your score is converted to 1–5 final points. The first team to finish all
              six puzzles gets 1 bonus point.
            </li>
            <li>
              After three wrong answers in a row, you’ll have to wait 5 seconds. If teams tie, the
              faster one wins.
            </li>
            <li>
              {data.mission
                ? "Every puzzle comes with a free explanation and an example."
                : "Use the cipher guide."}{" "}
              You can use scratch paper, but don’t search online.
            </li>
          </ul>
        </div>
        <button className="secondary" onClick={() => document.getElementById("guide").showModal()}>
          <BookOpen />
          Look over the {data.mission ? "CS guide" : "cipher guide"}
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
              ? "You got the photo!"
              : "Challenge complete!"
            : "The session is over"}
        </h1>
        <p>
          {data.name} · Session {data.code}
        </p>
        <h2 className="total">
          {data.score} <small>pts</small>
        </h2>
        <p className="finalPoints">
          Final points: <strong>{finalPoints(data.score, data.first)}</strong>
          {data.first && " (includes 1 bonus point for finishing first)"}
        </p>
        <p>
          {data.solved}/6 puzzles solved · {data.hints} {data.hints === 1 ? "hint" : "hints"} used
          {data.finished && " · Finished in " + clock(data.finished - data.started)}
        </p>
        {data.recovered && <Recovered name={data.recovered} radio={data.radio || data.letters} />}
        <p>Your teacher can see your score.</p>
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
        setMessage({ error: "Not quite. Check your work and try again." });
      } else if (result?.correct) {
        setMessage({ ok: "Correct! Let a teammate enter the next answer." });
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
              : "A hint costs 2 points, and you only get one per puzzle."}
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
          twoRails={data?.twoRails}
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
              Try again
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
