import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

import { LandingNavbar } from "@/components/landing/landing-navbar";
import { LandingContent } from "@/components/landing/landing-content";

describe("Landing page", () => {
  it("renders main headings and Login link", () => {
    const html = renderToStaticMarkup(
      <>
        <LandingNavbar />
        <LandingContent />
      </>
    );

    expect(html).toContain(
      "Spot academic risk early. Support every student in time."
    );
    expect(html).toContain("How it works");
    expect(html).toContain("Built for every role");
    expect(html).toContain("Privacy and trust by design");
    expect(html).toContain('href="/login"');
    expect(html).toContain("Login to Portal");
    expect(html).toContain("Illustration");
    expect(html).toContain("Demo environment: data is imported by administrators.");
    expect(html).toContain("01");
    expect(html).toContain("02");
    expect(html).toContain("03");
    expect(html).toContain("04");
  });

  it("renders dashboard link when user is logged in", () => {
    const html = renderToStaticMarkup(
      <LandingNavbar ctaHref="/mentor" ctaLabel="Go to my dashboard" />
    );

    expect(html).toContain('href="/mentor"');
    expect(html).toContain("Go to my dashboard");
  });
});
