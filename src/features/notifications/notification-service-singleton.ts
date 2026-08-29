import { NotificationService } from "@/application/services/notification.service";
import { NotificationPreferenceService } from "@/application/services/notification-preference.service";
import { getRepositories } from "@/data/repository-provider";

let cachedNotification: NotificationService | null = null;
let cachedPreference: NotificationPreferenceService | null = null;

export function getNotificationService(): NotificationService {
  if (!cachedNotification) {
    const r = getRepositories();
    cachedNotification = new NotificationService(r.notification, r.notificationInboxWriter);
  }
  return cachedNotification;
}

export function getNotificationPreferenceService(): NotificationPreferenceService {
  if (!cachedPreference) {
    const r = getRepositories();
    cachedPreference = new NotificationPreferenceService(r.notification, r.notificationInboxWriter);
  }
  return cachedPreference;
}

export function __resetNotificationServiceForTests(): void {
  cachedNotification = null;
  cachedPreference = null;
}
