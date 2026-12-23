import React from "react";

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const hexLetters = "ABCDEF";

function Example({ children }) {
  return (
    <p className="guideExample">
      <strong>Example</strong> {children}
    </p>
  );
}

function AsciiTable() {
  return (
    <div
      className="radioAscii"
      role="group"
      aria-label="Uppercase letters and their ASCII hex codes"
    >
      {Array.from(alphabet, (letter) => (
        <div key={letter}>
          <b>{letter}</b>
          <code>{letter.charCodeAt(0).toString(16).toUpperCase()}</code>
        </div>
      ))}
    </div>
  );
}

export function Alphabet() {
  return (
    <div
      className="letterStrip"
      aria-label="Alphabet in order, returning to A after Z"
      role="group"
    >
      {Array.from(alphabet, (letter) => (
        <b key={letter}>{letter}</b>
      ))}
    </div>
  );
}

// The examples are independent of the team's data. The handout prints the
// shared ASCII table once. The last question brings it back on screen.
export const radioTopics = {
  battery: {
    title: "Counting in binary",
    body: (
      <>
        <p>
          A <strong>bit</strong> is a 0 or a 1. Eight bits make a <strong>byte</strong>. Each
          position is worth twice the one to its right. Add the values under the <strong>1s</strong>{" "}
          and skip the <strong>0s</strong>.
        </p>
        <Example>
          In <code>0000 1101</code>, the 1s are worth 8, 4 and 1. Their sum is <strong>13</strong>.
        </Example>
      </>
    ),
  },
  channel: {
    title: "Four bits make one hex digit",
    body: (
      <>
        <p>
          Hexadecimal (hex) uses 16 digits. Keep 0–9 and use A–F for 10–15. Split a byte into two
          groups of four. Use <strong>8, 4, 2, 1</strong> for each group, then write the two digits
          in order.
        </p>
        <div className="hexKey" role="group" aria-label="Decimal to hexadecimal">
          {Array.from(hexLetters, (letter, i) => (
            <span key={letter}>
              {10 + i} <b>{letter}</b>
            </span>
          ))}
        </div>
        <Example>
          <code>1011 0010</code> gives 8 + 2 + 1 = 11 on the left and 2 on the right. Write{" "}
          <strong>B2</strong>.
        </Example>
      </>
    ),
  },
  station: {
    title: "Reading ASCII",
    body: (
      <>
        <p>
          <strong>ASCII</strong> assigns a number to each character. Here each pair of hex digits
          represents one letter. Find each pair in the table and read the letter above it.
        </p>
        <Example>
          <code>48</code> is H and <code>49</code> is I, so <code>48 49</code> spells{" "}
          <strong>HI</strong>.
        </Example>
        <AsciiTable />
      </>
    ),
  },
  shift: {
    title: "The Caesar cipher",
    body: (
      <>
        <p>
          To encrypt a word (put it in code), move every letter forward in the alphabet by the same
          number of steps. That number is the <strong>key</strong>. Don’t count the letter you start
          on. After Z, go back to A.
        </p>
        <Alphabet />
        <Example>
          With a key of +3, X moves to Y, then Z, then A. <code>BOX</code> becomes{" "}
          <strong>ERA</strong>.
        </Example>
      </>
    ),
  },
  mask: {
    title: "XOR and bit masks",
    body: (
      <>
        <p>
          <strong>XOR</strong> compares two bits. Equal bits give 0 and different bits give 1. The
          second row is a <strong>mask</strong> that tells you what to do to each input bit.
        </p>
        <div className="maskKey">
          <span>
            <b>0</b> Keep the bit
          </span>
          <span>
            <b>1</b> Flip 0 ↔ 1
          </span>
        </div>
        <Example>
          For input <code>1010</code> and mask <code>0110</code>, flip just the two middle bits. The
          result is <strong>1100</strong>.
        </Example>
      </>
    ),
  },
  uplink: {
    title: "From a binary key to a hex message",
    body: (
      <>
        <ol className="radioSteps">
          <li>
            Add the values of the 1s in the key. The positions are <strong>8, 4, 2, 1</strong>.
          </li>
          <li>Shift each letter forward that many steps. Go from Z back to A.</li>
          <li>
            Find each <strong>shifted</strong> letter in the ASCII table. Copy its two hex digits in
            order.
          </li>
        </ol>
        <Example>
          Key <code>0010</code> means +2. <code>GO</code> becomes <code>IQ</code>, so send{" "}
          <strong>49 51</strong>.
        </Example>
      </>
    ),
  },
};

export function RadioGuide() {
  return (
    <div className="cs-reference radioGuide">
      {Object.entries(radioTopics).map(([kind, topic], i) => (
        <section key={kind}>
          <h3>
            <span aria-hidden="true">{i + 1}</span>
            {topic.title}
          </h3>
          {topic.body}
          {kind === "battery" && (
            <div className="weightKey" aria-label="Eight binary place values" role="group">
              {[128, 64, 32, 16, 8, 4, 2, 1].map((n) => (
                <b key={n}>{n}</b>
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}

export function RadioReference({ kind }) {
  return (
    <>
      {radioTopics[kind].body}
      {kind === "uplink" && <AsciiTable />}
    </>
  );
}
