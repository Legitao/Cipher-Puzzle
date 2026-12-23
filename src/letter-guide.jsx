import React from "react";
import { morse, marks } from "./morse";
import { Alphabet, radioTopics } from "./radio-guide";

function Example({ children }) {
  return (
    <p className="guideExample">
      <strong>Example</strong> {children}
    </p>
  );
}

export function Signal({ value }) {
  const spoken = Array.from(value, (c) => (c === "." ? "dot" : "dash")).join(" ");
  return (
    <code className="morseMark" role="img" aria-label={spoken}>
      {marks(value)}
    </code>
  );
}

function MorseChart() {
  return (
    <div className="morseChart" role="group" aria-label="Morse alphabet">
      {Object.entries(morse).map(([letter, value]) => (
        <div key={letter}>
          <b>{letter}</b>
          <Signal value={value} />
        </div>
      ))}
      <div className="markKey">
        <span>• dot</span>
        <span>− dash</span>
      </div>
    </div>
  );
}

// Rows holds the rail each letter sits on, counting from zero at the top.
function RailDemo({ word, rows, label }) {
  const names = rows.includes(2) ? ["Top", "Middle", "Bottom"] : ["Top", "Bottom"];
  const height = names.length * 30;
  const points = rows.map((row, i) => [((i + 0.5) * 100) / word.length, row * 30 + 15].join(","));
  return (
    <div
      className={"railDemo" + (names.length === 3 ? " threeRails" : "")}
      role="img"
      aria-label={label}
    >
      {names.map((name) => (
        <span key={name}>{name}</span>
      ))}
      <div>
        <svg viewBox={"0 0 100 " + height} preserveAspectRatio="none" aria-hidden="true">
          <polyline
            points={points.join(" ")}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="4 3"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {Array.from(word, (letter, i) => (
          <b key={i} className={"railCol" + i + " railRow" + rows[i]}>
            {letter}
          </b>
        ))}
      </div>
    </div>
  );
}

// Students see a worked example with unrelated data before each puzzle.
// The lobby guide shares these explanations and needs only one alphabet strip.
export const letterTopics = {
  morse: {
    title: "Reading Morse code",
    body: (
      <>
        <p>
          Morse code spells out letters with short signals called <strong>dots</strong> and long
          signals called <strong>dashes</strong>. In this puzzle, each box is one letter. Find the
          matching pattern in the chart.
        </p>
        <Example>
          <Signal value="..." /> is S and <Signal value="---" /> is O, so{" "}
          <strong>••• / −−− / •••</strong> spells <strong>SOS</strong>.
        </Example>
        <MorseChart />
      </>
    ),
  },
  repair: {
    title: "Bit rotation and XOR",
    body: (
      <>
        <p>
          A <strong>bit</strong> is a 0 or a 1. To rotate <strong>left</strong> by two, move the
          first two bits to the end. To rotate <strong>right</strong> by two, move the last two bits
          to the front. Keep those two bits in the same order.
        </p>
        <p>
          Next, use the <strong>XOR mask</strong> on the rotated row, one column at a time. If the
          mask has a <strong>0</strong>, keep the bit. If it has a <strong>1</strong>, change 0 to 1
          or 1 to 0.
        </p>
        <Example>
          Rotating <code>1001</code> left by two gives <code>0110</code>. The mask <code>0101</code>{" "}
          then flips the second and fourth bits, so you get <strong>0011</strong>.
        </Example>
      </>
    ),
  },
  vote: {
    title: "Majority voting",
    body: (
      <>
        <p>
          Sending a message several times can help fix errors. Look <strong>down one column</strong>{" "}
          at a time. Two copies agree and one is wrong. Keep the matching letter, then move one
          column to the right.
        </p>
        <Example>
          If a column reads <code>M, T, M</code> from top to bottom, keep <strong>M</strong>. It
          appears twice.
        </Example>
      </>
    ),
  },
  rail: {
    title: "The two-rail fence cipher",
    body: (
      <>
        <p>
          A “rail” is just a row. Write the first letter on the top row and the second on the bottom
          row, then keep switching back and forth. When you’re done, read across the{" "}
          <strong>top row</strong>, then the <strong>bottom row</strong>.
        </p>
        <RailDemo
          word="RADIO"
          rows={[0, 1, 0, 1, 0]}
          label="RADIO alternates between two rows. R, D, O are on top. A, I are on the bottom."
        />
        <Example>
          <code>RADIO</code> splits into <code>RDO</code> on top and <code>AI</code> on the bottom.
          Put them together to get <strong>RDOAI</strong>.
        </Example>
      </>
    ),
  },
  fence: {
    title: "The three-rail fence cipher",
    body: (
      <>
        <p>
          A “rail” is just a row. Write the letters in a zigzag: top, middle, bottom, then back up
          through the middle to the top, and so on. Then read across the <strong>top row</strong>,
          the <strong>middle row</strong> and the <strong>bottom row</strong>.
        </p>
        <RailDemo
          word="WEATHER"
          rows={[0, 1, 2, 1, 0, 1, 2]}
          label="WEATHER zigzags across three rows. W, H are on top. E, T, E are in the middle. A, R are on the bottom."
        />
        <Example>
          <code>WEATHER</code> splits into <code>WH</code>, <code>ETE</code> and <code>AR</code>.
          Put them together to get <strong>WHETEAR</strong>.
        </Example>
      </>
    ),
  },
  shift: radioTopics.shift,
  drone: {
    title: "Following directions",
    body: (
      <>
        <p>
          The drone starts out facing the way the arrow points. <strong>Ahead</strong> means move
          forward one square. <strong>Left</strong> or <strong>Right</strong> means make a quarter
          turn that way, then move forward one square. Turn from the drone’s point of view, not
          yours. It stays facing that way for the next command.
        </p>
        <Example>
          If the drone is facing <strong>down ↓</strong>, a left turn points it toward the{" "}
          <strong>right side of the map →</strong>.
        </Example>
      </>
    ),
  },
  request: {
    title: "Combining two ciphers",
    body: (
      <>
        <ol className="radioSteps">
          <li>Shift each letter forward by the key. After Z, go back to A.</li>
          <li>
            Put the <strong>shifted</strong> letters on just two rails, top and bottom. Write down
            the first and third letters, then the second and fourth.
          </li>
        </ol>
        <Example>
          With a key of +2, <code>LAMP</code> becomes <code>NCOR</code>. The rails are{" "}
          <code>NO</code> and <code>CR</code>, so you send <strong>NOCR</strong>.
        </Example>
      </>
    ),
  },
};

// The longer flight puzzle follows the same rules on a bigger map.
letterTopics.flight = letterTopics.drone;

export function LetterGuide({ voting = false, twoRails = false }) {
  const hidden = [voting ? "repair" : "vote", twoRails ? "fence" : "rail", "flight"];
  return (
    <div className="cs-reference radioGuide letterGuide">
      {Object.entries(letterTopics)
        .filter(([kind]) => !hidden.includes(kind))
        .map(([kind, topic], i) => (
          <section key={kind}>
            <h3>
              <span aria-hidden="true">{i + 1}</span>
              {topic.title}
            </h3>
            {topic.body}
          </section>
        ))}
    </div>
  );
}
export function LetterReference({ kind }) {
  return (
    <>
      {letterTopics[kind].body}
      {kind === "request" && <Alphabet />}
    </>
  );
}
