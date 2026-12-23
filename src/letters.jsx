import React from "react";
import { Image as ImageIcon, KeyRound, Radio, RotateCcw, Undo2, CloudSun, Map } from "lucide-react";
import { Signal } from "./letter-guide";
import { DataPair } from "./radio";

export const letterControls = {
  morse: {
    label: "Station call sign",
    placeholder: "Four letters",
    format: "Read the groups from left to right.",
  },
  vote: {
    label: "Original word",
    placeholder: "Five letters",
    format: "Enter one letter from each column.",
  },
  rail: {
    label: "Scrambled report",
    placeholder: "Five letters",
    format: "Enter the top rail followed by the bottom rail.",
  },
  request: {
    label: "Coded photo request",
    placeholder: "Four letters",
    format: "Enter the letters after both steps.",
  },
};

const arrows = { Up: "↑", Right: "→", Down: "↓", Left: "←" };
function Drone({ grid, facing, commands, path = "", onChange }) {
  function enter(letter) {
    if (letter === "@") return;
    const index = path.indexOf(letter);
    if (index !== -1) onChange(path.slice(0, index));
    else if (path.length < 4) onChange(path + letter);
  }
  function navigate(e) {
    const tiles = Array.from(e.currentTarget.querySelectorAll("button"));
    const i = tiles.indexOf(e.target);
    const offset = { ArrowUp: -4, ArrowDown: 4, ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!offset || i < 0) return;
    e.preventDefault();
    if ((offset === 1 && i % 4 === 3) || (offset === -1 && i % 4 === 0)) return;
    tiles[i + offset]?.focus();
  }
  return (
    <div className="dataCard flight">
      <div className="flightHeader">
        <strong className="dataTitle">
          <Map aria-hidden="true" />
          Relay map
        </strong>
        <span>
          Start facing{" "}
          <b>
            {facing.toLowerCase()} {arrows[facing]}
          </b>
        </span>
      </div>
      <div className="flightBody">
        <div className="flightPlan" role="group" aria-label="Commands and selected letters">
          {commands.map((command, i) => (
            <div
              key={i}
              className={i === path.length ? "nextMove" : i < path.length ? "moved" : ""}
            >
              <span>{i + 1}</span>
              <strong>{command}</strong>
              <code>{path[i] || "–"}</code>
            </div>
          ))}
        </div>
        <div
          className="flightMap"
          role="group"
          aria-label="Drone map. Use arrow keys to move and Space to select."
          onKeyDown={navigate}
        >
          {Array.from(grid, (letter, i) => {
            const place = path.indexOf(letter);
            const start = letter === "@";
            const location = "row " + (Math.floor(i / 4) + 1) + ", column " + ((i % 4) + 1);
            return (
              <div className="mapCell" key={letter}>
                <button
                  type="button"
                  className={start ? "droneStart" : ""}
                  aria-label={
                    (start ? "Start facing " + facing.toLowerCase() : letter) +
                    ", " +
                    location +
                    (place < 0 ? "" : ", move " + (place + 1) + " of 4")
                  }
                  aria-pressed={start ? undefined : place >= 0}
                  aria-disabled={start || (path.length === 4 && place === -1)}
                  tabIndex={start ? -1 : 0}
                  onClick={() => enter(letter)}
                >
                  {start ? <span aria-hidden="true">{arrows[facing]}</span> : letter}
                </button>
                {place !== -1 && <small aria-hidden="true">{place + 1}</small>}
              </div>
            );
          })}
        </div>
      </div>
      <div className="flightControls">
        <span role="status" aria-live="polite" aria-atomic="true">
          {path.length}/4
          {path && <code>{" · " + path}</code>}
        </span>
        <button
          type="button"
          className="link"
          disabled={!path}
          onClick={() => onChange(path.slice(0, -1))}
        >
          <Undo2 aria-hidden="true" />
          Undo
        </button>
        <button type="button" className="link" disabled={!path} onClick={() => onChange("")}>
          <RotateCcw aria-hidden="true" />
          Reset
        </button>
      </div>
    </div>
  );
}

export function LetterQuestion({ kind, data, knowledge, path, onChange }) {
  switch (kind) {
    case "morse":
      return (
        <>
          <p>A station is calling the balloon in Morse code. What is its four-letter call sign?</p>
          {knowledge}
          <div className="dataCard">
            <strong className="dataTitle">
              <Radio aria-hidden="true" />
              Incoming signal
            </strong>
            <div className="incomingMorse">
              {data.signals.map((value, i) => (
                <Signal key={i} value={value} />
              ))}
            </div>
          </div>
        </>
      );
    case "vote":
      return (
        <>
          <p>
            Radio interference damaged all three copies of a field report. What five-letter word did
            the balloon send?
          </p>
          {knowledge}
          <div className="dataCard">
            <strong className="dataTitle">
              <CloudSun aria-hidden="true" />
              Received copies
            </strong>
            <table className="reports" aria-label="Three copies of the field report">
              <tbody>
                {data.copies.map((copy, i) => (
                  <tr key={i}>
                    <th scope="row">Copy {i + 1}</th>
                    {Array.from(copy, (letter, j) => (
                      <td key={j}>
                        <code>{letter}</code>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      );
    case "rail":
      return (
        <>
          <p>
            Send the field report to the weather team using the two-rail fence cipher. What five
            letters will you send?
          </p>
          {knowledge}
          <div className="dataCard">
            <strong className="dataTitle">
              <CloudSun aria-hidden="true" />
              Received report
            </strong>
            <div className="reportWord">
              {Array.from(data.report, (letter, i) => (
                <code key={i}>{letter}</code>
              ))}
            </div>
          </div>
        </>
      );
    case "drone":
      return (
        <>
          <p>
            A drone can relay the signal through the storm. Follow its commands in order. Select
            each square it lands on, starting with the first move.
          </p>
          {knowledge}
          <Drone {...data} path={path} onChange={onChange} />
        </>
      );
    case "request":
      return (
        <>
          <p>
            Request the storm photo. Apply the Caesar shift to the photo ID, then put the shifted
            letters through the two-rail fence cipher.
          </p>
          {knowledge}
          <div className="signalPair">
            <DataPair title="Photo ID" icon={<ImageIcon aria-hidden="true" />}>
              {data.image}
            </DataPair>
            <DataPair title="Shift" icon={<KeyRound aria-hidden="true" />}>
              +{data.shift}
            </DataPair>
          </div>
        </>
      );
  }
}
