import React, { useEffect, useRef, useState } from "react";
import { KnowledgePanel } from "./cs-guide";
import { letterControls, LetterQuestion } from "./letters";
import { radioControls, RadioQuestion, SignalRepair } from "./radio";
import { normalize } from "../server/normalize.js";
import { receiverProgram, signalProgram } from "./receiver.js";
import { ArrowRight, RotateCcw, FileImage, Radio, BatteryMedium, Check, Undo2 } from "lucide-react";

const format = (n) => n.toLocaleString("en-US");
const labels = "ABCD";

export function Briefing({ radio, letters }) {
  return (
    <div className="brief">
      <h2>The Last Transmission</h2>
      {letters ? (
        <p>
          A research balloon has taken a photo of a storm, and your team has five minutes to get it.
          Find out which station is calling, fix the radio signal and guide a drone through the
          storm. Then send one last coded message to ask for the photo.
        </p>
      ) : radio ? (
        <p>
          A research balloon has photographed a storm. You have five minutes to tune the radio,
          contact the ground station and request the photo. Read the bits carefully and use the code
          tables on each puzzle.
        </p>
      ) : (
        <p>
          A research balloon has photographed a developing storm. Its radio is failing, and the
          battery has enough power for one last transmission. Your team has five minutes to recover
          the original image and check the signal.
        </p>
      )}
    </div>
  );
}

export function Recovered({ name, radio }) {
  return (
    <figure className="recovered">
      <img
        src="/isabel.jpg"
        alt="The eye of Hurricane Isabel surrounded by spiralling clouds, seen from space."
      />
      <figcaption>
        <strong>
          <Check />
          {name}.RAW · {radio ? "Storm photo received" : "8 of 8 blocks recovered"}
        </strong>
        <span>
          Mission image · Hurricane Isabel, photographed from the International Space Station by
          NASA’s Expedition 7 crew.
        </span>
      </figcaption>
    </figure>
  );
}

export function PuzzleHeading({ puzzle, number, total = 6, headingRef, children }) {
  return (
    <div className="puzzleHeading">
      <strong className="kicker">
        Puzzle {number} of {total}
      </strong>
      {children}
      {headingRef ? (
        <h2 ref={headingRef} tabIndex={-1} id="previewTitle">
          {puzzle.title}
        </h2>
      ) : (
        <h1>{puzzle.title}</h1>
      )}
    </div>
  );
}

