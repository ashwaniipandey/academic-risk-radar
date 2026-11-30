import { RadarLoader } from "@/components/ui/radar-loader";

export function PortalSkeleton({
  label = "SYNCHRONIZING PORTAL WORKSPACE...",
}: {
  label?: string;
}) {
  return <RadarLoader label={label} showSkeletons />;
}
