import { HeroBento } from "@/components/landing/hero-bento";
import { WorkflowBento } from "@/components/landing/workflow-bento";
import { RoleShowcaseBento } from "@/components/landing/role-showcase-bento";
import { PrivacyFooterBento } from "@/components/landing/privacy-footer-bento";
import { RadarAmbientBg } from "@/components/landing/radar-ambient-bg";

export function LandingContent() {
  return (
    <main
      id="main-content"
      className="relative flex-1 bg-[#000000] text-white overflow-x-hidden"
    >
      <RadarAmbientBg fullPage />
      <div className="relative z-10">
        <HeroBento ctaHref="/login" ctaLabel="Login to Portal" />
        <WorkflowBento />
        <RoleShowcaseBento />
        <PrivacyFooterBento />
      </div>
    </main>
  );
}
