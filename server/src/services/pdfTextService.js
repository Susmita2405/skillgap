import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

let pdfParsePromise = null;

/**
 * Lightweight 2D/4x4 DOMMatrix polyfill for Node.js serverless environments
 * where native canvas bindings (such as @napi-rs/canvas) are unavailable.
 */
class NodeDOMMatrix {
  constructor(init) {
    this.a = 1;
    this.b = 0;
    this.c = 0;
    this.d = 1;
    this.e = 0;
    this.f = 0;

    this.m11 = 1;
    this.m12 = 0;
    this.m13 = 0;
    this.m14 = 0;
    this.m21 = 0;
    this.m22 = 1;
    this.m23 = 0;
    this.m24 = 0;
    this.m31 = 0;
    this.m32 = 0;
    this.m33 = 1;
    this.m34 = 0;
    this.m41 = 0;
    this.m42 = 0;
    this.m43 = 0;
    this.m44 = 1;
    this.is2D = true;

    if (Array.isArray(init) || ArrayBuffer.isView(init)) {
      const vals = Array.from(init);
      if (vals.length === 6) {
        this.#set2D(vals[0], vals[1], vals[2], vals[3], vals[4], vals[5]);
      } else if (vals.length === 16) {
        this.#set3D(vals);
      }
    } else if (init && typeof init === "object") {
      if ("m11" in init) {
        this.#set3D([
          init.m11 ?? 1, init.m12 ?? 0, init.m13 ?? 0, init.m14 ?? 0,
          init.m21 ?? 0, init.m22 ?? 1, init.m23 ?? 0, init.m24 ?? 0,
          init.m31 ?? 0, init.m32 ?? 0, init.m33 ?? 1, init.m34 ?? 0,
          init.m41 ?? 0, init.m42 ?? 0, init.m43 ?? 0, init.m44 ?? 1
        ]);
      } else {
        this.#set2D(
          init.a ?? 1,
          init.b ?? 0,
          init.c ?? 0,
          init.d ?? 1,
          init.e ?? 0,
          init.f ?? 0
        );
      }
    }
  }

  static fromMatrix(other) {
    return new NodeDOMMatrix(other);
  }

  #set2D(a, b, c, d, e, f) {
    this.a = this.m11 = a;
    this.b = this.m12 = b;
    this.c = this.m21 = c;
    this.d = this.m22 = d;
    this.e = this.m41 = e;
    this.f = this.m42 = f;
    this.m13 = this.m14 = this.m23 = this.m24 = 0;
    this.m31 = this.m32 = this.m34 = this.m43 = 0;
    this.m33 = this.m44 = 1;
    this.is2D = true;
  }

  #set3D(v) {
    [
      this.m11, this.m12, this.m13, this.m14,
      this.m21, this.m22, this.m23, this.m24,
      this.m31, this.m32, this.m33, this.m34,
      this.m41, this.m42, this.m43, this.m44
    ] = v;
    this.a = this.m11;
    this.b = this.m12;
    this.c = this.m21;
    this.d = this.m22;
    this.e = this.m41;
    this.f = this.m42;
    this.is2D =
      this.m13 === 0 &&
      this.m14 === 0 &&
      this.m23 === 0 &&
      this.m24 === 0 &&
      this.m31 === 0 &&
      this.m32 === 0 &&
      this.m33 === 1 &&
      this.m34 === 0 &&
      this.m43 === 0 &&
      this.m44 === 1;
  }

  multiplySelf(other) {
    const o = other instanceof NodeDOMMatrix ? other : new NodeDOMMatrix(other);
    const a = this.a * o.a + this.c * o.b;
    const b = this.b * o.a + this.d * o.b;
    const c = this.a * o.c + this.c * o.d;
    const d = this.b * o.c + this.d * o.d;
    const e = this.a * o.e + this.c * o.f + this.e;
    const f = this.b * o.e + this.d * o.f + this.f;
    this.#set2D(a, b, c, d, e, f);
    return this;
  }

  preMultiplySelf(other) {
    const o = other instanceof NodeDOMMatrix ? other : new NodeDOMMatrix(other);
    const result = new NodeDOMMatrix(o).multiplySelf(this);
    this.#set2D(result.a, result.b, result.c, result.d, result.e, result.f);
    return this;
  }

  multiply(other) {
    return new NodeDOMMatrix(this).multiplySelf(other);
  }

  translate(tx = 0, ty = 0) {
    return this.multiply(new NodeDOMMatrix([1, 0, 0, 1, tx, ty]));
  }

  scale(scaleX = 1, scaleY = scaleX) {
    return this.multiply(new NodeDOMMatrix([scaleX, 0, 0, scaleY, 0, 0]));
  }

  invertSelf() {
    const det = this.a * this.d - this.b * this.c;
    if (!det) {
      this.#set2D(NaN, NaN, NaN, NaN, NaN, NaN);
      return this;
    }
    const inv = 1 / det;
    const a = this.d * inv;
    const b = -this.b * inv;
    const c = -this.c * inv;
    const d = this.a * inv;
    const e = (this.c * this.f - this.d * this.e) * inv;
    const f = (this.b * this.e - this.a * this.f) * inv;
    this.#set2D(a, b, c, d, e, f);
    return this;
  }

  inverse() {
    return new NodeDOMMatrix(this).invertSelf();
  }

  transformPoint(point = { x: 0, y: 0 }) {
    const x = point.x ?? 0;
    const y = point.y ?? 0;
    return {
      x: this.a * x + this.c * y + this.e,
      y: this.b * x + this.d * y + this.f,
      z: point.z ?? 0,
      w: point.w ?? 1
    };
  }
}

