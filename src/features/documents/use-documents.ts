import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getRepositories } from "@/data/repository-provider";
import type { DocumentRecord, DocumentVersionRecord } from "@/data/contracts/document-repository";
import { logDocumentAudit } from "./use-document-audit";

// Re-export as the legacy names to avoid churn in consumer components.
export type DocumentRow = DocumentRecord;
export type DocumentVersionRow = DocumentVersionRecord;

export type DocumentFilters = {
  search?: string;
  category?: string | null;
  issuedFrom?: string | null;
  issuedTo?: string | null;
};

const qk = {
  list: (tenantId: string | null, filters?: DocumentFilters) =>
    ["documents", "list", tenantId, filters ?? {}] as const,
  versions: (docId: string) => ["documents", "versions", docId] as const,
};

export function useDocumentsList(tenantId: string | null, filters: DocumentFilters = {}) {
  return useQuery({
    queryKey: qk.list(tenantId, filters),
    enabled: !!tenantId,
    queryFn: async () => {
      const repo = getRepositories().document;
      const rows = await repo.list(tenantId!, {
        search: filters.search ?? null,
        category: filters.category ?? null,
        issuedFrom: filters.issuedFrom ?? null,
        issuedTo: filters.issuedTo ?? null,
      });
      return rows as DocumentRow[];
    },
  });
}

export function useDocumentVersions(documentId: string | null) {
  return useQuery({
    queryKey: qk.versions(documentId ?? ""),
    enabled: !!documentId,
    queryFn: async () => {
      const repo = getRepositories().document;
      const rows = await repo.listVersions(documentId!);
      return rows as DocumentVersionRow[];
    },
  });
}

function fileExt(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx >= 0 ? name.slice(idx + 1).toUpperCase() : "FILE";
}

function safeName(name: string): string {
  return name.replace(/[^A-Za-z0-9._-]+/g, "_");
}

function buildPath(tenantId: string, docId: string, version: string, filename: string) {
  return `${tenantId}/${docId}/v${version}/${safeName(filename)}`;
}

export function useCreateDocument(tenantId: string | null, actorEmail: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      file: File;
      name?: string;
      category: string;
      issued_date?: string;
    }) => {
      if (!tenantId) throw new Error("no_tenant");
      const repo = getRepositories().document;
      const version = "1.0";
      const type = fileExt(input.file.name);
      const displayName = (input.name ?? input.file.name).trim();
      const doc = await repo.insert({
        tenant_id: tenantId,
        name: displayName,
        category: input.category,
        file_type: type,
        size_bytes: input.file.size,
        current_version: version,
        issued_date: input.issued_date || null,
      });

      const path = buildPath(tenantId, doc.id, version, input.file.name);
      const storage = getRepositories().documentStorage;
      try {
        await storage.upload({
          path,
          body: input.file,
          contentType: input.file.type || undefined,
          upsert: false,
        });
      } catch (upErr) {
        await repo.deleteById(doc.id);
        throw upErr;
      }

      await repo.update(doc.id, { storage_path: path });

      await repo.insertVersion({
        tenant_id: tenantId,
        document_id: doc.id,
        version,
        action: "created",
        note: null,
        storage_path: path,
        size_bytes: input.file.size,
        file_type: type,
        actor_email: actorEmail,
        snapshot: {
          name: displayName,
          category: input.category,
          version,
          size_bytes: input.file.size,
        },
      });
      await logDocumentAudit({
        tenantId,
        documentId: doc.id,
        action: "CREATE",
        targetName: displayName,
        actorEmail,
        details: {
          category: input.category,
          version,
          size_bytes: input.file.size,
          file_type: type,
        },
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["documents", "list", tenantId] }),
  });
}

export function useUpdateDocument(tenantId: string | null, actorEmail: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      id: string;
      name: string;
      category: string;
      issued_date?: string | null;
    }) => {
      const repo = getRepositories().document;
      const doc = await repo.update(input.id, {
        name: input.name,
        category: input.category,
        issued_date: input.issued_date || null,
      });

      await repo.insertVersion({
        tenant_id: doc.tenant_id,
        document_id: doc.id,
        version: doc.current_version,
        action: "updated",
        note: null,
        storage_path: doc.storage_path,
        size_bytes: doc.size_bytes,
        file_type: doc.file_type,
        actor_email: actorEmail,
        snapshot: {
          name: doc.name,
          category: doc.category,
          version: doc.current_version,
          size_bytes: doc.size_bytes,
        },
      });
      await logDocumentAudit({
        tenantId: doc.tenant_id,
        documentId: doc.id,
        action: "UPDATE",
        targetName: doc.name,
        actorEmail,
        details: {
          category: doc.category,
          issued_date: doc.issued_date,
          version: doc.current_version,
        },
      });
    },
    onSuccess: (_v, vars) => {
      qc.invalidateQueries({ queryKey: ["documents", "list", tenantId] });
      qc.invalidateQueries({ queryKey: qk.versions(vars.id) });
    },
  });
}

