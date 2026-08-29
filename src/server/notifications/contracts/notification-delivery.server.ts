// ============================================================================
// BE-1.7 Turn B2 — SERVER-ONLY delivery contract.
//
// TYPES ONLY. NO RUNTIME IMPLEMENTATION IN B2. The Turn B4 delivery service
// implements this against `notification_deliveries` and
// `notification_delivery_attempts` using `supabaseAdmin` inside worker
// handlers registered on the BE-1.6 background-job runtime.
// ============================================================================

import type { Result } from "@/application/common";
import type { EntityId } from "@/domain/common/ids";
import type {
  NotificationAttemptStatus,
  NotificationChannel,
  NotificationDeliveryStatus,
} from "@/domain/entities/notification";

export interface ClaimDeliveryInput {
  readonly channel: NotificationChannel;
  readonly workerId: EntityId;
  readonly leaseSeconds: number;
  readonly batchSize: number;
}

export interface DeliveryClaim {
  readonly deliveryId: EntityId;
  readonly notificationId: EntityId;
  readonly recipientId: EntityId;
  readonly channel: NotificationChannel;
  readonly attemptNumber: number;
  readonly leaseExpiresAt: string;
}

export interface RecordAttemptInput {
  readonly deliveryId: EntityId;
  readonly workerId: EntityId;
  readonly attemptNumber: number;
  readonly status: NotificationAttemptStatus;
  readonly providerCode: string | null;
  readonly providerMessageId: string | null;
  readonly providerErrorCode: string | null;
  readonly providerErrorMessage: string | null;
  readonly durationMs: number;
  readonly nextStatus: NotificationDeliveryStatus;
  readonly nextRetryAt: string | null;
}

export interface NotificationDeliveryRepository {
  claim(input: ClaimDeliveryInput): Promise<Result<readonly DeliveryClaim[]>>;
  recordAttempt(input: RecordAttemptInput): Promise<Result<void>>;
  extendLease(deliveryId: EntityId, workerId: EntityId, seconds: number): Promise<Result<string>>;
}
