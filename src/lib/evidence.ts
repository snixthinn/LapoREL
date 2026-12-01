import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { EVIDENCE_MAX_BYTES } from "@/lib/constants";
import { db } from "@/lib/db";
import { invalid } from "@/lib/errors";

const STORAGE_DIR = () => path.resolve(process.env.EVIDENCE_DIR || path.join(process.cwd(), "storage", "evidence"));

type Detected = { mime: "image/jpeg" | "image/png" | "application/pdf"; ext: "jpg" | "png" | "pdf" };

/** Detect type from file signature; the client-declared type is never trusted. */
export function detectFileType(bytes: Uint8Array): Detected | null {
  const startsWith = (sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (startsWith([0xff, 0xd8, 0xff])) return { mime: "image/jpeg", ext: "jpg" };
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mime: "image/png", ext: "png" };
  if (startsWith([0x25, 0x50, 0x44, 0x46, 0x2d])) return { mime: "application/pdf", ext: "pdf" };
  return null;
}

export type StoredEvidence = { key: string; name: string; mime: string; size: number };

export async function validateEvidence(file: File): Promise<{ bytes: Uint8Array; type: Detected }> {
  if (file.size === 0) throw invalid("Berkas bukti kosong.", { evidence: "Berkas kosong." });
  if (file.size > EVIDENCE_MAX_BYTES) {
    throw invalid("Berkas bukti terlalu besar.", { evidence: "Ukuran berkas maksimal 5 MB." });
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectFileType(bytes);
  if (!type) throw invalid("Format berkas tidak didukung.", { evidence: "Hanya JPG, PNG, atau PDF yang diterima." });
  return { bytes, type };
}

export async function saveEvidence(file: File, bytes: Uint8Array, type: Detected): Promise<StoredEvidence> {
  const key = `${randomUUID()}.${type.ext}`;
  await db.evidenceFile.create({
    data: { key, data: Buffer.from(bytes) },
  });
  const name = file.name.replace(/[^\w.\- ]/g, "_").slice(0, 120) || `bukti.${type.ext}`;
  return { key, name, mime: type.mime, size: bytes.byteLength };
}

export async function readEvidence(key: string): Promise<Buffer> {
  // Keys are generated server-side; reject anything that could traverse paths.
  if (!/^[0-9a-f-]{36}\.(jpg|png|pdf)$/.test(key)) throw invalid("Kunci berkas tidak valid.");
  const record = await db.evidenceFile.findUnique({
    where: { key },
    select: { data: true },
  });
  if (record) return Buffer.from(record.data);
  return readFile(path.join(STORAGE_DIR(), key));
}