function Filename({ packets, knowledge }) {
  return (
    <>
      <p>The balloon sent three packets out of order. What filename do they spell?</p>
      {knowledge}
      <table className="telemetry packets" aria-label="Packets in arrival order">
        <thead>
          <tr>
            <th>Arrival</th>
            <th>Sequence</th>
            <th>Payload (hex)</th>
          </tr>
        </thead>
        <tbody>
          {packets.map(({ sequence, hex }, i) => (
            <tr key={sequence}>
              <td>{i + 1}</td>
              <td>{String(sequence).padStart(2, "0")}</td>
              <td>
                <code>{hex}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Flags({ name, files, knowledge }) {
  return (
    <>
      <p>
        Which copy of <strong>{name}.RAW</strong> exists, is undamaged, has high resolution and
        hasn’t been uploaded?
      </p>
      {knowledge}
      <div className="bitkey">
        <strong>When a bit is 1</strong>
        <div>
          {["File exists", "Corrupted", "High resolution", "Uploaded"].map((text, i) => (
            <span key={text}>
              <b>{7 - i}</b>
              {text}
            </span>
          ))}
        </div>
        <small>Bits 3–0 are reserved for other uses.</small>
      </div>
      <table className="telemetry files" aria-label="File directory">
        <thead>
          <tr>
            <th>File ID</th>
            <th>Status register</th>
          </tr>
        </thead>
        <tbody>
          {files.map((f) => (
            <tr key={f.id}>
              <td>IMG-{f.id}</td>
              <td>
                <code>{f.bits}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

// Quantize exactly the same scene twice so that only the number of
// available shades changes. The swatches include both endpoints.
function Landscape({ levels }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas.getContext("2d");
    const image = ctx.createImageData(canvas.width, canvas.height);
    for (let x = 0; x < canvas.width; x++) {
      const far = 82 + 15 * Math.sin(x / 37) + 7 * Math.cos(x / 12) + 3 * Math.sin(x / 4);
      const middle = 104 + 23 * Math.cos(x / 50) + 7 * Math.sin(x / 10);
      const near = 128 + 19 * Math.sin(x / 51) + 3 * Math.sin(x / 6);
      const ground = 155 + 13 * Math.cos(x / 60);
      for (let y = 0; y < 180; y++) {
        let light = 0.53 + y / 310;
        if ((x - 320) ** 2 + (y - 50) ** 2 < 31 ** 2) light = 1;
        if (y > far) light = 0.59;
        if (y > middle) light = 0.41;
        if (y > near) light = 0.24;
        if (y > ground) light = 0.08;
        const offset = (y * canvas.width + x) * 4;
        const grey = (Math.round(Math.min(1, light) * (levels - 1)) * 255) / (levels - 1);
        image.data.fill(grey, offset, offset + 3);
        image.data[offset + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  }, [levels]);
  return (
    <figure>
      <canvas
        ref={ref}
        width="432"
        height="180"
        role="img"
        aria-label={
          levels === 2
            ? "Two-tone mountain silhouette with a white sky"
            : "Same scene showing the sun, shaded sky and distant mountain ridges"
        }
      />
      <figcaption>{levels} grey levels</figcaption>
      <svg
        aria-hidden="true"
        className="swatches"
        viewBox={"0 0 " + levels + " 1"}
        preserveAspectRatio="none"
      >
        {Array.from({ length: levels }, (_, i) => (
          <rect
            key={i}
            x={i}
            y="0"
            width="1"
            height="1"
            fill={"hsl(0 0% " + (i * 100) / (levels - 1) + "%)"}
          />
        ))}
      </svg>
    </figure>
  );
}

function Memory({ name, id, width, height, levels, knowledge }) {
  return (
    <>
      <p>
        How many bytes do the uncompressed pixels need? Use the fewest bits per pixel that can
        represent all the shades.
      </p>
      {knowledge}
      <div className="spec">
        <strong>
          <FileImage />
          {name}.RAW · IMG-{id}
        </strong>
        <span>
          {width} × {height} pixels
        </span>
        <span>{levels} grey levels</span>
      </div>
      <section className="grey">
        <div className="row">
          <h2>What is a grey level?</h2>
          <small>Free explanation</small>
        </div>
        <p>
          A grey level is a shade a pixel can display. The strips show the shades available in each
          version of the same scene.
        </p>
        <div className="landscapes">
          <Landscape levels={2} />
          <Landscape levels={levels} />
        </div>
      </section>
    </>
  );
}

function Pixels({ rows, value, onChange, knowledge }) {
  const [undo, setUndo] = useState([]);
  const [cursor, setCursor] = useState(0);
  const board = useRef(null);
  const blank = "0".repeat(49);
  const bits = value || blank;
  function edit(next) {
    setUndo((history) => [...history.slice(-99), bits]);
    onChange(next);
  }
  function keyMove(e, i) {
    const offsets = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -7, ArrowDown: 7 };
    if (!(e.key in offsets)) return;
    e.preventDefault();
    const n = i + offsets[e.key];
    if (n >= 0 && n < 49) board.current.children[n].focus();
  }
  return (
    <>
      <p>
        Rebuild the camera’s 7 × 7 test image. Start each row at the left and follow its pairs in
        order. Select a square to change its colour.
      </p>
      {knowledge}
      <div className="pixelKey">
        <span>
          <i />0 = white
        </span>
        <span>
          <i />1 = black
        </span>
      </div>
      <div className="decoder">
        <div className="runRows" role="group" aria-label="Encoded rows">
          {rows.map((row, i) => (
            <div key={i} className={Math.floor(cursor / 7) === i ? "selected" : ""}>
              <b>{i + 1}</b>
              <code>{row.map((pair) => "(" + pair.join(",") + ")").join(" ")}</code>
            </div>
          ))}
        </div>
        <div
          className="pixelBoard"
          ref={board}
          role="group"
          aria-label="Diagnostic image. Use arrow keys to move, space to toggle black."
        >
          {Array.from(bits, (bit, i) => (
            <button
              type="button"
              key={i}
              tabIndex={i === cursor ? 0 : -1}
              aria-label={"Row " + (Math.floor(i / 7) + 1) + ", column " + ((i % 7) + 1)}
              aria-pressed={bit === "1"}
              onFocus={() => setCursor(i)}
              onKeyDown={(e) => keyMove(e, i)}
              onClick={() => {
                setCursor(i);
                edit(bits.slice(0, i) + (bit === "1" ? "0" : "1") + bits.slice(i + 1));
              }}
            />
          ))}
        </div>
      </div>
      <div className="pixelTools">
        <button
          type="button"
          className="link"
          disabled={!undo.length}
          onClick={() => {
            onChange(undo.at(-1));
            setUndo(undo.slice(0, -1));
          }}
        >
          <Undo2 />
          Undo
        </button>
        <button
          type="button"
          className="link"
          disabled={bits === blank}
          onClick={() => edit(blank)}
        >
          <RotateCcw />
          Clear grid
        </button>
      </div>
    </>
  );
}

function LinkBudget({ name, bps, deadline, methods, knowledge }) {
  return (
    <>
      <p>
        Which method can send an exact copy of <strong>{name}.RAW</strong> before the radio shuts
        down? Include the time to process the file before sending it.
      </p>
      {knowledge}
      <div className="budget">
        <strong>
          <Radio />
          {format(bps)} bits/s
        </strong>
        <strong>
          <BatteryMedium />
          {deadline} s left
        </strong>
      </div>
      <table className="telemetry methods" aria-label="Transmission methods">
        <thead>
          <tr>
            <th>Method</th>
            <th>Processing</th>
            <th>
              File size
              <br />
              (bytes)
            </th>
            <th>Lossless</th>
          </tr>
        </thead>
        <tbody>
          {methods.map((m) => (
            <tr key={m.method}>
              <th>{m.method}</th>
              <td>{m.seconds} s</td>
              <td>{format(m.bytes)}</td>
              <td>{m.lossless ? "Yes" : "No"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Signal({ readings, method, knowledge }) {
  return (
    <>
      <p>
        The radio recorded eight signal readings during the {method} transmission. What number does
        this Python program print?
      </p>
      {knowledge}
      <div className="source">
        <strong>Python</strong>
        <pre>
          <code>{signalProgram(readings)}</code>
        </pre>
      </div>
    </>
  );
}

function Python({ incoming, method, knowledge }) {
  return (
    <>
      <p>
        The {method} transmission uses eight blocks numbered 0–7. Some blocks arrive twice. The
        receiver reports success, but the image won’t open.
      </p>
      {knowledge}
      <div className="source">
        <strong>Python</strong>
        <pre>
          <code>{receiverProgram(incoming)}</code>
        </pre>
      </div>
      <div className="arrival">
        <strong>Arrival order</strong>
        <code>{incoming.join(" → ")}</code>
      </div>
    </>
  );
}

function MissingBlocks({ puzzle, draft, update }) {
  return (
    <>
      <fieldset className="missing">
        <legend>A · Which two blocks are missing when the loop stops?</legend>
        <div>
          {[1, 2].map((n) => (
            <select
              key={n}
              aria-label={"Missing block " + n}
              required
              value={draft["block" + n] ?? ""}
              onChange={(e) => update("block" + n, e.target.value)}
            >
              <option value="">Block {n}</option>
              {Array.from("01234567", (v) => (
                <option key={v} value={v} disabled={draft["block" + (3 - n)] === v}>
                  {v}
                </option>
              ))}
            </select>
          ))}
        </div>
      </fieldset>
      <fieldset className="patches">
        <legend>B · Which fix counts each block only once?</legend>
        <p>
          Replace the last two lines inside the <code>while</code> loop. Keep the other lines as
          they are.
        </p>
        <div>
          {puzzle.data.options.map((fix, i) => (
            <label key={i}>
              <input
                type="radio"
                name="patch"
                value={labels[i]}
                checked={draft.patch === labels[i]}
                required
                onChange={() => update("patch", labels[i])}
                aria-label={"Fix " + labels[i]}
                aria-describedby={"patch-" + labels[i]}
              />
              <strong>{labels[i]}</strong>
              <code id={"patch-" + labels[i]}>{fix}</code>
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}

const controls = {
  ...radioControls,
  ...letterControls,
  filename: {
    label: "Filename without .RAW",
    placeholder: "Enter the filename",
    valid: /^[a-z0-9]{1,12}(\.raw)?$/i,
  },
  flags: { label: "File ID", placeholder: "3 digits", valid: /^(IMG-)?\d{3}$/i },
  memory: {
    label: "Storage in bytes",
    placeholder: "Bytes",
    valid: /^(\d{1,9}|\d{1,3}(,\d{3}){1,2})$/,
  },
  signal: {
    label: "Number printed",
    placeholder: "Enter a number",
    valid: /^(?:[0-9]{1,2}|0[0-9]{2}|100)$/,
  },
  classic: { label: "Four-digit code", placeholder: "— — — —", valid: /^\d{4}$/ },
};

function submission(kind, draft) {
  if (kind === "link")
    return draft.method && /^\d{1,4}$/.test(draft.time) ? draft.method + "-" + draft.time : "";
  if (kind === "python")
    return draft.block1 && draft.block2 && draft.patch
      ? draft.block1 + draft.block2 + draft.patch
      : "";
  if (kind === "repair") {
    if (!draft.bits || draft.bits.split("/").some((row) => !row.includes("1"))) return "";
    return draft.bits;
  }
  if (kind === "pixels" || kind === "mask") return draft.bits || "";
  if (kind === "drone" || kind === "flight") return normalize(kind, draft.path) ?? "";
  const text = draft.text?.trim() || "";
  if (letterControls[kind] || radioControls[kind]) return normalize(kind, text) ?? "";
  return controls[kind].valid.test(text) ? text : "";
}

function Classic({ puzzle, solved }) {
  return (
    <>
      {puzzle.instructions.length === 1 ? (
        <p>{puzzle.instructions[0]}</p>
      ) : (
        <ol>
          {puzzle.instructions.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
      )}
      <div className={"symbols type" + solved}>
        {puzzle.symbols.map((item, i) => (
          <code key={i}>{item}</code>
        ))}
      </div>
      {puzzle.clues && (
        <ul>
          {puzzle.clues.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </>
  );
}

export function PuzzleForm({
  data,
  submit,
  disabled,
  seconds,
  ended,
  clearMessage,
  previewDraft,
  onPreviewChange,
}) {
  const { puzzle } = data;
  const kind = puzzle.kind || "classic";
  const control = controls[kind];
  const field = useRef(null);
  // Keep unsent interactive answers in this team's tab only.
  // The server remains the source of truth for hints, progress and scores.
  const preview = !!onPreviewChange;
  const storageKey = {
    repair: "signal",
    rail: "signal",
    fence: "signal",
    drone: "route",
    flight: "route",
    request: "route",
    mask: "switches",
    uplink: "switches",
    pixels: "sketch",
    link: "sketch",
  }[kind];
  const sketchKey = preview || !storageKey ? null : storageKey + ":" + data.code + ":" + data.name;
  const [localDraft, setLocalDraft] = useState(() => {
    if (sketchKey) {
      try {
        const value = sessionStorage.getItem(sketchKey);
        if (
          (kind === "drone" || kind === "flight") &&
          value &&
          /^[A-Z]+$/.test(value) &&
          value.length <= puzzle.data.commands.length &&
          new Set(value).size === value.length &&
          [...value].every((letter) => puzzle.data.grid.includes(letter))
        )
          return { path: value };
        if (["repair", "mask", "pixels"].includes(kind) && normalize(kind, value))
          return { bits: value };
      } catch {
        /* Storage may be disabled on shared devices. */
      }
    }
    return {};
  });
  useEffect(() => {
    if (sketchKey && ["rail", "fence", "link", "uplink", "request"].includes(kind))
      try {
        sessionStorage.removeItem(sketchKey);
      } catch {}
    if (!preview && window.matchMedia("(pointer:fine)").matches)
      field.current?.focus({ preventScroll: true });
  }, [kind, sketchKey, preview]);

  const draft = preview ? previewDraft : localDraft;
  function update(key, value) {
    if (preview) {
      onPreviewChange({ ...draft, [key]: value });
      return;
    }
    clearMessage();
    setLocalDraft((old) => ({ ...old, [key]: value }));
    if (sketchKey && (key === "bits" || key === "path"))
      try {
        sessionStorage.setItem(sketchKey, value);
      } catch {}
  }

  // Keep each question above its reference, with the task data directly below.
  const task = {
    ...puzzle.data,
    knowledge: puzzle.kind && <KnowledgePanel kind={kind} preview={preview} />,
  };
  const answer = submission(kind, draft);
  const blocked = disabled || ended || seconds > 0 || !answer;
  const label = ended
    ? "Time’s up"
    : seconds
      ? "Try again in " + seconds + "s"
      : kind === "uplink" || kind === "request"
        ? "Send request"
        : kind === "drone" || kind === "flight"
          ? "Check route"
          : kind === "repair"
            ? "Check signal"
            : kind === "mask"
              ? "Check output"
              : kind === "python" || kind === "signal"
                ? "Submit recovery"
                : kind === "pixels"
                  ? "Check image"
                  : "Check answer";
  const button = (
    <button type="submit" disabled={blocked} className={"primary" + (control ? "" : " wide")}>
      {label}
      <ArrowRight />
    </button>
  );

  return (
    <form
      className={"question task-" + kind}
      onSubmit={async (e) => {
        e.preventDefault();
        if (blocked) return;
        if ((await submit(answer)) === false) field.current?.select();
      }}
    >
      {(letterControls[kind] || kind === "drone" || kind === "flight") && (
        <LetterQuestion
          kind={kind}
          data={puzzle.data}
          knowledge={task.knowledge}
          path={draft.path}
          onChange={(path) => update("path", path)}
        />
      )}
      {kind === "repair" && (
        <SignalRepair {...task} value={draft.bits} onChange={(value) => update("bits", value)} />
      )}
      {(radioControls[kind] || kind === "mask") && (
        <RadioQuestion
          kind={kind}
          data={puzzle.data}
          knowledge={task.knowledge}
          value={draft.bits}
          onChange={(value) => update("bits", value)}
        />
      )}
      {kind === "filename" && <Filename {...task} />}
      {kind === "flags" && <Flags {...task} />}
      {kind === "memory" && <Memory {...task} />}
      {kind === "pixels" && (
        <Pixels {...task} value={draft.bits} onChange={(value) => update("bits", value)} />
      )}
      {kind === "link" && <LinkBudget {...task} />}
      {kind === "signal" && <Signal {...task} />}
      {kind === "python" && <Python {...task} />}
      {kind === "classic" && <Classic solved={data.solved} puzzle={puzzle} />}
      {control ? (
        <div className="response">
          <label htmlFor="answer">{control.label}</label>
          <div className="answer">
            <input
              id="answer"
              value={draft.text || ""}
              required
              ref={field}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck="false"
              inputMode={
                control.inputMode ||
                (kind === "filename" || letterControls[kind] || radioControls[kind]
                  ? "text"
                  : "numeric")
              }
              aria-describedby={control.format ? "answerFormat" : undefined}
              maxLength={kind === "classic" ? 4 : kind === "signal" ? 3 : 24}
              placeholder={control.placeholder}
              onChange={(e) => update("text", e.target.value)}
            />
            {button}
          </div>
          {control.format && (
            <small className="answerFormat" id="answerFormat">
              {control.format}
            </small>
          )}
        </div>
      ) : (
        <>
          {kind === "link" && (
            <div className="compound">
              <label>
                Method
                <select
                  value={draft.method || ""}
                  onChange={(e) => update("method", e.target.value)}
                  required
                >
                  <option value="">Select method</option>
                  {puzzle.data.methods.map((m) => (
                    <option key={m.method}>{m.method}</option>
                  ))}
                </select>
              </label>
              <label>
                Total time (seconds)
                <input
                  inputMode="numeric"
                  autoComplete="off"
                  value={draft.time || ""}
                  placeholder="Seconds"
                  required
                  maxLength={4}
                  onChange={(e) => update("time", e.target.value.replace(/\D/g, ""))}
                />
              </label>
            </div>
          )}
          {kind === "python" && <MissingBlocks puzzle={puzzle} draft={draft} update={update} />}
          {button}
        </>
      )}
    </form>
  );
}
