import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { captureException, parseSentryDsn, scrubPii } from "@/lib/sentry";

describe("lib/sentry", () => {
  const originalDsn = process.env.SENTRY_DSN;

  beforeEach(() => {
    delete process.env.SENTRY_DSN;
  });

  afterEach(() => {
    if (originalDsn !== undefined) {
      process.env.SENTRY_DSN = originalDsn;
    } else {
      delete process.env.SENTRY_DSN;
    }
    vi.restoreAllMocks();
  });

  it("is a no-op when SENTRY_DSN is missing", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    await captureException(new Error("Boom"));
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("scrubs names, emails, notes, and tokens", () => {
    const scrubbed = scrubPii({
      name: "Alice Student",
      email: "alice@university.edu",
      notes: "Private mentor note",
      sharedNotes: "Shared note",
      token: "secret-token",
      detail: "Failed for bob@university.edu",
      code: "ERR_500",
    });

    expect(scrubbed).toEqual({
      name: "[REDACTED]",
      email: "[REDACTED]",
      notes: "[REDACTED]",
      sharedNotes: "[REDACTED]",
      token: "[REDACTED]",
      detail: "Failed for [REDACTED_EMAIL]",
      code: "ERR_500",
    });
  });

  it("parses valid Sentry DSN", () => {
    const parsed = parseSentryDsn("https://abc123@o123.ingest.sentry.io/456");
    expect(parsed).toEqual({
      endpoint: "https://o123.ingest.sentry.io/api/456/store/",
      publicKey: "abc123",
    });
  });
});
