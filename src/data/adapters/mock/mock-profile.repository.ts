import type {
  AvatarUploadInput,
  ProfileDetails,
  ProfileDetailsUpdate,
  ProfileRepository,
  ThemePreference,
} from "@/data/contracts/profile-repository";

export function createMockProfileRepository(
  seed: Record<string, ThemePreference> = {},
  detailsSeed: Record<string, ProfileDetails> = {},
): ProfileRepository {
  const store = new Map<string, ThemePreference>(Object.entries(seed));
  const details = new Map<string, ProfileDetails>(Object.entries(detailsSeed));
  return {
    async getThemePreference(userId) {
      return store.get(userId) ?? null;
    },
    async setThemePreference(userId, theme) {
      store.set(userId, theme);
    },
    async getProfileDetails(userId) {
      return details.get(userId) ?? null;
    },
    async upsertProfileDetails(userId, input: ProfileDetailsUpdate) {
      const prev =
        details.get(userId) ??
        ({ displayName: null, phone: null, department: null, avatarUrl: null } as ProfileDetails);
      details.set(userId, {
        displayName: input.displayName !== undefined ? input.displayName : prev.displayName,
        phone: input.phone !== undefined ? input.phone : prev.phone,
        department: input.department !== undefined ? input.department : prev.department,
        avatarUrl: input.avatarUrl !== undefined ? input.avatarUrl : prev.avatarUrl,
      });
    },
    async uploadAvatar(userId, _input: AvatarUploadInput) {
      const url = `mock://avatars/${userId}/${Date.now()}`;
      const prev =
        details.get(userId) ??
        ({ displayName: null, phone: null, department: null, avatarUrl: null } as ProfileDetails);
      details.set(userId, { ...prev, avatarUrl: url });
      return url;
    },
    async removeAvatar(userId) {
      const prev = details.get(userId);
      if (prev) details.set(userId, { ...prev, avatarUrl: null });
    },
  };
}
