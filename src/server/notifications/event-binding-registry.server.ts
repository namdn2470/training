// ============================================================================
// BE-1.5 Event Consumer Lifecycle — SERVER-ONLY event-binding registry.
//
// Maps integration event keys → notification type keys. Bindings track their
// lifecycle in-memory: INACTIVE_PENDING_CONSUMER → ACTIVE, gated by the
// consumer adoption flag (the BE-1.5 event consumer must call `adoptConsumer()`
// before any binding can flip to ACTIVE). DB-side activation is governed by
// the trusted RPCs `notification_event_binding_activate` /
// `notification_event_binding_deactivate` in the migration layer.
// ============================================================================

import type { EntityId } from "@/domain/common/ids";
import type {
  NotificationClassification,
  NotificationPriority,
} from "@/domain/entities/notification";

export type NotificationEventBindingStatus = "INACTIVE_PENDING_CONSUMER" | "ACTIVE" | "DEACTIVATED";

export interface NotificationEventBinding {
  readonly eventKey: string;
  readonly eventVersion: number;
  readonly notificationTypeKey: string;
  readonly priorityOverride?: NotificationPriority;
  readonly classification?: NotificationClassification;
  readonly activationStatus: NotificationEventBindingStatus;
  readonly description: string;
}

export class ConsumerNotAdoptedError extends Error {
  constructor() {
    super("BE-1.5 event consumer has not been adopted; call adoptConsumer() first.");
    this.name = "ConsumerNotAdoptedError";
  }
}

export class NotificationEventBindingRegistry {
  private readonly byEvent = new Map<string, NotificationEventBinding>();
  private consumerAdopted = false;
  private adoptedConsumerCode: string | null = null;

  register(
    binding: Omit<NotificationEventBinding, "activationStatus"> & {
      readonly activationStatus?: NotificationEventBindingStatus;
    },
  ): void {
    const key = `${binding.eventKey}@${binding.eventVersion}`;
    if (this.byEvent.has(key)) {
      throw new Error(`NotificationEventBindingRegistry: duplicate binding for ${key}`);
    }
    this.byEvent.set(
      key,
      Object.freeze({
        ...binding,
        activationStatus: "INACTIVE_PENDING_CONSUMER" as const,
      }),
    );
  }

  resolve(eventKey: string, eventVersion: number): NotificationEventBinding | null {
    return this.byEvent.get(`${eventKey}@${eventVersion}`) ?? null;
  }

  list(): readonly NotificationEventBinding[] {
    return Array.from(this.byEvent.values());
  }

  size(): number {
    return this.byEvent.size;
  }

  isConsumerAdopted(): boolean {
    return this.consumerAdopted;
  }

  consumerCode(): string | null {
    return this.adoptedConsumerCode;
  }

  /** Called once by the BE-1.5 event consumer at startup. */
  adoptConsumer(consumerCode: string): void {
    if (!consumerCode || consumerCode.trim().length === 0) {
      throw new Error("consumerCode is required to adopt the consumer.");
    }
    if (this.consumerAdopted && this.adoptedConsumerCode !== consumerCode) {
      throw new Error(
        `Consumer already adopted as "${this.adoptedConsumerCode}"; cannot re-adopt as "${consumerCode}".`,
      );
    }
    this.consumerAdopted = true;
    this.adoptedConsumerCode = consumerCode;
  }

  activate(eventKey: string, eventVersion: number): NotificationEventBinding {
    if (!this.consumerAdopted) throw new ConsumerNotAdoptedError();
    const key = `${eventKey}@${eventVersion}`;
    const current = this.byEvent.get(key);
    if (!current) throw new Error(`NotificationEventBindingRegistry: unknown binding ${key}`);
    const next = Object.freeze({ ...current, activationStatus: "ACTIVE" as const });
    this.byEvent.set(key, next);
    return next;
  }

  deactivate(eventKey: string, eventVersion: number): NotificationEventBinding {
    const key = `${eventKey}@${eventVersion}`;
    const current = this.byEvent.get(key);
    if (!current) throw new Error(`NotificationEventBindingRegistry: unknown binding ${key}`);
    const next = Object.freeze({ ...current, activationStatus: "DEACTIVATED" as const });
    this.byEvent.set(key, next);
    return next;
  }

  allInactive(): boolean {
    return this.list().every((b) => b.activationStatus === "INACTIVE_PENDING_CONSUMER");
  }

  activeCount(): number {
    return this.list().filter((b) => b.activationStatus === "ACTIVE").length;
  }
}

export function createNotificationEventBindingRegistry(): NotificationEventBindingRegistry {
  return new NotificationEventBindingRegistry();
}

/** Seed registry used by server bootstrap; can be swapped in tests. */
export function createDefaultNotificationEventBindings(): NotificationEventBindingRegistry {
  const r = createNotificationEventBindingRegistry();
  const seed: Array<Omit<NotificationEventBinding, "activationStatus">> = [
    {
      eventKey: "training.session.created",
      eventVersion: 1,
      notificationTypeKey: "training.session.invitation",
      priorityOverride: "NORMAL",
      classification: "INTERNAL",
      description: "Notify enrolled trainees when a new training session is created.",
    },
    {
      eventKey: "referral.request.submitted",
      eventVersion: 1,
      notificationTypeKey: "referral.request.received",
      priorityOverride: "HIGH",
      classification: "SENSITIVE",
      description: "Notify receiving-facility admins when a referral is submitted.",
    },
    {
      eventKey: "certificate.issued",
      eventVersion: 1,
      notificationTypeKey: "certificate.issued",
      priorityOverride: "NORMAL",
      classification: "INTERNAL",
      description: "Notify learner when a certificate is issued.",
    },
    {
      eventKey: "audit.integrity.failure",
      eventVersion: 1,
      notificationTypeKey: "security.audit_integrity_failure",
      priorityOverride: "URGENT",
      classification: "RESTRICTED",
      description: "Alert security officers when audit-chain integrity fails.",
    },
  ];
  for (const b of seed) r.register(b);
  return r;
}

export type { EntityId };
