import { RadarLoader } from "@/components/ui/radar-loader";

export default function RootLoading() {
  return (
    <RadarLoader
      label="SYNCHRONIZING ACADEMIC RADAR..."
      showSkeletons
      className="min-h-screen rounded-none"
    />
  );
}
