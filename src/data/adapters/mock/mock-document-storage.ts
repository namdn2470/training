import type {
  ObjectStorage,
  RemoveObjectInput,
  SignedUrlInput,
  StoredObject,
  UploadObjectInput,
} from "@/data/contracts/object-storage";

/** In-memory ObjectStorage mock — sufficient for tests. */
export function createMockDocumentObjectStorage(): ObjectStorage {
  const store = new Map<string, { size: number; contentType: string | null }>();

  return {
    async upload(input: UploadObjectInput): Promise<StoredObject> {
      if (!input.upsert && store.has(input.path)) {
        throw Object.assign(new Error("duplicate"), { status: 409 });
      }
      const size =
        input.body instanceof Blob
          ? input.body.size
          : input.body instanceof ArrayBuffer
            ? input.body.byteLength
            : (input.body as Uint8Array).byteLength;
      store.set(input.path, { size, contentType: input.contentType ?? null });
      return { path: input.path, size_bytes: size, content_type: input.contentType ?? null };
    },
    async createSignedDownloadUrl(input: SignedUrlInput): Promise<string> {
      return `mock://signed/${input.path}?ttl=${input.expiresInSec}`;
    },
    async remove(input: RemoveObjectInput): Promise<void> {
      for (const p of input.paths) store.delete(p);
    },
  };
}
