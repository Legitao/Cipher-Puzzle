// Canonicalize only the formats allowed by the active puzzle. Null means
// malformed input (no attempt spent). A well-formed wrong answer is graded.
export function normalize(kind, input) {
  if (typeof input !== "string") return null;
  const value = input.trim().toUpperCase();
  switch (kind) {
    case "battery":
      return /^\d{1,3}(?:\s*%)?$/.test(value) && parseInt(value, 10) <= 100
        ? String(parseInt(value, 10))
        : null;
    case "channel":
      return /^(?:0X)?[0-9A-F]{2}$/.test(value) ? value.slice(-2) : null;
    case "repair":
      return /^[01]{8}[/][01]{8}$/.test(value) ? value : null;
    case "vote":
    case "rail":
      return /^[A-Z](?:\s*[A-Z]){4}$/.test(value) ? value.replace(/\s/g, "") : null;
    case "fence":
      return /^[A-Z](?:\s*[A-Z]){7}$/.test(value) ? value.replace(/\s/g, "") : null;
    case "flight":
      return /^[A-Z](?:\s*[A-Z]){5}$/.test(value) ? value.replace(/\s/g, "") : null;
    case "morse":
    case "drone":
    case "request":
    case "station":
    case "shift":
      return /^[A-Z](?:\s*[A-Z]){3}$/.test(value) ? value.replace(/\s/g, "") : null;
    case "mask":
      return /^[01]{4}\s*[01]{4}$/.test(value) ? value.replace(/\s/g, "") : null;
    case "uplink":
      return /^[A-F0-9]{2}(?:\s*[A-F0-9]{2}){3}$/.test(value) ? value.replace(/\s/g, "") : null;
    case "filename":
      return /^[A-Z0-9]{1,12}(?:\.RAW)?$/.test(value) ? value.replace(/\.RAW$/, "") : null;
    case "flags":
      return /^(?:IMG-)?[0-9]{3}$/.test(value) ? value.slice(-3) : null;
    case "memory":
      return /^(?:\d{1,9}|\d{1,3}(?:,\d{3}){1,2})$/.test(value)
        ? String(Number(value.replaceAll(",", "")))
        : null;
    case "pixels":
      return /^[01]{49}$/.test(value) ? value : null;
    case "link":
      return /^(RAW|RLE|ZIP|JPEG)-\d{1,4}$/.test(value) ? value.replace(/-0+(?=\d)/, "-") : null;
    case "signal":
      return /^\d{1,3}$/.test(value) && Number(value) <= 100 ? String(Number(value)) : null;
    case "python":
      return /^[0-7]{2}[A-D]$/.test(value) && value[0] !== value[1]
        ? [value[0], value[1]].sort().join("") + value[2]
        : null;
    case undefined:
      return /^\d{4}$/.test(value) ? value : null; // Existing cipher sessions.
    default:
      return null;
  }
}
