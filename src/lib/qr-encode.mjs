/**
 * Minimal QR Code encoder (Model 2, byte mode, error-correction level M,
 * versions 1-10) written for the free QR tool so the site needs no extra
 * dependency and codes are generated entirely in the visitor's browser.
 *
 * qrMatrix(text) returns { size, modules } where modules[y][x] is true for a
 * dark module, or null when the text exceeds version 10-M byte capacity
 * (213 bytes). Verified by decoding generated codes in tests.
 */

// [totalCodewords, ecPerBlock, [[blockCount, dataCodewordsPerBlock], ...],
//  alignmentCenters, remainderBits, byteCapacity]
const VERSIONS = [
  null,
  [26, 10, [[1, 16]], [], 0, 14],
  [44, 16, [[1, 28]], [6, 18], 7, 26],
  [70, 26, [[1, 44]], [6, 22], 7, 42],
  [100, 18, [[2, 32]], [6, 26], 7, 62],
  [134, 24, [[2, 43]], [6, 30], 7, 84],
  [172, 16, [[4, 27]], [6, 34], 7, 106],
  [196, 18, [[4, 31]], [6, 22, 38], 0, 122],
  [
    242,
    22,
    [
      [2, 38],
      [2, 39],
    ],
    [6, 24, 42],
    0,
    152,
  ],
  [
    292,
    22,
    [
      [3, 36],
      [2, 37],
    ],
    [6, 26, 46],
    0,
    180,
  ],
  [
    346,
    26,
    [
      [4, 43],
      [1, 44],
    ],
    [6, 28, 50],
    0,
    213,
  ],
];
const VERSION_INFO = { 7: 0x07c94, 8: 0x085bc, 9: 0x09a99, 10: 0x0a4d3 };

// GF(256) tables, primitive polynomial x^8+x^4+x^3+x^2+1 (0x11d).
const GF_EXP = new Array(512);
const GF_LOG = new Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
}
const gfMul = (a, b) =>
  a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];

function reedSolomonDivisor(degree) {
  const result = new Array(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = gfMul(result[j], root);
      if (j + 1 < result.length) result[j] ^= result[j + 1];
    }
    root = gfMul(root, 0x02);
  }
  return result;
}

function reedSolomonRemainder(data, divisor) {
  const result = new Array(divisor.length).fill(0);
  for (const byte of data) {
    const factor = byte ^ result.shift();
    result.push(0);
    divisor.forEach((coef, i) => {
      result[i] ^= gfMul(coef, factor);
    });
  }
  return result;
}

function encodeDataCodewords(bytes, version) {
  const [, , groups] = VERSIONS[version];
  const dataCapacity = groups.reduce(
    (sum, [count, each]) => sum + count * each,
    0
  );
  const bits = [];
  const push = (value, length) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  push(0b0100, 4); // byte mode
  push(bytes.length, version >= 10 ? 16 : 8);
  for (const byte of bytes) push(byte, 8);
  const capacityBits = dataCapacity * 8;
  push(0, Math.min(4, capacityBits - bits.length)); // terminator
  while (bits.length % 8 !== 0) bits.push(0);
  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    codewords.push(
      bits.slice(i, i + 8).reduce((acc, bit) => (acc << 1) | bit, 0)
    );
  }
  for (let pad = 0xec; codewords.length < dataCapacity; pad ^= 0xec ^ 0x11) {
    codewords.push(pad);
  }
  return codewords;
}

function interleaveWithEc(dataCodewords, version) {
  const [, ecPerBlock, groups] = VERSIONS[version];
  const divisor = reedSolomonDivisor(ecPerBlock);
  const blocks = [];
  let offset = 0;
  for (const [count, each] of groups) {
    for (let i = 0; i < count; i++) {
      const data = dataCodewords.slice(offset, offset + each);
      offset += each;
      blocks.push({ data, ec: reedSolomonRemainder(data, divisor) });
    }
  }
  const result = [];
  const maxData = Math.max(...blocks.map((b) => b.data.length));
  for (let i = 0; i < maxData; i++)
    for (const block of blocks)
      if (i < block.data.length) result.push(block.data[i]);
  for (let i = 0; i < ecPerBlock; i++)
    for (const block of blocks) result.push(block.ec[i]);
  return result;
}

function formatBits(mask) {
  // EC level M indicator is 00; 5 data bits + 10 BCH bits, XOR mask 0x5412.
  const data = mask; // (0b00 << 3) | mask
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  return ((data << 10) | (rem & 0x3ff)) ^ 0x5412;
}

const MASKS = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

