/** Decides a file's type from its bytes, never from its name or the browser's claim. */

/** Vercel refuses request bodies over 4.5 MB, so the limit stays under it everywhere. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const MAX_UPLOAD_LABEL = "4 MB";

export type DetectedType = { ext: "pdf" | "docx" | "png" | "jpg" | "webp" | "gif"; mime: string };

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const startsWith = (b: Uint8Array, sig: number[], at = 0) => sig.every((v, i) => b[at + i] === v);

function includesAscii(b: Uint8Array, needle: string): boolean {
  return Buffer.from(b.buffer, b.byteOffset, b.byteLength).includes(needle, 0, "latin1");
}

export function detectFileType(b: Uint8Array): DetectedType | null {
  if (b.length < 12) return null;
  if (startsWith(b, [0x25, 0x50, 0x44, 0x46, 0x2d])) return { ext: "pdf", mime: "application/pdf" };
  if (startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { ext: "png", mime: "image/png" };
  if (startsWith(b, [0xff, 0xd8, 0xff])) return { ext: "jpg", mime: "image/jpeg" };
  if (startsWith(b, [0x47, 0x49, 0x46, 0x38])) return { ext: "gif", mime: "image/gif" };
  if (startsWith(b, [0x52, 0x49, 0x46, 0x46]) && startsWith(b, [0x57, 0x45, 0x42, 0x50], 8))
    return { ext: "webp", mime: "image/webp" };
  // DOCX is a ZIP container that holds word/document.xml; macro-enabled files are refused.
  if (
    startsWith(b, [0x50, 0x4b, 0x03, 0x04]) &&
    includesAscii(b, "word/document.xml") &&
    includesAscii(b, "[Content_Types].xml") &&
    !includesAscii(b, "vbaProject.bin")
  )
    return { ext: "docx", mime: DOCX };
  return null;
}

const ALIASES: Record<string, DetectedType["ext"][]> = {
  pdf: ["pdf"],
  docx: ["docx"],
  png: ["png"],
  jpg: ["jpg"],
  jpeg: ["jpg"],
  webp: ["webp"],
  gif: ["gif"],
};

/** The extension must agree with the bytes; the declared MIME must too, when the browser sent one. */
export function validateUpload(filename: string, declaredMime: string, bytes: Uint8Array): DetectedType | null {
  if (bytes.length === 0 || bytes.length > MAX_UPLOAD_BYTES) return null;
  const detected = detectFileType(bytes);
  if (!detected) return null;
  const ext = filename.toLowerCase().split(".").pop() ?? "";
  if (!ALIASES[ext]?.includes(detected.ext)) return null;
  const generic = declaredMime === "" || declaredMime === "application/octet-stream";
  if (!generic && declaredMime.split(";")[0]!.trim() !== detected.mime) return null;
  return detected;
}

export const safeFilename = (name: string) =>
  name
    .replace(/[\u0000-\u001f\u007f"\\/<>:|?*]+/g, "_")
    .replace(/^\.+/, "")
    .slice(-120) || "file";
