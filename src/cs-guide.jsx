import React from "react";
import { radioTopics, RadioGuide, RadioReference } from "./radio-guide";
import { letterTopics, LetterGuide, LetterReference } from "./letter-guide";
import { BookOpen } from "lucide-react";

const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const byteConversion = <strong>1 byte = 8 bits</strong>;
const exampleBits = [1, 1, 0, 0, 0, 1, 0, 1];
const exampleRuns = [
  [2, 1],
  [3, 0],
  [1, 1],
];

function Example({ children }) {
  return (
    <p className="guideExample">
      <strong>Example</strong> {children}
    </p>
  );
}

// Keep the handout and the on-screen lessons in sync. Examples use fixed data,
// so they never reveal a team's answer or depend on a paid hint.
const topics = {
  filename: {
    title: "Reading ASCII codes",
    body: (
      <>
        <p>
          A <strong>packet</strong> carries part of a message. Read the <strong>Payload</strong>{" "}
          column in <strong>Sequence</strong> order, starting at 01.
        </p>
        <p>
          <strong>ASCII</strong> gives each character a number. Here each number uses two
          hexadecimal digits (0–9 or A–F). Match each pair to the character beside it below.
        </p>
        <Example>
          <code>4F</code> gives <strong>O</strong> and <code>4B</code> gives <strong>K</strong>, so{" "}
          <code>4F 4B</code> spells <strong>OK</strong>.
        </Example>
        <div className="ascii" role="group" aria-label="ASCII lookup by hexadecimal code">
          {Array.from(chars, (c) => (
            <div key={c}>
              <code>{c.charCodeAt(0).toString(16).toUpperCase()}</code>
              <b>{c}</b>
            </div>
          ))}
        </div>
      </>
    ),
  },
  flags: {
    title: "Bit positions and flags",
    body: (
      <>
        <p>
          A <strong>bit</strong> is a 0 or 1. Here, eight bits form a <strong>register</strong>,
          numbered 7 to 0 from left to right. Each flag uses one bit to answer a question.{" "}
          <strong>1 means yes</strong> and <strong>0 means no</strong>.
        </p>
        <table className="chart bitExample" aria-label="Example register with bit 6 highlighted">
          <thead>
            <tr>
              <th scope="col">Bit</th>
              {exampleBits.map((_, i) => (
                <th key={i} scope="col">
                  {7 - i}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Value</th>
              {exampleBits.map((bit, i) => (
                <td key={i}>{bit}</td>
              ))}
            </tr>
          </tbody>
        </table>
        <Example>Look under bit 6. A 1 for “Corrupted” means the file is damaged.</Example>
      </>
    ),
  },
  memory: {
    title: "From pixels to bytes",
    body: (
      <>
        <p>
          A <strong>pixel</strong> is one tiny square of an image. Each shade needs a different
          pattern of bits (0s and 1s). All pixels here use the same number of bits. {byteConversion}
          .
        </p>
        <p className="formula">Bytes = width × height × bits per pixel ÷ 8</p>
        <Example>
          A 4 × 3 image at 2 bits per pixel uses 4 × 3 × 2 ÷ 8 = <strong>3 bytes</strong>.
        </Example>
      </>
    ),
  },
  pixels: {
    title: "Run-length encoding",
    body: (
      <>
        <p>
          A <strong>run</strong> is one or more squares of the same colour in a row. The first
          number in a pair tells you <strong>how many</strong> squares to draw. The second tells you{" "}
          <strong>which colour</strong>. Use 1 for black and 0 for white.
        </p>
        <div className="rleExample" role="group" aria-label="Example of a six-pixel row">
          {exampleRuns.map(([count, colour]) => (
            <div key={count}>
              <code>
                ({count},{colour})
              </code>
              <span aria-hidden="true">
                {Array.from({ length: count }, (_, i) => (
                  <i key={i} className={colour ? "filled" : ""} />
                ))}
              </span>
              <b>
                {count} {colour ? "black" : "white"}
              </b>
            </div>
          ))}
        </div>
      </>
    ),
  },
  link: {
    title: "Timing a transmission",
    body: (
      <>
        <p>
          <strong>Lossless</strong> means the image can be restored exactly. The speed in{" "}
          <strong>bits/s</strong> tells you how many bits the radio sends each second.{" "}
          {byteConversion}.
        </p>
        <p className="formula">
          Sending time = bytes × 8 ÷ bits per second
          <br />
          Total time = processing time + sending time
        </p>
        <Example>
          At 100 bits/s, a 50-byte file takes 50 × 8 ÷ 100 = 4 seconds to send. Add 2 seconds of
          processing for <strong>6 seconds</strong> in total.
        </Example>
      </>
    ),
  },
  signal: {
    title: "Following a Python loop",
    body: (
      <>
        <p>
          A <strong>variable</strong> stores a value. Track the number in <code>level</code> on
          paper as you read the code from top to bottom.
        </p>
        <dl className="pythonRef">
          <dt>
            <code>for value in signal:</code>
          </dt>
          <dd>
            Take each number in turn as <code>value</code>, from left to right.
          </dd>
          <dt>
            <code>if value &lt; level:</code>
          </dt>
          <dd>
            Run the next line only if <code>value</code> is less than <code>level</code>.
          </dd>
          <dt>
            <code>level = value</code>
          </dt>
          <dd>
            Copy the current number from <code>value</code> into <code>level</code>.
          </dd>
          <dt>
            <code>print(level)</code>
          </dt>
          <dd>This line is outside the loop. Show the final number once.</dd>
        </dl>
        <Example>
          If <code>level</code> is 7, a reading of 9 leaves it at 7. A reading of 3 changes it to{" "}
          <strong>3</strong>.
        </Example>
      </>
    ),
  },
  // Older saved missions use a different Python task.
  python: {
    title: "Python quick reference",
    body: (
      <>
        <dl className="pythonRef">
          <dt>
            <code>[False] * 3</code>
          </dt>
          <dd>A list of three Boolean values, all initially false.</dd>
          <dt>
            <code>items[0]</code>
          </dt>
          <dd>The first item. Indexing starts at zero.</dd>
          <dt>
            <code>while i &lt; n:</code>
          </dt>
          <dd>Repeat the indented code while the condition is true.</dd>
          <dt>
            <code>a and b</code>
          </dt>
          <dd>Both conditions must be true.</dd>
          <dt>
            <code>if not flag:</code>
          </dt>
          <dd>Run the indented code when the flag is false.</dd>
          <dt>
            <code>= / == / += 1</code>
          </dt>
          <dd>Assign a value, test equality or add one.</dd>
          <dt>
            <code>len(items)</code>
          </dt>
          <dd>The number of items in the list.</dd>
        </dl>
      </>
    ),
  },
};

function GuideTopic({ kind }) {
  const { title, body } = topics[kind];
  return (
    <>
      <h3>{title}</h3>
      {body}
    </>
  );
}

export function CSGuide({ previous = false, radio = false, voting = false, twoRails = false }) {
  if (radio) return <RadioGuide />;
  if (!previous) return <LetterGuide voting={voting} twoRails={twoRails} />;
  return (
    <div className="cs-reference">
      <GuideTopic kind="filename" />
      <GuideTopic kind="flags" />
      <div className="referencePair">
        <div>
          <GuideTopic kind="memory" />
        </div>
        <div>
          <GuideTopic kind="pixels" />
        </div>
      </div>
      <GuideTopic kind="link" />
      <GuideTopic kind="signal" />
    </div>
  );
}

export function KnowledgePanel({ kind, preview }) {
  const { title, body } = letterTopics[kind] || radioTopics[kind] || topics[kind];
  const Heading = preview ? "h3" : "h2";
  return (
    <section
      className="cs-reference knowledgePanel"
      id="knowledge"
      aria-labelledby="knowledgeTopic"
    >
      <div className="knowledgeHeading">
        <Heading id="knowledgeTopic">{title}</Heading>
        <span>
          <BookOpen aria-hidden="true" />
          How it works
        </span>
      </div>
      {letterTopics[kind] ? (
        <LetterReference kind={kind} />
      ) : radioTopics[kind] ? (
        <RadioReference kind={kind} />
      ) : (
        body
      )}
    </section>
  );
}
