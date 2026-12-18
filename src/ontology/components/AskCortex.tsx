// The ported pages use a named AskCortex; this app's panel (topics in server/src/routes/askCortex.ts) does the work.
import AppAskCortex from "../../components/AskCortex";

export function AskCortex(props: { topic: string; args?: Record<string, unknown>; label?: string; suggestions?: string[]; compact?: boolean }) {
  return <AppAskCortex {...(props as any)} />;
}
