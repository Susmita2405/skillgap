import test from "node:test";
import assert from "node:assert";
import Module from "node:module";
import { ensurePdfJsEnvironment, extractTextFromPdfBuffer } from "../services/pdfTextService.js";

function buildTestPdfBuffer(textLine) {
  const escaped = textLine.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const streamContent = `BT /F1 12 Tf 72 720 Td (${escaped}) Tj ET`;
  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent)} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n"
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += obj;
  }
  const xrefPos = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(pdf);
}

test("importing Express app does not trigger pdfjs DOMMatrix crash on cold start", async () => {
  const prevDOMMatrix = globalThis.DOMMatrix;
  delete globalThis.DOMMatrix;

  try {
    const appModule = await import("../app.js");
    assert.ok(appModule.default, "Express app should export cleanly without DOMMatrix global");
  } finally {
    if (prevDOMMatrix !== undefined) {
      globalThis.DOMMatrix = prevDOMMatrix;
    }
  }
});

test("ensurePdfJsEnvironment polyfills DOMMatrix, ImageData, and Path2D when @napi-rs/canvas is unavailable", () => {
  const origLoad = Module._load;
  const prevDOMMatrix = globalThis.DOMMatrix;
  const prevImageData = globalThis.ImageData;
  const prevPath2D = globalThis.Path2D;

  delete globalThis.DOMMatrix;
  delete globalThis.ImageData;
  delete globalThis.Path2D;

  Module._load = function mockLoad(request, parent, isMain) {
    if (request === "@napi-rs/canvas") {
      const err = new Error("Cannot find module '@napi-rs/canvas'");
      err.code = "MODULE_NOT_FOUND";
      throw err;
    }
    return origLoad.apply(this, arguments);
  };

  try {
    ensurePdfJsEnvironment();

    assert.strictEqual(typeof globalThis.DOMMatrix, "function");
    assert.strictEqual(typeof globalThis.ImageData, "function");
    assert.strictEqual(typeof globalThis.Path2D, "function");

    const m = new globalThis.DOMMatrix([1, 0, 0, 1, 10, 20]).scale(2).translate(5, -3);
    assert.strictEqual(m.a, 2);
    assert.strictEqual(m.d, 2);
    assert.strictEqual(m.e, 20);
    assert.strictEqual(m.f, 14);
    assert.deepStrictEqual(m.invertSelf().transformPoint({ x: 20, y: 14 }), { x: 0, y: 0, z: 0, w: 1 });
  } finally {
    Module._load = origLoad;
    if (prevDOMMatrix !== undefined) globalThis.DOMMatrix = prevDOMMatrix;
    else delete globalThis.DOMMatrix;
    if (prevImageData !== undefined) globalThis.ImageData = prevImageData;
    else delete globalThis.ImageData;
    if (prevPath2D !== undefined) globalThis.Path2D = prevPath2D;
    else delete globalThis.Path2D;
  }
});

test("extractTextFromPdfBuffer extracts resume text cleanly without @napi-rs/canvas", async () => {
  const origLoad = Module._load;
  const prevDOMMatrix = globalThis.DOMMatrix;
  const prevImageData = globalThis.ImageData;
  const prevPath2D = globalThis.Path2D;

  delete globalThis.DOMMatrix;
  delete globalThis.ImageData;
  delete globalThis.Path2D;

  Module._load = function mockLoad(request, parent, isMain) {
    if (request === "@napi-rs/canvas") {
      const err = new Error("Cannot find module '@napi-rs/canvas'");
      err.code = "MODULE_NOT_FOUND";
      throw err;
    }
    return origLoad.apply(this, arguments);
  };

  try {
    const sampleText =
      "Alex Rivera Backend Engineer Node.js Express MongoDB REST API Docker AWS CI/CD TypeScript Resume Portfolio";
    const pdfBuffer = buildTestPdfBuffer(sampleText);
    const extracted = await extractTextFromPdfBuffer(pdfBuffer);

    assert.ok(extracted.includes("Alex Rivera"), "Should extract candidate name");
    assert.ok(extracted.includes("MongoDB"), "Should extract resume skills");
    assert.ok(extracted.length >= 100, "Should extract sufficient resume text length");
  } finally {
    Module._load = origLoad;
    if (prevDOMMatrix !== undefined) globalThis.DOMMatrix = prevDOMMatrix;
    if (prevImageData !== undefined) globalThis.ImageData = prevImageData;
    if (prevPath2D !== undefined) globalThis.Path2D = prevPath2D;
  }
});
