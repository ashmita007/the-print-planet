import test from "node:test";
import assert from "node:assert";
import { jpegInfo, jpegToPdf } from "../src/lib/jpegPdf.ts";

// Smallest useful JPEG header: SOI, an APP0 segment to skip, then SOF0 for a 3 x 2 RGB frame.
const header = Uint8Array.from([
  0xff, 0xd8,
  0xff, 0xe0, 0x00, 0x04, 0x00, 0x00,
  0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x02, 0x00, 0x03, 0x03, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0xff, 0xd9,
]);

test("reads size and channels from the frame header", () => {
  assert.deepEqual(jpegInfo(header), { width: 3, height: 2, components: 3 });
});

test("rejects files that are not JPEG", () => {
  assert.throws(() => jpegInfo(Uint8Array.from([0x89, 0x50, 0x4e, 0x47])), /Not a JPEG/);
});

test("builds a PDF whose xref offsets point at each object", () => {
  const pdf = jpegToPdf(header);
  const text = Buffer.from(pdf).toString("latin1");
  assert.ok(text.startsWith("%PDF-1.4"));
  assert.ok(text.trimEnd().endsWith("%%EOF"));
  assert.match(text, /\/MediaBox \[0 0 595 397\]/);
  const startxref = Number(text.match(/startxref\n(\d+)/)[1]);
  assert.ok(text.slice(startxref).startsWith("xref"));
  const offsets = [...text.slice(startxref).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
  assert.equal(offsets.length, 5);
  offsets.forEach((o, i) => assert.ok(text.slice(o).startsWith(`${i + 1} 0 obj`)));
});
