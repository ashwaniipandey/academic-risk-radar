/**
 * Optional Sentry error tracking.
 * Active ONLY when SENTRY_DSN is set in the environment.
 * Scrubs all personal data (names, emails, notes, tokens, passwords) before sending.
 */

const PII_KEY_PATTERN =
  /^(name|studentName|mentorName|actorName|email|to|from|notes|sharedNotes|privateNotes|password|passwordHash|token|tokenHash|authorization|cookie)$/i;

const EMAIL_VALUE_PATTERN = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

export function scrubPiiString(input: string): string {
  return input.replace(EMAIL_VALUE_PATTERN, "[REDACTED_EMAIL]");
}

export function scrubPii<T>(value: T, depth = 0): T {
  if (depth > 6 || value === null || value === undefined) {
    return value;
  }

  if (typeof value === "string") {
    return scrubPiiString(value) as unknown as T;
  }

  if (Array.isArray(value)) {
    return value.map((item) => scrubPii(item, depth + 1)) as unknown as T;
  }

  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (PII_KEY_PATTERN.test(k)) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = scrubPii(v, depth + 1);
      }
    }
    return out as T;
  }

  return value;
}

interface ParsedDsn {
  endpoint: string;
  publicKey: string;
}

export function parseSentryDsn(dsn: string): ParsedDsn | null {
  try {
    const url = new URL(dsn);
    const publicKey = url.username;
    const projectId = url.pathname.replace(/^\/+/, "");
    if (!publicKey || !projectId) return null;
    const endpoint = `${url.protocol}//${url.host}/api/${projectId}/store/`;
    return { endpoint, publicKey };
  } catch {
    return null;
  }
}

export async function captureException(
  error: unknown,
  context?: Record<string, unknown>
): Promise<void> {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;

  const parsed = parseSentryDsn(dsn);
  if (!parsed) return;

  const errObj =
    error instanceof Error
      ? error
      : new Error(typeof error === "string" ? error : "Unknown error");

  const payload = {
    platform: "node",
    level: "error",
    environment: process.env.NODE_ENV ?? "production",
    exception: {
      values: [
        {
          type: errObj.name || "Error",
          value: scrubPiiString(errObj.message || "Unexpected error"),
        },
      ],
    },
    extra: context ? scrubPii(context) : undefined,
  };

  try {
    await fetch(parsed.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${parsed.publicKey}, sentry_client=academic-risk-radar/1.0`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    // Never let telemetry failures break application flow
  }
}
