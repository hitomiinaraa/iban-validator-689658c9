// Bulk IBAN checksum check, one pass over the raw bytes.
// Verdicts go out as raw bytes, so each record avoids building a string.
//
// Each input line is judged after spaces are dropped and letters are
// folded to upper case. Instead of building that cleaned string, the
// scan below classifies every byte through a small table and feeds
// the tail of the line (everything from the fifth kept character on)
// straight into a running remainder. The first four kept characters
// are held back and folded in at the end of the line, which is
// exactly the rotation the checksum asks for.

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

let name = '';
for (const entry of readdirSync(inDir)) {
  if (entry.endsWith('.in')) { name = entry; break; }
}

let buf = readFileSync(inDir + '/' + name);
// The tests end every line with a newline; tolerate a missing final
// one by appending it, so the scan needs no special case.
if (buf.length > 0 && buf[buf.length - 1] !== 10) {
  buf = Buffer.concat([buf, Buffer.from([10])]);
}

// Byte class table: 0 for anything that can never appear in a valid
// line, 1..10 for the digits 0..9, 11..36 for the letters A..Z with
// lower case folded onto the same codes. A character's checksum
// value is its code minus one. Bytes of a multi-byte UTF-8 letter
// all land on 0, so such a letter fails wherever it stands.
const code = new Uint8Array(256);
for (let d = 0; d < 10; d++) code[48 + d] = d + 1;
for (let k = 0; k < 26; k++) {
  code[65 + k] = k + 11;
  code[97 + k] = k + 11;
}
// How far the running number shifts for each code: one decimal
// digit for a digit, two for a letter (values 10..35).
const shift = new Uint8Array(37);
for (let c = 1; c <= 10; c++) shift[c] = 10;
for (let c = 11; c <= 36; c++) shift[c] = 100;

const head = new Uint8Array(4); // codes of the first four kept chars
let out = Buffer.allocUnsafe(buf.length + 64);
let op = 0;   // write cursor into out
let kept = 0; // non-space characters seen on this line
let bad = 0;  // a tail character outside A-Z0-9 turned up
let rem = 0;  // running checksum remainder over the tail

for (let i = 0; i < buf.length; i++) {
  const b = buf[i];
  if (b === 32) continue; // spaces simply vanish
  if (b !== 10) {
    const c = code[b];
    if (kept < 4) {
      head[kept] = c;
    } else if (c === 0) {
      bad = 1;
    } else if (kept < 34 && bad === 0) {
      // Lines past 34 kept characters and lines already spoiled
      // cannot come back, so their tail is not folded in at all.
      rem = rem * shift[c] + c - 1;
      if (rem > 99999999) rem %= 97;
    }
    kept++;
    continue;
  }

  // End of a line: settle its answer.
  if (op + 11 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2 + 64);
    out.copy(bigger);
    out = bigger;
  }
  if (kept < 2 || head[0] < 11 || head[1] < 11) {
    // Fewer than two leading letters: the country is reported XX.
    out[op++] = 88; out[op++] = 88; out[op++] = 32;
    out[op++] = 73; out[op++] = 78; out[op++] = 86; out[op++] = 65;
    out[op++] = 76; out[op++] = 73; out[op++] = 68; out[op++] = 10;
  } else {
    let ok = 0;
    if (bad === 0 && kept >= 15 && kept <= 34 &&
        head[2] >= 1 && head[2] <= 10 &&
        head[3] >= 1 && head[3] <= 10) {
      // Fold the held-back head in behind the tail: two letters
      // (two digits each), then the two check digits.
      rem %= 97;
      rem = rem * 100 + head[0] - 1;
      rem = rem * 100 + head[1] - 1;
      rem = rem * 10 + head[2] - 1;
      rem = rem * 10 + head[3] - 1;
      ok = rem % 97 === 1 ? 1 : 0;
    }
    out[op++] = head[0] + 54; // code back to its capital letter
    out[op++] = head[1] + 54;
    out[op++] = 32;
    if (ok === 1) {
      out[op++] = 86; out[op++] = 65; out[op++] = 76;
      out[op++] = 73; out[op++] = 68; out[op++] = 10;
    } else {
      out[op++] = 73; out[op++] = 78; out[op++] = 86; out[op++] = 65;
      out[op++] = 76; out[op++] = 73; out[op++] = 68; out[op++] = 10;
    }
  }
  kept = 0;
  bad = 0;
  rem = 0;
}

const outName = name.endsWith('.in') ? name.slice(0, -3) + '.out' : name + '.out';
writeFileSync(outDir + '/' + outName, out.subarray(0, op));
