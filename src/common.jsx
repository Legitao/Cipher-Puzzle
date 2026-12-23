import { CSGuide } from "./cs-guide";
import React, { useEffect, useState, useRef, useCallback } from "react";
import {
  BookOpen,
  ArrowUpRight,
  ArrowLeft,
  X,
  Printer,
  UsersRound,
  Timer,
  Puzzle,
} from "lucide-react";

export async function api(action, body = {}) {
  let reply, result;
  try {
    reply = await fetch("/api/" + action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });
    result = await reply.json();
  } catch {
    throw new Error("Connection interrupted. Check your network and try again.");
  }
  if (!reply.ok) throw Object.assign(new Error(result.error), { status: reply.status });
  return { ...result, received: performance.now() };
}

// Ignore outdated polls so they cannot replace newer answer or teacher action results.
export function useSession(action, code = "") {
  const [data, setData] = useState(null);
  const [issue, setIssue] = useState(null);
  const [busy, setBusy] = useState(false);
  const generation = useRef(0);
  const writing = useRef(false);
  const refresh = useCallback(
    async (mode) => {
      if (writing.current) return;
      const id = ++generation.current;
      try {
        // A tab switch should recheck teacher access without replacing a sample.
        const verifyOnly = action === "teacher/preview" && mode === "verify";
        const next = await api(action, verifyOnly ? { verifyOnly } : { code });
        if (id === generation.current) {
          if (!verifyOnly) setData(next);
          setIssue(null);
        }
      } catch (error) {
        if (id === generation.current) {
          setIssue(error);
          if ([401, 404].includes(error.status)) setData(null);
        }
      }
    },
    [action, code],
  );
  const mutate = async (path, body) => {
    if (writing.current) return;
    generation.current++;
    writing.current = true;
    setBusy(true);
    try {
      const result = await api(path, body);
      if (result.phase) setData(result);
      setIssue(null);
      return result;
    } finally {
      writing.current = false;
      setBusy(false);
    }
  };
  const hasPreview = action === "teacher/preview" && !!data;
  useEffect(() => {
    refresh();
    return () => {
      generation.current++;
    };
  }, [refresh]);
  useEffect(() => {
    const visible = () => {
      if (!document.hidden) refresh(hasPreview ? "verify" : undefined);
    };
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("online", visible);
    return () => {
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("online", visible);
    };
  }, [refresh, hasPreview]);
  const interval = [401, 404].includes(issue?.status)
    ? null
    : issue
      ? 3200
      : data?.phase === "waiting"
        ? 1500
        : data?.phase === "running"
          ? action === "team"
            ? 4500
            : 2000
          : null;
  useEffect(() => {
    if (!interval || busy) return;
    const timer = setTimeout(() => refresh(hasPreview ? "verify" : undefined), interval);
    return () => clearTimeout(timer);
  }, [data, issue, interval, refresh, busy, hasPreview]);
  return { data, issue, busy, refresh, mutate };
}

