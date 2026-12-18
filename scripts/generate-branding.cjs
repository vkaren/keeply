// Original geometric Keeply mark, using the application's existing palette.
// Generate opaque launcher artwork and a transparent foreground/splash image.
const fs = require("node:fs");
const zlib = require("node:zlib");

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const name = Buffer.from(type);
  const size = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([size, name, data, crc]);
}

function artwork(transparent) {
  const size = 1024;
  const pixels = Buffer.alloc((size * 4 + 1) * size);
  const cells = [
    [288, 288, [255, 229, 154]],
    [528, 288, [185, 228, 208]],
    [288, 528, [183, 203, 232]],
    [528, 528, [243, 106, 29]],
  ];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let color = transparent ? [0, 0, 0, 0] : [248, 243, 231, 255];
      for (const [left, top, fill] of cells) {
        const dx = Math.max(left + 34 - x, 0, x - (left + 174));
        const dy = Math.max(top + 34 - y, 0, y - (top + 174));
        if (
          x >= left &&
          x < left + 208 &&
          y >= top &&
          y < top + 208 &&
          dx * dx + dy * dy <= 34 * 34
        ) {
          color = [...fill, 255];
        }
      }
      const offset = y * (size * 4 + 1) + 1 + x * 4;
      pixels.set(color, offset);
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", zlib.deflateSync(pixels)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

fs.mkdirSync("assets", { recursive: true });
fs.writeFileSync("assets/icon.png", artwork(false));
fs.writeFileSync("assets/mark.png", artwork(true));
