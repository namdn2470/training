import { supabaseClient } from "@/data/client/supabase-client";
import type {
  AvatarUploadInput,
  ProfileDetails,
  ProfileDetailsUpdate,
  ProfileRepository,
  ThemePreference,
} from "@/data/contracts/profile-repository";

const AVATAR_BUCKET = "avatars";
// 10 years — private bucket, signed URL is refreshed on every upload.
const AVATAR_SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 365 * 10;

export function createSupabaseProfileRepository(): ProfileRepository {
  return {
    async getThemePreference(userId): Promise<ThemePreference | null> {
      const { data } = await supabaseClient
        .from("profiles")
        .select("theme")
        .eq("id", userId)
        .maybeSingle();
      const v = (data as { theme?: string } | null)?.theme;
      return v === "light" || v === "dark" ? v : null;
    },
    async setThemePreference(userId, theme): Promise<void> {
      const { error } = await supabaseClient.from("profiles").update({ theme }).eq("id", userId);
      if (error) throw error;
    },
    async getProfileDetails(userId): Promise<ProfileDetails | null> {
      const { data, error } = await supabaseClient
        .from("profiles")
        .select("display_name, phone, department, avatar_url")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const row = data as {
        display_name?: string | null;
        phone?: string | null;
        department?: string | null;
        avatar_url?: string | null;
      };
      return {
        displayName: row.display_name ?? null,
        phone: row.phone ?? null,
        department: row.department ?? null,
        avatarUrl: row.avatar_url ?? null,
      };
    },
    async upsertProfileDetails(userId, input: ProfileDetailsUpdate): Promise<void> {
      const patch: Record<string, string | null> = {};
      if (input.displayName !== undefined) patch.display_name = input.displayName;
      if (input.phone !== undefined) patch.phone = input.phone;
      if (input.department !== undefined) patch.department = input.department;
      if (input.avatarUrl !== undefined) patch.avatar_url = input.avatarUrl;
      const { error } = await supabaseClient
        .from("profiles")
        .upsert({ id: userId, ...patch }, { onConflict: "id" });
      if (error) throw error;
    },
    async uploadAvatar(userId, input: AvatarUploadInput): Promise<string> {
      const ext = (input.fileExtension || "png").replace(/[^a-z0-9]/gi, "").toLowerCase() || "png";
      const path = `${userId}/avatar-${Date.now()}.${ext}`;
      const { error: upErr } = await supabaseClient.storage
        .from(AVATAR_BUCKET)
        .upload(path, input.file, {
          contentType: input.contentType,
          upsert: true,
          cacheControl: "3600",
        });
      if (upErr) throw upErr;
      const { data: signed, error: signErr } = await supabaseClient.storage
        .from(AVATAR_BUCKET)
        .createSignedUrl(path, AVATAR_SIGNED_URL_TTL_SECONDS);
      if (signErr || !signed?.signedUrl) throw signErr ?? new Error("Failed to sign avatar URL");

      // Best-effort: clean up previous avatar objects for this user.
      const { data: existing } = await supabaseClient.storage.from(AVATAR_BUCKET).list(userId);
      const stale = (existing ?? []).map((f) => `${userId}/${f.name}`).filter((p) => p !== path);
      if (stale.length > 0) {
        await supabaseClient.storage.from(AVATAR_BUCKET).remove(stale);
      }

      return signed.signedUrl;
    },
    async removeAvatar(userId): Promise<void> {
      const { data: existing } = await supabaseClient.storage.from(AVATAR_BUCKET).list(userId);
      const paths = (existing ?? []).map((f) => `${userId}/${f.name}`);
      if (paths.length > 0) {
        await supabaseClient.storage.from(AVATAR_BUCKET).remove(paths);
      }
    },
  };
}
