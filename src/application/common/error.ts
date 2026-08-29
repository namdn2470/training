/**
 * Application-facing error model. UI layers must consume ApplicationError.code
 * + messageKey (i18n) and MUST NOT display raw backend messages.
 */

export type ApplicationErrorCode =
  | "UNAUTHENTICATED"
  | "PERMISSION_DENIED"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "CONFLICT"
  | "STALE_VERSION"
  | "RATE_LIMITED"
  | "NETWORK_ERROR"
  | "SERVICE_UNAVAILABLE"
  | "INTEGRATION_PENDING"
  | "INTERNAL_ERROR";

export interface ApplicationError {
  readonly code: ApplicationErrorCode;
  readonly messageKey: string;
  readonly retryable: boolean;
  readonly correlationId?: string;
  readonly fieldErrors?: Readonly<Record<string, string>>;
}

const RETRYABLE: ReadonlySet<ApplicationErrorCode> = new Set<ApplicationErrorCode>([
  "NETWORK_ERROR",
  "SERVICE_UNAVAILABLE",
  "RATE_LIMITED",
]);

export function makeError(
  code: ApplicationErrorCode,
  messageKey?: string,
  extra?: Partial<Omit<ApplicationError, "code" | "messageKey" | "retryable">>,
): ApplicationError {
  return {
    code,
    messageKey: messageKey ?? defaultMessageKey(code),
    retryable: RETRYABLE.has(code),
    ...extra,
  };
}

export function defaultMessageKey(code: ApplicationErrorCode): string {
  return `errors.${code.toLowerCase()}`;
}
