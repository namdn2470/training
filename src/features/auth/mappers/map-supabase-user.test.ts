import { describe, it, expect } from "vitest";
import { mapSupabaseUser } from "./map-supabase-user";
import type { User } from "@supabase/supabase-js";

const base = {
  id: "u1",
  email: "a@b.co",
  app_metadata: {},
  aud: "authenticated",
  created_at: "",
} as unknown as User;

describe("mapSupabaseUser", () => {
  it("returns null for empty", () => {
    expect(mapSupabaseUser(null)).toBeNull();
    expect(mapSupabaseUser(undefined)).toBeNull();
  });

  it("picks display_name > full_name > name > email", () => {
    const u = mapSupabaseUser({ ...base, user_metadata: { display_name: "DN" } } as User);
    expect(u?.displayName).toBe("DN");

    const u2 = mapSupabaseUser({ ...base, user_metadata: { full_name: "Full" } } as User);
    expect(u2?.displayName).toBe("Full");

    const u3 = mapSupabaseUser({ ...base, user_metadata: {} } as User);
    expect(u3?.displayName).toBe("a@b.co");
  });

  it("extracts avatar_url or picture", () => {
    expect(
      mapSupabaseUser({ ...base, user_metadata: { avatar_url: "http://a" } } as User)?.avatarUrl,
    ).toBe("http://a");
    expect(
      mapSupabaseUser({ ...base, user_metadata: { picture: "http://p" } } as User)?.avatarUrl,
    ).toBe("http://p");
  });
});