export function useTime(data, refresh) {
  const [, tick] = useState(0);
  const time = data?.time + performance.now() - data?.received;
  const expired = data?.phase === "running" && time >= data.deadline;
  useEffect(() => {
    if (expired) {
      refresh();
      return;
    }
    if (data?.phase !== "running") return;
    const timer = setInterval(() => tick((n) => n + 1), 250);
    return () => clearInterval(timer);
  }, [expired, data?.phase, refresh]);
  return time;
}
export function clock(ms, up = false) {
  const sec = Math.max(0, (up ? Math.ceil : Math.floor)(ms / 1000));
  return [Math.floor(sec / 60), sec % 60].map((n) => String(n).padStart(2, "0")).join(":");
}
export function Countdown({ data, time }) {
  const ms = data.phase === "closed" ? 0 : data.started ? data.deadline - time : 600000;
  return (
    <strong className={"timer" + (ms <= 60000 ? " urgent" : "")}>
      <Timer aria-hidden />
      {clock(ms, true)}
    </strong>
  );
}
export function Info() {
  return (
    <div className="info">
      <span>
        <Puzzle />6 puzzles
      </span>
      <span>
        <Timer />
        10 minutes
      </span>
      <span>
        <UsersRound />
        4–5 players
      </span>
    </div>
  );
}
export function Header({ teacher = false, classic = false, showGuide = true, children }) {
  return (
    <header>
      <div className="top">
        <a className="brand" href="#home">
          <img alt="" src="/mark.svg" />
          Codebreaker
        </a>
        <nav>
          {showGuide && (
            <button className="link" onClick={() => document.getElementById("guide").showModal()}>
              <BookOpen />
              {classic ? "Cipher guide" : "CS guide"}
            </button>
          )}
          {teacher ? (
            <a href="#home">
              <ArrowLeft />
              <span>
                Student<span className="long"> view</span>
              </span>
            </a>
          ) : (
            <a href="#teacher">
              <span>
                Teacher<span className="long"> dashboard</span>
              </span>
              <ArrowUpRight />
            </a>
          )}
          {children}
        </nav>
      </div>
    </header>
  );
}
export function Dialog({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={close}>
      <div className="row">
        <h2>{title}</h2>
        <button className="icon" onClick={close} aria-label="Close">
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function ErrorText({ error }) {
  return error ? (
    <p className="error" role="alert">
      {error.message || error}
    </p>
  ) : null;
}

function GuideContent() {
  const columns = ["A", "B", "C", "D", "E", "F"];
  return (
    <>
      <h3>Alphabet numbers &amp; cipher table</h3>
      <p>
        Read one column at a time. Convert the final letters to single digits and join them in
        order.
      </p>
      <div className="scroll">
        <table className="chart">
          <thead>
            <tr>
              <th>Letter</th>
              {columns.map((l) => (
                <th key={l}>{l}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[
              ["Number", 1, 2, 3, 4, 5, 6],
              ["Atbash", "Z", "Y", "X", "W", "V", "U"],
              ["Binary", "0001", "0010", "0011", "0100", "0101", "0110"],
              ["Morse", ".-", "-...", "-.-.", "-..", ".", "..-."],
            ].map(([title, ...values]) => (
              <tr key={title}>
                <th>{title}</th>
                {values.map((v) => (
                  <td key={v}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Caesar shift</h3>
      <p>
        Move along the alphabet. One step back takes B to A. Three steps back take D to A. Wrap
        around from A to Z.
      </p>
      <p className="alpha">
        A B C D E F G H I J K L M<br />N O P Q R S T U V W X Y Z
      </p>
      <h3>Reverse alphabet (Atbash)</h3>
      <p>
        Match the first letter with the last, the second with the second-to-last, and so on. The
        pairs work in both directions.
      </p>
      <h3>Binary &amp; Morse code</h3>
      <p>
        Read each group separately. Each binary group gives one digit. Each Morse group gives one
        letter.
      </p>
      <h3>Polybius square</h3>
      <p>
        Read the row first, then the column. I and J share a cell. For example, 14 means row 1,
        column 4, or D.
      </p>
      <table className="chart square">
        <thead>
          <tr>
            <th>↓ →</th>
            {[1, 2, 3, 4, 5].map((n) => (
              <th key={n}>{n}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {["A B C D E", "F G H I/J K", "L M N O P", "Q R S T U", "V W X Y Z"].map((row, i) => (
            <tr key={row}>
              <th>{i + 1}</th>
              {row.split(" ").map((l) => (
                <td key={l}>{l}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
export function Guide({
  classic = false,
  previous = false,
  radio = false,
  voting = false,
  twoRails = false,
}) {
  const title = classic ? "Cipher guide" : "CS guide";
  const legacyHandout = classic || previous || radio || voting;
  return (
    <dialog id="guide" aria-label={title}>
      {legacyHandout && (
        <div className="printonly">
          <span className="brand">
            <img alt="" src="/mark.svg" />
            Codebreaker Challenge
          </span>
          <span>Team _______________________</span>
        </div>
      )}
      <div className="row">
        <h2>{classic ? title : "Computer science guide"}</h2>
        <div className="actions">
          {legacyHandout && (
            <button className="icon" aria-label={"Print " + title} onClick={() => window.print()}>
              <Printer />
            </button>
          )}
          <button
            className="icon"
            aria-label="Close guide"
            onClick={() => document.getElementById("guide").close()}
          >
            <X />
          </button>
        </div>
      </div>
      {classic ? (
        <GuideContent />
      ) : (
        <CSGuide previous={previous} radio={radio} voting={voting} twoRails={twoRails} />
      )}
    </dialog>
  );
}
