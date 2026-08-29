import { supabaseClient } from "@/data/client/supabase-client";
import type {
  ObjectStorage,
  RemoveObjectInput,
  SignedUrlInput,
  StoredObject,
  UploadObjectInput,
} from "@/data/contracts/object-storage";

/**
 * Supabase Storage adapter for the `documents` bucket (ADR-008).
 *
 * IMPORTANT: All `.storage` accesses live inside function bodies. Never touch
 * `supabaseClient.storage` at module scope — the client is a lazy Proxy and
 * top-level access breaks partial vitest mocks (see adapter lazy-client rule).
 */
export function createSupabaseDocumentObjectStorage(bucket = "documents"): ObjectStorage {
  const bkt = () => supabaseClient.storage.from(bucket);

  return {
    async upload(input: UploadObjectInput): Promise<StoredObject> {
      const { error } = await bkt().upload(input.path, input.body as Blob, {
        upsert: input.upsert ?? false,
        contentType: input.contentType,
      });
      if (error) throw error;
      const size =
        input.body instanceof Blob
          ? input.body.size
          : input.body instanceof ArrayBuffer
            ? input.body.byteLength
            : (input.body as Uint8Array).byteLength;
      return {
        path: input.path,
        size_bytes: size,
        content_type: input.contentType ?? null,
      };
    },

    async createSignedDownloadUrl(input: SignedUrlInput): Promise<string> {
      const { data, error } = await bkt().createSignedUrl(input.path, input.expiresInSec);
      if (error) throw error;
      if (!data?.signedUrl) throw new Error("signed_url_missing");
      return data.signedUrl;
    },

    async remove(input: RemoveObjectInput): Promise<void> {
      if (!input.paths.length) return;
      const { error } = await bkt().remove([...input.paths]);
      if (error) throw error;
    },
  };
}
