/**
 * BrainDrop AI — Pure Node.js PNG Icon Generator (60-30-10 Editorial Brand Mark)
 * Generates 16x16, 48x48, and 128x128 Obsidian (#12110E) icons with a crisp Parchment (#FFFCF8)
 * editorial "B" monogram and the 3 signature swatch micro-bars (Parchment, Acid-Lime, Warm Taupe).
 */
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

function makeCrcTable() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c;
  }
  return table;
}

const crcTable = makeCrcTable();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);

  const body = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(body), 0);

  return Buffer.concat([lenBuf, body, crcBuf]);
}

// Evaluate whether normalized coordinate (nx, ny in [0..1]) falls inside the serif "B" glyph
function isInsideLetterB(nx, ny) {
  // Vertical stem
  if (nx >= 0.30 && nx <= 0.42 && ny >= 0.16 && ny <= 0.72) return true;
  // Top & bottom serif foot spurs
  if (nx >= 0.25 && nx <= 0.46 && ((ny >= 0.16 && ny <= 0.21) || (ny >= 0.67 && ny <= 0.72))) {
    return true;
  }

  // Upper bowl (centered around y=0.30, x=0.44)
  const ucx = 0.48;
  const ucy = 0.30;
  const urx = 0.21;
  const ury = 0.14;
  if (nx >= 0.40) {
    const outerU = ((nx - ucx) / urx) ** 2 + ((ny - ucy) / ury) ** 2;
    const innerU = ((nx - (ucx - 0.02)) / (urx - 0.085)) ** 2 + ((ny - ucy) / (ury - 0.065)) ** 2;
    if (outerU <= 1.0 && innerU >= 1.0) return true;
  }

  // Lower bowl (slightly wider, centered around y=0.565, x=0.50)
  const lcx = 0.50;
  const lcy = 0.565;
  const lrx = 0.235;
  const lry = 0.155;
  if (nx >= 0.40) {
    const outerL = ((nx - lcx) / lrx) ** 2 + ((ny - lcy) / lry) ** 2;
    const innerL = ((nx - (lcx - 0.02)) / (lrx - 0.09)) ** 2 + ((ny - lcy) / (lry - 0.07)) ** 2;
    if (outerL <= 1.0 && innerL >= 1.0) return true;
  }

  // Horizontal bridges connecting stem to bowls
  if (nx >= 0.38 && nx <= 0.53 && ny >= 0.16 && ny <= 0.235) return true;
  if (nx >= 0.38 && nx <= 0.54 && ny >= 0.40 && ny <= 0.465) return true;
  if (nx >= 0.38 && nx <= 0.55 && ny >= 0.645 && ny <= 0.72) return true;

  return false;
}

function generatePng(size) {
  const width = size;
  const height = size;
  const rowLength = 1 + width * 4;
  const rawData = Buffer.alloc(rowLength * height);

  const OBSIDIAN = [18, 17, 14]; // #12110E
  const PARCHMENT = [255, 252, 248]; // #FFFCF8
  const ACID_LIME = [231, 231, 43]; // #E7E72B
  const TAUPE = [155, 139, 115]; // #9B8B73
  const HAIRLINE = [48, 46, 40];

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowLength;
    rawData[rowOffset] = 0;

    for (let x = 0; x < width; x++) {
      const pixelOffset = rowOffset + 1 + x * 4;
      const nx = (x + 0.5) / width;
      const ny = (y + 0.5) / height;

      let rgb = OBSIDIAN;

      // Subtle 1px inner border on larger sizes
      if (size >= 48 && (x === 0 || y === 0 || x === width - 1 || y === height - 1)) {
        rgb = HAIRLINE;
      }

      // Signature 3-swatch micro-bars along the bottom band
      if (ny >= 0.80 && ny <= 0.885) {
        if (nx >= 0.25 && nx <= 0.39) rgb = PARCHMENT;
        else if (nx >= 0.43 && nx <= 0.57) rgb = ACID_LIME;
        else if (nx >= 0.61 && nx <= 0.75) rgb = TAUPE;
      }

      // Crisp 2x2 supersampled serif "B" emblem
      let hits = 0;
      const step = 0.25 / width;
      for (const ox of [-step, step]) {
        for (const oy of [-step, step]) {
          if (isInsideLetterB(nx + ox, ny + oy)) hits += 1;
        }
      }
      if (hits > 0) {
        const alpha = hits / 4;
        rgb = [
          Math.round(rgb[0] * (1 - alpha) + PARCHMENT[0] * alpha),
          Math.round(rgb[1] * (1 - alpha) + PARCHMENT[1] * alpha),
          Math.round(rgb[2] * (1 - alpha) + PARCHMENT[2] * alpha),
        ];
      }

      rawData[pixelOffset] = rgb[0];
      rawData[pixelOffset + 1] = rgb[1];
      rawData[pixelOffset + 2] = rgb[2];
      rawData[pixelOffset + 3] = 255;
    }
  }

  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    signature,
    createChunk("IHDR", ihdr),
    createChunk("IDAT", zlib.deflateSync(rawData)),
    createChunk("IEND", Buffer.alloc(0)),
  ]);
}

function main() {
  const iconsDir = path.resolve(__dirname, "../icons");
  if (!fs.existsSync(iconsDir)) {
    fs.mkdirSync(iconsDir, { recursive: true });
  }

  [16, 48, 128].forEach((size) => {
    const pngBuffer = generatePng(size);
    const dest = path.join(iconsDir, `icon${size}.png`);
    fs.writeFileSync(dest, pngBuffer);
    console.log(`[PNG Icon] Generated: icon${size}.png (${pngBuffer.length} bytes)`);
  });

  console.log("All BrainDrop 60-30-10 Obsidian B icons generated successfully!");
}

main();
