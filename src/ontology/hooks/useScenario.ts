import { useCallback, useEffect, useState } from "react";
import { api, type FinNetwork, type FinPlan, type FinResult, type Preset, type Shock } from "../lib/api";

/**
 * Shared scenario state for the Studio, Impact Map, Mitigation and Execute pages.
 *
 * Held in a module-level store rather than React context so a scenario survives navigation between the pages
 * (the app shell routes with a switch, not a router).
 */
interface Store {
  disruption: Shock | null;
  result: FinResult | null;
  plan: FinPlan | null;
  error: string | null;
  running: boolean;
}

let store: Store = { disruption: null, result: null, plan: null, error: null, running: false };
const listeners = new Set<() => void>();

function set(patch: Partial<Store>) {
  store = { ...store, ...patch };
  listeners.forEach((l) => l());
}

export const DEFAULT_DISRUPTION: Shock = {
  kind: "default", targets: ["1000/1010122"], severity: 0.5, durationDays: 90,
  label: "Customer default: Falcon Systems LLC",
};

export function useScenario() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);

  const run = useCallback(async (d: Shock) => {
    set({ running: true, error: null, disruption: d });
    try {
      const { result, plan } = await api.scSimulate(d);
      set({ result, plan, running: false });
    } catch (e: any) {
      set({ error: String(e?.message || e), running: false, result: null, plan: null });
    }
  }, []);

  const reset = useCallback(() => set({ disruption: null, result: null, plan: null, error: null }), []);
  return { ...store, run, reset };
}

let netCache: FinNetwork | null = null;
let presetCache: Preset[] | null = null;

/** The entities, their links and inputs, and the presets. Fetched once and cached module-wide. */
export function useNetwork() {
  const [net, setNet] = useState<FinNetwork | null>(netCache);
  const [presets, setPresets] = useState<Preset[] | null>(presetCache);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let dead = false;
    if (!netCache) {
      api.scNetwork().then((n) => { netCache = n; if (!dead) setNet(n); }).catch((e) => { if (!dead) setError(String(e.message || e)); });
    }
    if (!presetCache) {
      api.scPresets().then((p) => { presetCache = p; if (!dead) setPresets(p); }).catch(() => { /* presets are a convenience */ });
    }
    return () => { dead = true; };
  }, []);
  return { net, presets, error };
}

export const KIND_LABEL: Record<string, string> = {
  default: "Customer default",
  fulfilment: "Fulfilment disruption",
};

export const KIND_HINT: Record<string, string> = {
  default: "The chosen customers stop paying: their open AR, what still ships to them and their new orders over the horizon are at risk.",
  fulfilment: "The chosen plants lose part of their capacity: their backlog ships late, cash comes in later and late deliveries are disputed more often.",
};

/** What the severity slider means for each kind. */
export const SEVERITY_LABEL: Record<string, string> = { default: "Loss given default", fulfilment: "Capacity lost" };
export const DURATION_LABEL: Record<string, string> = { default: "Horizon (days)", fulfilment: "Disruption (days)" };