function buildMatrix(version, codewords, mask) {
  const size = version * 4 + 17;
  const modules = Array.from({ length: size }, () =>
    new Array(size).fill(false)
  );
  const isFunction = Array.from({ length: size }, () =>
    new Array(size).fill(false)
  );
  const set = (x, y, dark) => {
    if (x >= 0 && x < size && y >= 0 && y < size) {
      modules[y][x] = dark;
      isFunction[y][x] = true;
    }
  };

  // Timing patterns.
  for (let i = 0; i < size; i++) {
    set(i, 6, i % 2 === 0);
    set(6, i, i % 2 === 0);
  }
  // Finder patterns with separators.
  const finder = (cx, cy) => {
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        set(cx + dx, cy + dy, dist !== 2 && dist !== 4);
      }
  };
  finder(3, 3);
  finder(size - 4, 3);
  finder(3, size - 4);
  // Alignment patterns.
  const centers = VERSIONS[version][3];
  for (const cy of centers)
    for (const cx of centers) {
      if (
        (cx === centers[0] && cy === centers[0]) ||
        (cx === centers[0] && cy === centers[centers.length - 1]) ||
        (cx === centers[centers.length - 1] && cy === centers[0])
      )
        continue;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++)
          set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
  // Reserve format information areas (filled after mask choice) and dark module.
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      set(8, i, false);
      set(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i++) {
    set(size - 1 - i, 8, false);
    set(8, size - 1 - i, false);
  }
  set(8, size - 8, true); // dark module
  // Version information (versions >= 7).
  if (version >= 7) {
    const bits = VERSION_INFO[version];
    for (let i = 0; i < 18; i++) {
      const dark = ((bits >>> i) & 1) === 1;
      set(size - 11 + (i % 3), Math.floor(i / 3), dark);
      set(Math.floor(i / 3), size - 11 + (i % 3), dark);
    }
  }

  // Data bits, zig-zag from bottom right.
  const bits = [];
  for (const byte of codewords)
    for (let i = 7; i >= 0; i--) bits.push((byte >>> i) & 1);
  for (let i = 0; i < VERSIONS[version][4]; i++) bits.push(0);
  let bitIndex = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vertical = 0; vertical < size; vertical++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vertical : vertical;
        if (!isFunction[y][x]) {
          let dark = bitIndex < bits.length && bits[bitIndex] === 1;
          bitIndex++;
          if (MASKS[mask](x, y)) dark = !dark;
          modules[y][x] = dark;
        }
      }
    }
  }

  // Format information.
  const format = formatBits(mask);
  const formatBit = (i) => ((format >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) set(8, i, formatBit(i));
  set(8, 7, formatBit(6));
  set(8, 8, formatBit(7));
  set(7, 8, formatBit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, formatBit(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, formatBit(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, formatBit(i));
  set(8, size - 8, true);
  return modules;
}

function penalty(modules) {
  const size = modules.length;
  let score = 0;
  // Rule 1: runs of 5+ same-colour modules in rows/columns.
  const runPenalty = (line) => {
    let total = 0;
    let run = 1;
    for (let i = 1; i <= line.length; i++) {
      if (i < line.length && line[i] === line[i - 1]) run++;
      else {
        if (run >= 5) total += 3 + (run - 5);
        run = 1;
      }
    }
    return total;
  };
  for (let y = 0; y < size; y++) {
    score += runPenalty(modules[y]);
    score += runPenalty(modules.map((row) => row[y]));
  }
  // Rule 2: 2x2 blocks.
  for (let y = 0; y < size - 1; y++)
    for (let x = 0; x < size - 1; x++)
      if (
        modules[y][x] === modules[y][x + 1] &&
        modules[y][x] === modules[y + 1][x] &&
        modules[y][x] === modules[y + 1][x + 1]
      )
        score += 3;
  // Rule 3: finder-like patterns.
  const pattern = [true, false, true, true, true, false, true];
  const matchesAt = (line, i) =>
    pattern.every((v, k) => line[i + k] === v) &&
    ((line.slice(Math.max(0, i - 4), i).every((v) => !v) && i >= 4) ||
      (line.slice(i + 7, i + 11).every((v) => !v) && i + 11 <= size));
  for (let y = 0; y < size; y++) {
    const column = modules.map((row) => row[y]);
    for (let i = 0; i + 7 <= size; i++) {
      if (matchesAt(modules[y], i)) score += 40;
      if (matchesAt(column, i)) score += 40;
    }
  }
  // Rule 4: proportion of dark modules.
  const dark = modules.flat().filter(Boolean).length;
  const percent = (dark * 100) / (size * size);
  score += Math.floor(Math.abs(percent - 50) / 5) * 10;
  return score;
}

export function qrMatrix(text) {
  const bytes = new TextEncoder().encode(text);
  if (bytes.length === 0) return null;
  let version = 0;
  for (let v = 1; v <= 10; v++) {
    if (bytes.length <= VERSIONS[v][5]) {
      version = v;
      break;
    }
  }
  if (!version) return null;
  const codewords = interleaveWithEc(
    encodeDataCodewords(bytes, version),
    version
  );
  let best = null;
  for (let mask = 0; mask < 8; mask++) {
    const modules = buildMatrix(version, codewords, mask);
    const score = penalty(modules);
    if (!best || score < best.score) best = { modules, score };
  }
  return { size: version * 4 + 17, version, modules: best.modules };
}
