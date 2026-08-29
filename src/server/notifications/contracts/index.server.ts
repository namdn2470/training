// Server-only barrel for notification repository contracts (types only).
// Filename `.server.ts` enforces the import boundary — never reachable from
// browser bundles.
export type { NotificationPublisher } from "./notification-publisher.server";
export type {
  ClaimDeliveryInput,
  DeliveryClaim,
  RecordAttemptInput,
  NotificationDeliveryRepository,
} from "./notification-delivery.server";
export type { NotificationTemplateAdminRepository } from "./notification-template-admin.server";
export type {
  TenantPolicyPatch,
  NotificationTenantPolicyAdminRepository,
} from "./notification-tenant-policy-admin.server";
