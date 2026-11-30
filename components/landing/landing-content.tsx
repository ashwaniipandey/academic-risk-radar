import { HeroBento } from "@/components/landing/hero-bento";
import { KineticStatement } from "@/components/landing/kinetic-statement";
import { WorkflowBento } from "@/components/landing/workflow-bento";
import { RoleShowcaseBento } from "@/components/landing/role-showcase-bento";
import { PrivacyFooterBento } from "@/components/landing/privacy-footer-bento";

export function LandingContent() {
  return (
    <main
      id="main-content"
      className="flex-1 bg-[#000000] text-white overflow-x-hidden"
    >
      <HeroBento ctaHref="/login" ctaLabel="Login to Portal" />
      <KineticStatement />
      <WorkflowBento />
      <RoleShowcaseBento />
      <PrivacyFooterBento />
    </main>
  );
}
