export type ThemePreference = "light" | "dark";

export interface ProfileDetails {
  displayName: string | null;
  phone: string | null;
  department: string | null;
  avatarUrl: string | null;
}

export interface ProfileDetailsUpdate {
  displayName?: string | null;
  phone?: string | null;
  department?: string | null;
  avatarUrl?: string | null;
}

export interface AvatarUploadInput {
  file: Blob;
  contentType: string;
  fileExtension: string;
}

export interface ProfileRepository {
  getThemePreference(userId: string): Promise<ThemePreference | null>;
  setThemePreference(userId: string, theme: ThemePreference): Promise<void>;
  getProfileDetails(userId: string): Promise<ProfileDetails | null>;
  upsertProfileDetails(userId: string, input: ProfileDetailsUpdate): Promise<void>;
  uploadAvatar(userId: string, input: AvatarUploadInput): Promise<string>;
  removeAvatar(userId: string): Promise<void>;
}