function bumpVersion(v: string): string {
  const parts = v.split(".").map((x) => parseInt(x, 10) || 0);
  if (parts.length < 2) return "1.1";
  parts[parts.length - 1] += 1;
  return parts.join(".");
}

export function useCreateVersion(tenantId: string | null, actorEmail: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      doc: DocumentRow;
      file?: File | null;
      version?: string;
      note?: string;
    }) => {
      if (!tenantId) throw new Error("no_tenant");
      const repo = getRepositories().document;
      const newVersion =
        (input.version && input.version.trim()) || bumpVersion(input.doc.current_version);
      let storage_path = input.doc.storage_path;
      let size_bytes = input.doc.size_bytes;
      let file_type = input.doc.file_type;

      if (input.file) {
        storage_path = buildPath(tenantId, input.doc.id, newVersion, input.file.name);
        file_type = fileExt(input.file.name);
        size_bytes = input.file.size;
        await getRepositories().documentStorage.upload({
          path: storage_path,
          body: input.file,
          contentType: input.file.type || undefined,
          upsert: false,
        });
      }

      await repo.update(input.doc.id, {
        current_version: newVersion,
        storage_path,
        size_bytes,
        file_type,
      });

      await repo.insertVersion({
        tenant_id: tenantId,
        document_id: input.doc.id,
        version: newVersion,
        action: "versioned",
        note: input.note ?? null,
        storage_path,
        size_bytes,
        file_type,
        actor_email: actorEmail,
        snapshot: {
          name: input.doc.name,
          category: input.doc.category,
          version: newVersion,
          size_bytes,
        },
      });
      await logDocumentAudit({
        tenantId,
        documentId: input.doc.id,
        action: "VERSION_CREATE",
        targetName: input.doc.name,
        actorEmail,
        details: {
          from_version: input.doc.current_version,
          to_version: newVersion,
          note: input.note ?? null,
          size_bytes,
          file_type,
          replaced_file: !!input.file,
        },
      });
      return newVersion;
    },
    onSuccess: (_v, vars) => {
      qc.invalidateQueries({ queryKey: ["documents", "list", tenantId] });
      qc.invalidateQueries({ queryKey: qk.versions(vars.doc.id) });
    },
  });
}

export function useRestoreVersion(tenantId: string | null, actorEmail: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { doc: DocumentRow; version: DocumentVersionRow }) => {
      const repo = getRepositories().document;
      const v = input.version;
      await repo.update(input.doc.id, {
        current_version: v.version,
        storage_path: v.storage_path,
        size_bytes: v.size_bytes,
        file_type: v.file_type,
      });

      await repo.insertVersion({
        tenant_id: input.doc.tenant_id,
        document_id: input.doc.id,
        version: v.version,
        action: "restored",
        note: `→ v${v.version}`,
        storage_path: v.storage_path,
        size_bytes: v.size_bytes,
        file_type: v.file_type,
        actor_email: actorEmail,
        snapshot: {
          name: input.doc.name,
          category: input.doc.category,
          version: v.version,
          size_bytes: v.size_bytes,
        },
      });
      await logDocumentAudit({
        tenantId: input.doc.tenant_id,
        documentId: input.doc.id,
        action: "VERSION_RESTORE",
        targetName: input.doc.name,
        actorEmail,
        details: {
          restored_from_version: v.version,
          previous_current_version: input.doc.current_version,
          version_row_id: v.id,
        },
      });
    },
    onSuccess: (_v, vars) => {
      qc.invalidateQueries({ queryKey: ["documents", "list", tenantId] });
      qc.invalidateQueries({ queryKey: qk.versions(vars.doc.id) });
    },
  });
}

export function useDeleteDocument(tenantId: string | null) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (doc: DocumentRow) => {
      const repo = getRepositories().document;
      const storage = getRepositories().documentStorage;
      // Collect every uploaded storage_path from the versions ledger + current
      // pointer. Metadata is the source of truth for files this app wrote
      // (created/updated/versioned/restored all persist storage_path on
      // document_versions), so we no longer need to walk the bucket.
      const versions = await repo.listVersions(doc.id);
      const paths = Array.from(
        new Set(
          [doc.storage_path, ...versions.map((v) => v.storage_path)].filter(
            (p): p is string => !!p,
          ),
        ),
      );
      if (paths.length) await storage.remove({ paths });
      await repo.deleteById(doc.id);

      await logDocumentAudit({
        tenantId: doc.tenant_id,
        documentId: doc.id,
        action: "DELETE",
        targetName: doc.name,
        details: {
          category: doc.category,
          version: doc.current_version,
          size_bytes: doc.size_bytes,
          file_type: doc.file_type,
        },
      });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["documents", "list", tenantId] }),
  });
}

export async function getSignedUrl(path: string, expiresInSec = 600): Promise<string | null> {
  try {
    return await getRepositories().documentStorage.createSignedDownloadUrl({
      path,
      expiresInSec,
    });
  } catch {
    // Pre-existing behavior: return null on failure so callers can gracefully
    // fall back (e.g. hide download link) instead of surfacing a hard error
    // in the middle of an unrelated list render.
    return null;
  }
}

export function formatBytes(n: number): string {
  if (!n) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let v = n;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}
