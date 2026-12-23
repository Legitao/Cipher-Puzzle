import React, { useEffect, useState, useRef } from "react";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, Lightbulb, RefreshCw } from "lucide-react";
import { ErrorText } from "./common";
import { PuzzleForm, PuzzleHeading, Recovered } from "./mission";
import { normalize } from "../server/normalize.js";

function Solution({ solution }) {
  const { result, steps } = solution;
  return (
    <section className="worked" aria-label="Worked solution">
      <h3>{result}</h3>
      {steps.map((line, i) => (
        <p key={i}>{line}</p>
      ))}
    </section>
  );
}

export function PuzzlePreview({ session, room }) {
  const { puzzles } = session.data;
  const [current, setCurrent] = useState(0);
  const [attempts, setAttempts] = useState(() => puzzles.map(() => ({ draft: {} })));
  const [showSolution, setShowSolution] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [loading, setLoading] = useState(false);
  const feedback = useRef(null);
  const heading = useRef(null);
  const puzzle = puzzles[current];
  const attempt = attempts[current];
  const completed = attempts.filter((p) => p.correct).length;
  const back = room ? "#teacher/" + room : "#teacher";

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [current]);

  function goTo(index) {
    if (index === current) return;
    setCurrent(index);
    setShowSolution(false);
    setShowHint(false);
  }

  function setAttempt(next) {
    setAttempts((prev) => prev.map((item, i) => (i === current ? next : item)));
  }

  function check(answer) {
    const correct = normalize(puzzle.kind, answer) === puzzle.answer;
    setAttempt({ ...attempt, correct });
    requestAnimationFrame(() => feedback.current?.scrollIntoView({ block: "nearest" }));
    return correct;
  }

  async function newSet() {
    setLoading(true);
    await session.refresh();
    setLoading(false);
  }

  return (
    <main className="dashboard preview">
      <div className="row previewIntro">
        <div>
          <h1>Puzzle preview</h1>
          <p>Try any puzzle in a sample set. No timer, team codes or scores.</p>
        </div>
        <div className="actions">
          <a className="link" href={back}>
            <ArrowLeft />
            Back to dashboard
          </a>
          <button className="secondary" disabled={loading} onClick={newSet}>
            <RefreshCw />
            {loading ? "Loading…" : "New sample"}
          </button>
        </div>
      </div>
      <ErrorText error={session.issue} />
      <div className="previewLayout">
        <aside className="paper previewTools" aria-label="Teacher controls">
          <span className="tape" aria-hidden="true" />
          <div className="row">
            <h2>Jump to puzzle</h2>
            <span className="attemptCount">
              {completed}/{puzzles.length} solved
            </span>
          </div>
          <div className="jump" role="group" aria-label="Choose a puzzle">
            {puzzles.map((p, i) => (
              <button
                key={p.kind}
                onClick={() => goTo(i)}
                title={p.title}
                aria-label={`Puzzle ${i + 1}, ${p.title}${attempts[i].correct ? ", solved" : ""}`}
                aria-current={current === i ? "step" : undefined}
                className={attempts[i].correct ? "answered" : ""}
              >
                {i + 1}
                {attempts[i].correct && <Check aria-hidden="true" />}
              </button>
            ))}
          </div>
          <button
            className="secondary reveal"
            aria-expanded={showSolution}
            aria-controls="solution"
            onClick={() => setShowSolution(!showSolution)}
          >
            {showSolution ? (
              <>
                <EyeOff />
                Hide solution
              </>
            ) : (
              <>
                <Eye />
                Show solution
              </>
            )}
          </button>
          <div id="solution" hidden={!showSolution}>
            {showSolution && <Solution solution={puzzle.solution} />}
          </div>
        </aside>
        <section className="paper challenge previewChallenge" aria-labelledby="previewTitle">
          <PuzzleHeading
            key={current}
            puzzle={puzzle}
            number={current + 1}
            total={puzzles.length}
            headingRef={heading}
          >
            <button
              className="link hint"
              aria-expanded={showHint}
              aria-controls="previewHint"
              onClick={() => setShowHint(!showHint)}
            >
              <Lightbulb />
              {showHint ? "Hide hint" : "Show hint"}
            </button>
          </PuzzleHeading>
          <p className="note" hidden={!showHint} id="previewHint">
            <strong>Hint · </strong>
            {puzzle.hint}
          </p>
          <PuzzleForm
            key={puzzle.kind}
            data={{ puzzle, solved: current }}
            previewDraft={attempt.draft}
            onPreviewChange={(draft) => setAttempt({ draft })}
            submit={check}
            disabled={loading}
          />
          {attempt.correct !== undefined && (
            <div ref={feedback} role="status" className={attempt.correct ? "success" : "error"}>
              {attempt.correct
                ? completed === puzzles.length
                  ? "Correct! All six puzzles solved."
                  : "Correct!"
                : "That answer didn’t match. Try again or show the solution."}
            </div>
          )}
          {current === puzzles.length - 1 && attempt.correct && (
            <Recovered name={puzzles[5].data.image} radio />
          )}
          <div className="row previewFoot">
            <button className="link" onClick={() => goTo(current - 1)} disabled={!current}>
              <ArrowLeft />
              Previous
            </button>
            {current < puzzles.length - 1 ? (
              <button className="link" onClick={() => goTo(current + 1)}>
                Next puzzle
                <ArrowRight />
              </button>
            ) : (
              <a className="link" href={back}>
                Dashboard
                <ArrowRight />
              </a>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
