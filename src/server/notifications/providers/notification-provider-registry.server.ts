// ============================================================================
// BE-1.7 Turn B4b — SERVER-ONLY Notification provider registry.
//
// - One active provider per NotificationChannel.
// - Fail-closed: `resolve()` returns null (never throws, never falls back).
//   Delivery service maps a null resolve to SUPPRESSED "CHANNEL_UNAVAILABLE".
// - Registration is immutable after `freeze()` (call from bootstrap after
//   all providers are registered so runtime code can't hot-swap them).
// ============================================================================

import type { NotificationChannel } from "@/domain/entities/notification";
import type { NotificationProvider } from "./notification-provider.server";

export class NotificationProviderRegistry {
  private readonly providers = new Map<NotificationChannel, NotificationProvider>();
  private readonly codes = new Set<string>();
  private frozen = false;

  register(provider: NotificationProvider): void {
    if (this.frozen) {
      throw new Error("NotificationProviderRegistry: cannot register after freeze()");
    }
    if (this.providers.has(provider.channel)) {
      throw new Error(
        `NotificationProviderRegistry: channel ${provider.channel} already has a provider`,
      );
    }
    if (this.codes.has(provider.providerCode)) {
      throw new Error(
        `NotificationProviderRegistry: providerCode ${provider.providerCode} already registered`,
      );
    }
    this.providers.set(provider.channel, provider);
    this.codes.add(provider.providerCode);
  }

  /** Returns null when no provider is registered for the channel (fail-closed). */
  resolve(channel: NotificationChannel): NotificationProvider | null {
    return this.providers.get(channel) ?? null;
  }

  has(channel: NotificationChannel): boolean {
    return this.providers.has(channel);
  }

  channels(): readonly NotificationChannel[] {
    return Array.from(this.providers.keys());
  }

  size(): number {
    return this.providers.size;
  }

  freeze(): void {
    this.frozen = true;
  }

  isFrozen(): boolean {
    return this.frozen;
  }
}

export function createNotificationProviderRegistry(): NotificationProviderRegistry {
  return new NotificationProviderRegistry();
}
