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

function RailDemo() {
  return (
    <div
      className="railDemo"
      role="img"
      aria-label="RADIO alternates between two rows. R, D, O are on top. A, I are on the bottom."
    >
      <span>Top</span>
      <span>Bottom</span>
      <div>
        <svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
          <polyline
            points="10,14 30,46 50,14 70,46 90,14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="4 3"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {Array.from("RADIO", (letter, i) => (
          <b key={letter} className={"railCol" + i}>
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
          In Morse code, a short signal is a <strong>dot</strong> and a long signal is a{" "}
          <strong>dash</strong>. Each box holds one letter. Match the whole pattern in each box to
          the chart.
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
          A <strong>bit</strong> is a 0 or a 1. To rotate two places <strong>left</strong>, move the
          first pair of bits to the end. To rotate <strong>right</strong>, move the last pair to the
          front. Keep the pair in order.
        </p>
        <p>
          An <strong>XOR mask</strong> tells you what to do in each column of the rotated row. A{" "}
          <strong>0</strong> means copy the bit. A <strong>1</strong> means flip it (0 ↔ 1).
        </p>
        <Example>
          Rotate <code>1001</code> left by two to get <code>0110</code>. Mask <code>0101</code>{" "}
          flips the second and fourth bits, giving <strong>0011</strong>.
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
          A rail is a row. Put the first letter on top, the next on the bottom, then keep
          alternating. Read the <strong>top row</strong> from left to right, then the{" "}
          <strong>bottom row</strong>.
        </p>
        <RailDemo />
        <Example>
          <code>RADIO</code> gives <code>RDO</code> on top and <code>AI</code> below. Join them to
          get <strong>RDOAI</strong>.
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
          Start facing the way the arrow points. <strong>Ahead</strong> means move one square. For{" "}
          <strong>Left</strong> or <strong>Right</strong>, turn a quarter turn from the drone’s
          point of view, then move one square. Keep facing the way you moved.
        </p>
        <Example>
          If the drone faces <strong>down ↓</strong>, its left is the{" "}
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
          <li>Shift each letter forward by the key. Continue at A after Z.</li>
          <li>
            Use the <strong>shifted</strong> letters for the two rails. Take the first and third,
            then the second and fourth.
          </li>
        </ol>
        <Example>
          With a key of +2, <code>LAMP</code> shifts to <code>NCOR</code>. Join <code>NO</code> and{" "}
          <code>CR</code> to send <strong>NOCR</strong>.
        </Example>
      </>
    ),
  },
};

export function LetterGuide({ voting = false }) {
  return (
    <div className="cs-reference radioGuide letterGuide">
      {Object.entries(letterTopics)
        .filter(([kind]) => kind !== (voting ? "repair" : "vote"))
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
