import React from "react";
import {
  ArrowLeft,
  ArrowRight,
  BatteryMedium,
  Radio,
  RotateCcw,
  Image as ImageIcon,
  KeyRound,
} from "lucide-react";

export const radioControls = {
  battery: {
    label: "Battery remaining (%)",
    placeholder: "Enter a percentage",
    inputMode: "numeric",
    format: "Use a whole number from 0 to 100.",
  },
  channel: {
    label: "Channel in hex",
    placeholder: "Two hex digits",
    format: "Use two digits from 0–9 and A–F.",
  },
  station: {
    label: "Station call sign",
    placeholder: "Four letters",
    format: "Enter the four letters in order.",
  },
  shift: {
    label: "Coded reply",
    placeholder: "Four letters",
  },
  uplink: {
    label: "Four hex bytes",
    placeholder: "00 00 00 00",
    format: "Use eight hex digits, with or without spaces between pairs.",
  },
};

function Byte({ bits, channel = false }) {
  const weights = channel ? [8, 4, 2, 1, 8, 4, 2, 1] : [128, 64, 32, 16, 8, 4, 2, 1];
  return (
    <div className="dataCard">
      <strong className="dataTitle">
        {channel ? <Radio aria-hidden="true" /> : <BatteryMedium aria-hidden="true" />}
        {channel ? "Channel byte" : "Battery byte"}
      </strong>
      <div className="readout" role="group" aria-label="Bits with their place values underneath">
        {Array.from(bits, (bit, i) => (
          <div className={bit === "1" ? "on" : ""} key={i}>
            <code>{bit}</code>
            <span>{weights[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DataPair({ title, children, icon }) {
  return (
    <div className="pairBox">
      <strong className="dataTitle">
        {icon}
        {title}
      </strong>
      <code>{children}</code>
    </div>
  );
}

// Students set each bit themselves. There is no client-side operation that
// generates the correct row or checks a live answer.
function SwitchRow({ title, digits, onChange, description }) {
  function put(i, digit) {
    onChange(digits.slice(0, i) + digit + digits.slice(i + 1));
  }
  function keyDown(e, i) {
    const row = e.currentTarget.parentElement;
    const to = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: 7 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      row.children[to]?.focus();
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      const board = row.closest(".signalWorkbench");
      if (!board) return;
      e.preventDefault();
      board.querySelectorAll(".switches")[e.key === "ArrowUp" ? 0 : 1].children[i].focus();
    } else if (!e.ctrlKey && !e.altKey && !e.metaKey && (e.key === "0" || e.key === "1")) {
      e.preventDefault();
      put(i, e.key);
      row.children[i + 1]?.focus();
    }
  }
  return (
    <div
      className="bitLine switches"
      role="group"
      aria-label={title + " bits, numbered from the left"}
    >
      {Array.from(digits, (digit, i) => (
        <button
          type="button"
          key={i}
          aria-label={title + " bit " + (i + 1) + ", value " + digit}
          aria-pressed={digit === "1"}
          aria-description={description?.(i)}
          onClick={() => put(i, digit === "0" ? "1" : "0")}
          onKeyDown={(e) => keyDown(e, i)}
        >
          {digit}
        </button>
      ))}
    </div>
  );
}

const emptySignal = "00000000/00000000";
export function SignalRepair({ bits, mask, direction, knowledge, value, onChange }) {
  const [rotated, corrected] = (value || emptySignal).split("/");
  const left = direction === "left";
  return (
    <>
      <p>
        Fix the balloon’s signal so its field report can get through. Set row 1 to the rotated
        signal and row 2 to the corrected signal.
      </p>
      {knowledge}
      <div className="switchBoard signalWorkbench">
        <div className="signalHeading">
          <strong>Incoming signal</strong>
          <span className="rotateRule">
            {left ? <ArrowLeft aria-hidden="true" /> : null}
            Rotate {direction} by 2{left ? null : <ArrowRight aria-hidden="true" />}
          </span>
        </div>
        <div className="bitLine inputBits" role="group" aria-label="Incoming signal">
          {Array.from(bits, (digit, i) => (
            <code key={i} className={(left ? i < 2 : i >= 6) ? "wrapBits" : ""}>
              {digit}
            </code>
          ))}
        </div>
        <div className="signalHeading">
          <strong>
            <b>1</b> Rotated signal
          </strong>
        </div>
        <SwitchRow
          title="Rotated"
          digits={rotated}
          onChange={(row) => onChange(row + "/" + corrected)}
          description={(i) =>
            "Incoming bit " + (i + 1) + " is " + bits[i] + ". Rotate " + direction + " by two."
          }
        />
        <div className="signalHeading maskHeading">
          <strong>XOR mask</strong>
          <span>0 keeps · 1 flips</span>
        </div>
        <div className="bitLine maskBits" role="group" aria-label="XOR mask">
          {Array.from(mask, (digit, i) => (
            <code key={i} className={digit === "1" ? "flip" : ""}>
              {digit}
            </code>
          ))}
        </div>
        <div className="signalHeading">
          <strong>
            <b>2</b> Corrected signal
          </strong>
        </div>
        <SwitchRow
          title="Corrected"
          digits={corrected}
          onChange={(row) => onChange(rotated + "/" + row)}
          description={(i) => "Rotated bit " + rotated[i] + ", mask " + mask[i]}
        />
        <div className="signalFooter">
          <small>Tap a switch to flip it.</small>
          <button
            type="button"
            className="link"
            disabled={!value || value === emptySignal}
            onClick={() => onChange("")}
          >
            <RotateCcw aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>
    </>
  );
}

function BitSwitches({ bits, mask, value, onChange }) {
  const output = value || bits;
  return (
    <div className="switchBoard">
      <div className="fixedRows">
        <div className="inputBits">
          <strong>Input</strong>
          <div className="bitLine">
            {Array.from(bits, (digit, i) => (
              <code key={i}>{digit}</code>
            ))}
          </div>
        </div>
        <div className="maskBits">
          <strong>Mask</strong>
          <div className="bitLine">
            {Array.from(mask, (digit, i) => (
              <code key={i} className={digit === "1" ? "flip" : ""}>
                {digit}
              </code>
            ))}
          </div>
        </div>
      </div>
      <div className="switchHeading">
        <strong>Output</strong>
        <button
          className="link"
          type="button"
          disabled={output === bits}
          onClick={() => onChange(bits)}
        >
          <RotateCcw aria-hidden="true" />
          Reset bits
        </button>
      </div>
      <SwitchRow
        title="Output"
        digits={output}
        onChange={onChange}
        description={(i) => "Input " + bits[i] + ", mask " + mask[i]}
      />
      <small>The output starts as a copy of the input. Select a bit to change it.</small>
    </div>
  );
}

export function RadioQuestion({ kind, data, knowledge, value, onChange }) {
  switch (kind) {
    case "battery":
      return (
        <>
          <p>
            The balloon sends its battery percentage as a binary number. What percentage is left?
          </p>
          {knowledge}
          <Byte bits={data.bits} />
        </>
      );
    case "channel":
      return (
        <>
          <p>
            The balloon sends a channel number in binary. Your radio takes two hex digits. Which
            digits should you enter?
          </p>
          {knowledge}
          <Byte bits={data.bits} channel />
        </>
      );
    case "station":
      return (
        <>
          <p>
            A ground station sends its four-letter name, called a call sign, as four hex bytes.
            Which station is calling?
          </p>
          {knowledge}
          <div className="dataCard">
            <strong className="dataTitle">
              <Radio aria-hidden="true" />
              Incoming bytes
            </strong>
            <div className="byteTiles">
              {data.bytes.map((byte, i) => (
                <code key={i}>{byte}</code>
              ))}
            </div>
          </div>
        </>
      );
    case "shift":
      return (
        <>
          <p>
            Reply to the station by sending back its call sign in code. Shift each letter forward by
            the number below. What four letters will you send?
          </p>
          {knowledge}
          <div className="signalPair">
            <DataPair title="Call sign" icon={<Radio aria-hidden="true" />}>
              {data.station}
            </DataPair>
            <DataPair title="Shift" icon={<KeyRound aria-hidden="true" />}>
              +{data.shift}
            </DataPair>
          </div>
        </>
      );
    case "mask":
      return (
        <>
          <p>
            Run the radio’s XOR test on the channel byte from puzzle 2. Set the output row to the
            result.
          </p>
          {knowledge}
          <BitSwitches bits={data.bits} mask={data.mask} value={value} onChange={onChange} />
        </>
      );
    case "uplink":
      return (
        <>
          <p>
            Request the storm photo. Use the binary key to encrypt the photo ID with a Caesar shift,
            then send the result as four ASCII hex bytes.
          </p>
          {knowledge}
          <div className="signalPair">
            <DataPair title="Photo ID" icon={<ImageIcon aria-hidden="true" />}>
              {data.image}
            </DataPair>
            <DataPair title="Binary key" icon={<KeyRound aria-hidden="true" />}>
              {data.key}
            </DataPair>
          </div>
        </>
      );
    default:
      return null;
  }
}
