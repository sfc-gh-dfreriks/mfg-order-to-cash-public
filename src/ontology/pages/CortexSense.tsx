import { SensePreview } from "../components/SensePreview";
import type { PageId } from "../nav";

// Cortex Sense preview (components/SensePreview.tsx): this demo's data is static, so no Sense context is built for it.
export default function CortexSense({ onNavigate }: { onNavigate: (p: PageId) => void }) {
  return <SensePreview tab="overview" onNavigate={onNavigate} />;
}
