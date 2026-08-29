/**
 * ADR-008 — Object Storage Abstraction.
 *
 * The three canonical operations required by the ADR. Absolute signed URLs
 * are never persisted; callers request one on demand with a short TTL.
 */

export type UploadObjectInput = {
  path: string;
  body: Blob | File | ArrayBuffer | Uint8Array;
  contentType?: string;
  upsert?: boolean;
};

export type StoredObject = {
  path: string;
  size_bytes: number;
  content_type: string | null;
};

export type SignedUrlInput = {
  path: string;
  expiresInSec: number;
};

export type RemoveObjectInput = {
  paths: readonly string[];
};

export interface ObjectStorage {
  upload(input: UploadObjectInput): Promise<StoredObject>;
  createSignedDownloadUrl(input: SignedUrlInput): Promise<string>;
  remove(input: RemoveObjectInput): Promise<void>;
}