class NodeImageData {
  constructor(widthOrData, heightOrWidth, maybeHeight) {
    if (widthOrData instanceof Uint8ClampedArray) {
      this.data = widthOrData;
      this.width = heightOrWidth;
      this.height = maybeHeight ?? Math.floor(widthOrData.length / (4 * heightOrWidth));
    } else {
      this.width = widthOrData;
      this.height = heightOrWidth;
      this.data = new Uint8ClampedArray(this.width * this.height * 4);
    }
  }
}

class NodePath2D {
  addPath() {}
  closePath() {}
  moveTo() {}
  lineTo() {}
  bezierCurveTo() {}
  quadraticCurveTo() {}
  arc() {}
  arcTo() {}
  ellipse() {}
  rect() {}
}

/**
 * Install minimal browser-geometry & Node runtime globals expected by pdfjs-dist
 * before importing pdfjs-dist / pdf-parse in serverless Node environments.
 */
export function ensurePdfJsEnvironment() {
  if (typeof process.getBuiltinModule !== "function") {
    process.getBuiltinModule = (id) =>
      require(`node:${String(id).replace(/^node:/, "")}`);
  }

  if (typeof URL.parse !== "function") {
    URL.parse = (url, base) => {
      try {
        return base !== undefined ? new URL(url, base) : new URL(url);
      } catch {
        return null;
      }
    };
  }

  let canvasModule = null;
  if (
    typeof globalThis.DOMMatrix === "undefined" ||
    typeof globalThis.ImageData === "undefined" ||
    typeof globalThis.Path2D === "undefined"
  ) {
    try {
      canvasModule = require("@napi-rs/canvas");
    } catch {
      canvasModule = null;
    }
  }

  if (typeof globalThis.DOMMatrix === "undefined") {
    globalThis.DOMMatrix = canvasModule?.DOMMatrix || NodeDOMMatrix;
  }

  if (typeof globalThis.ImageData === "undefined") {
    globalThis.ImageData = canvasModule?.ImageData || NodeImageData;
  }

  if (typeof globalThis.Path2D === "undefined") {
    globalThis.Path2D = canvasModule?.Path2D || NodePath2D;
  }
}

async function getPdfParseClass() {
  if (!pdfParsePromise) {
    pdfParsePromise = (async () => {
      ensurePdfJsEnvironment();

      // Preload pdf.worker.mjs so pdfjs-dist uses its in-memory handler on serverless bundles
      // without needing native canvas workers or dynamic relative path resolution.
      try {
        const workerModule = await import("pdfjs-dist/legacy/build/pdf.worker.mjs");
        if (workerModule?.WorkerMessageHandler && !globalThis.pdfjsWorker) {
          globalThis.pdfjsWorker = workerModule;
        }
      } catch {
        // Let pdfjs-dist fall back to its own workerSrc resolution if needed.
      }

      const { PDFParse } = await import("pdf-parse");
      return PDFParse;
    })().catch((err) => {
      pdfParsePromise = null;
      throw err;
    });
  }

  return pdfParsePromise;
}

/**
 * Extracts trimmed plain text from an uploaded PDF Buffer using lazy-loaded pdf-parse.
 * @param {Buffer|Uint8Array} buffer
 * @returns {Promise<string>}
 */
export async function extractTextFromPdfBuffer(buffer) {
  const PDFParse = await getPdfParseClass();
  const parser = new PDFParse({
    data: buffer
  });

  try {
    const pdfData = await parser.getText();
    return String(pdfData?.text || "").trim();
  } finally {
    await parser.destroy().catch(() => {});
  }
}
