import "server-only";
import { createReadStream } from "node:fs";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { env } from "@/lib/env";

export interface StorageAdapter {
  put(key: string, data: Uint8Array, mimeType: string): Promise<void>;
  /** null when the object is missing */
  read(key: string): Promise<ReadableStream<Uint8Array> | null>;
  remove(key: string): Promise<void>;
}

const KEY = /^[a-z]+\/[a-f0-9-]{36}\.[a-z]{2,5}$/;
const assertKey = (key: string) => {
  if (!KEY.test(key)) throw new Error("Invalid storage key");
};

class LocalStorage implements StorageAdapter {
  private readonly root: string;
  constructor(dir: string) {
    this.root = path.resolve(/* turbopackIgnore: true */ process.cwd(), dir);
    if (this.root.startsWith(path.resolve(/* turbopackIgnore: true */ process.cwd(), "public")))
      throw new Error("STORAGE_DIR must not be inside public/");
  }
  private resolve(key: string) {
    assertKey(key);
    return path.join(this.root, key);
  }
  async put(key: string, data: Uint8Array) {
    const file = this.resolve(key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, data, { flag: "wx", mode: 0o600 });
  }
  async read(key: string) {
    const file = this.resolve(key);
    try {
      await stat(file);
    } catch {
      return null;
    }
    return Readable.toWeb(createReadStream(file)) as ReadableStream<Uint8Array>;
  }
  async remove(key: string) {
    await rm(this.resolve(key), { force: true });
  }
}

/** Private Supabase Storage bucket over REST. The service-role key never leaves the server. */
class SupabaseStorage implements StorageAdapter {
  constructor(
    private readonly url: string,
    private readonly key: string,
    private readonly bucket: string,
  ) {}
  private call(method: string, objectKey: string, body?: Uint8Array, mimeType?: string) {
    assertKey(objectKey);
    return fetch(`${this.url.replace(/\/+$/, "")}/storage/v1/object/${this.bucket}/${objectKey}`, {
      method,
      headers: {
        Authorization: `Bearer ${this.key}`,
        apikey: this.key,
        ...(mimeType ? { "Content-Type": mimeType } : {}),
      },
      body: body ? new Blob([body as BlobPart]) : undefined,
      cache: "no-store",
    });
  }
  async put(key: string, data: Uint8Array, mimeType: string) {
    const res = await this.call("POST", key, data, mimeType);
    if (!res.ok) throw new Error(`Supabase Storage upload failed (${res.status})`);
  }
  async read(key: string) {
    const res = await this.call("GET", key);
    return res.ok ? res.body : null;
  }
  async remove(key: string) {
    await this.call("DELETE", key);
  }
}

let instance: StorageAdapter | undefined;
export function storage(): StorageAdapter {
  if (!instance) {
    const e = env();
    instance =
      e.STORAGE_PROVIDER === "supabase"
        ? new SupabaseStorage(e.SUPABASE_URL!, e.SUPABASE_SERVICE_ROLE_KEY!, e.SUPABASE_STORAGE_BUCKET)
        : new LocalStorage(e.STORAGE_DIR);
  }
  return instance;
}
