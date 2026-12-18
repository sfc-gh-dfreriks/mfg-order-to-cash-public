// Typed API client for the Ontology & scenarios routes (server/src/routes/ontology.ts).
//
// Two modes:
//   - live (default): call the Express API on /api
//   - static (VITE_STATIC=1): read pre-baked JSON written by the static export (app/scripts/export-static.mjs),
//     for the public GitHub Pages build where there is no server and no Snowflake
//     credentials. Query strings are folded into the filename by the baker, so
//     the same call signatures work in both modes.
export const STATIC = import.meta.env.VITE_STATIC === "1";
const BASE = "/api";
const SNAP = `${import.meta.env.BASE_URL}data`;

/**
 * Mirror of the baker's filename rule: /products?a=1 -> products__a=1.json
 *
 * Percent-escapes are folded to "-": a literal "%3A" in a filename is decoded
 * back to ":" by the web server on the way in, so the request would never match
 * the file on disk. the static export (app/scripts/export-static.mjs) applies the identical substitution.
 */
function snapshotName(pathname: string): string {
  const [p, q] = pathname.split("?");
  // a percent-escape in the path (a concept name with a space) is folded too: the web
  // server decodes "%20" in the request, so a filename keeping it would never match
  const stem = p.replace(/^\//, "").replace(/\//g, "_").replace(/%[0-9A-Fa-f]{2}/g, "-");
  if (!q) return `${stem}.json`;
  return `${stem}__${q.replace(/[^A-Za-z0-9=&._-]/g, "-")}.json`;
}

async function get<T>(pathname: string): Promise<T> {
  if (STATIC) {
    const res = await fetch(`${SNAP}/${snapshotName(pathname)}`);
    if (!res.ok) {
      throw new Error(
        "not in this snapshot — the public build ships a fixed set of views");
    }
    return res.json() as Promise<T>;
  }
  const res = await fetch(`${BASE}${pathname}`);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

/**
 * Filename for a baked simulate result. Must stay identical to sim_name() in
 * the static export (app/scripts/export-static.mjs) — built from the disruption's fields rather than a hash so
 * a mismatch can be diagnosed by reading the filename.
 */
function simName(d: Disruption): string {
  // many targets (a whole risk book) would overflow a file name: their count and a hash of the list instead
  const all = [...d.targets].sort().join("-");
  let h = 5381;
  for (let i = 0; i < all.length; i++) h = ((h * 33) ^ all.charCodeAt(i)) >>> 0;
  const t = d.targets.length > 6 ? `${d.targets.length}x${h.toString(36)}` : all;
  const key = `scenario_sim__${d.kind}__${t}__` +
              `${Math.round(d.severity * 100)}__${Math.round(d.durationDays)}`;
  return key.replace(/[^A-Za-z0-9=&._-]/g, "-");
}

/** Read a baked simulate result in static mode. */
async function staticSim<T>(d: Disruption): Promise<T> {
  const res = await fetch(`${SNAP}/${simName(d)}.json`);
  if (!res.ok) {
    throw new Error(
      "This public build ships results for the six preset scenarios only. " +
      "Pick a preset, or run the app locally to build your own.");
  }
  return res.json() as Promise<T>;
}

async function post<T>(pathname: string, body: unknown): Promise<T> {
  if (STATIC) {
    throw new Error(
      "This needs a live Snowflake connection and is disabled in the public build");
  }
  const res = await fetch(`${BASE}${pathname}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export type ShockKind = "default" | "fulfilment";

/** A shipping plant: the map node. Named FinEntity so the shared map and pages read it. */
export interface FinEntity {
  node_id: string; node_name: string; company_code: string; company_name: string; currency: string; source_system: string;
  latitude: number; longitude: number; backlog_usd: number; open_lines: number; past_due_backlog_usd: number; customers: number;
  daily_ship_usd: number; on_time_rate: number; unbilled_usd: number; unbilled_deliveries: number;
}
export interface OtcCustomer {
  company_code: string; customer_id: string; customer_name: string; segment: string; risk_tier: string; payment_terms: string;
  credit_limit_usd: number; open_ar_usd: number; past_due_usd: number; dunning_level: number; open_disputes: number; credit_status: string;
  backlog_usd: number; unblocked_backlog_usd: number; daily_orders_usd: number;
}
/** The map draws intercompany arcs when an app has them; order to cash has none. */
export interface IcLink { link_id: string; seller: string; buyer: string; currency: string; receivable_usd: number; is_mismatch: boolean }
export interface FinNetwork {
  entities: FinEntity[]; customers: OtcCustomer[]; plantCustomers: any[]; unbilled: any[];
  assumptions: Record<string, { value: number; note: string }>;
  totals: { entities: number; customers: number; backlog_usd: number; daily_ship_usd: number; open_ar_usd: number; past_due_usd: number; unbilled_usd: number };
  notes: Record<string, string>; source: string; as_of: string; kinds: ShockKind[];
}
export interface Shock { kind: ShockKind; targets: string[]; severity: number; durationDays: number; label?: string }
/** The write-back and reasoning calls carry the scenario under the name the shared Execute panel uses. */
export type Disruption = Shock;

export interface EntityImpact {
  node_id: string; node_name: string; currency: string; hop: 0 | 1; causedBy?: string;
  backlogUsd: number; delayedUsd: number; disputeLossUsd: number; cashAtRiskUsd: number; carryingCostUsd: number;
  onTimeBefore: number; onTimeAfter: number; customersHit: number;
}
export interface CustomerImpact {
  key: string; company_code: string; customer_id: string; customer_name: string; risk_tier: string; hop: 0 | 1;
  arLossUsd: number; backlogLossUsd: number; newOrderLossUsd: number; delayedUsd: number; exposureUsd: number;
}
export interface FinResult {
  shock: Shock; entities: EntityImpact[]; customers: CustomerImpact[];
  totals: { cashAtRiskUsd: number; delayedUsd: number; lossUsd: number; carryingCostUsd: number; entitiesHit: number; customersHit: number };
  assumptions: string[];
}
export type FinActionName = "Set Credit Hold" | "Set Delivery Block" | "Set Billing Block" | "Raise Dunning Level";
export interface PlanAction {
  action: FinActionName; object_type: string; object_key: string; field: string; before?: string; after: string;
  amount_usd: number; why: string; protectsUsd: number; [param: string]: unknown;
}
export interface FinPlan {
  actions: PlanAction[];
  totals: { exposureUsd: number; protectedUsd: number; residualUsd: number; protectedPct: number; actions: number };
  unmitigable: { what: string; amountUsd: number; why: string }[];
  steps: string[]; caveats: string[];
}
export interface SimulateResponse { result: FinResult; plan: FinPlan; }
export interface Preset extends Shock { id: string; blurb: string; source?: string; }

// ---- Snowflake Business Ontology: the GOVERNED layer ----------------------
// Mirrors server/src/services/businessOntology.ts. Kept as its own types so a
// component always knows whether a field is native or from the app model.
export interface BoEdge { type: string; label: string | null; direction: "out" | "in"; node: string | null }
export interface BoRepresentation { object: string; fqn: string; objectType: string; role: string; validity: string | null }
export interface BoNode {
  termId: string; name: string; fqn: string; kind: string; status: string | null;
  description: string | null; synonyms: string[]; appClass: string;
  edges: BoEdge[]; representations: BoRepresentation[];
  history: { events: number; truncated: boolean; last: number | null; changedBy: string[] };
  createdOn: number | null; lastModifiedOn: number | null; snowsightUrl: string;
}
export type BoSummary =
  | { available: false }
  | { available: true; domain: string; account: string; exportedAt: string; snowsightUrl: string;
      counts: { nodes: number; relationships: number; representations: number };
      kinds: Record<string, number>; relationshipTypes: Record<string, number> };

export interface Meta {
  ontology: BoSummary;
  network: FinNetwork["totals"];
  networkSource: string;
  /** which governed concept, and which of its representations, each input came from */
  lineage: Record<string, Record<string, string> | Record<string, unknown>> | null;
}

export const api = {
  meta: () => get<Meta>("/ontology/meta"),
  boSummary: () => get<BoSummary>("/bo/summary"),
  boGraph: () => get<{ elements: any[]; counts: Record<string, number>; exportedAt: string }>("/bo/graph"),
  boNode: (name: string) => get<BoNode>(`/bo/node/${encodeURIComponent(name)}`),

  scNetwork: () => get<FinNetwork>("/scenario/network"),
  scPresets: () => get<Preset[]>("/scenario/presets"),
  scSimulate: (d: Disruption) =>
    STATIC ? staticSim<SimulateResponse>(d) : post<SimulateResponse>("/scenario/simulate", d),
  scReasoningStatus: () => get<{ ok: boolean; missing: string[] }>("/scenario/reasoning/status"),
  scExplain: (d: Disruption) => post<{ text: string }>("/scenario/explain", d),
  scAsk: (d: Disruption, question: string, history: { role: string; text: string }[]) =>
    post<{ text: string }>("/scenario/ask", { ...d, question, history }),
};

// ---------------------------------------------------------------- S/4HANA writeback
// Governed execution of the recovery plan: Business Ontology Action contracts,
// a change request, a second-person approval, then posting to the (simulated)
// S/4HANA system. Mirrors server/src/services/writeback.ts. The public build has
// no server, so it reads a baked example (the static export (app/scripts/export-static.mjs)) and cannot post.
export interface ActionContract {
  name: string; fqn: string; status: string; description: string; synonyms: string[]; actsOn: string;
  actionSpec: {
    actionKind: string; targetEntity: string; criteria: string[]; effects: string[];
    parameters: { name: string; dataType: string; required: boolean; description: string }[];
    execution: { kind: string; target: string };
  };
}
export interface S4System { id: string; client: string; label: string }
export interface CrItem {
  cr_item: number; action_name: string; object_type: string; object_key: string;
  field: string; value_before: string | null; value_after: string; amount_usd: number | null; params: Record<string, unknown>;
  criteria: { criterion: string; pass: boolean }[]; eligible: boolean; result: string | null; s4_document: string | null;
}
export interface ChangeRequest {
  cr_id: string; scenario: string; plan_hash: string; status: string;
  requested_by: string; requested_at: string; approved_by: string | null; approved_at: string | null;
  posted_at: string | null; reversed_at: string | null; note: string | null;
  system: S4System; confirmationPhrase: string; acknowledgements: { id: string; text: string }[];
  items: CrItem[];
  approvals: { decision: string; approver: string; acknowledgements: string[]; confirmation: string; comment: string;
               snowflake_user: string; snowflake_role: string; decided_at: string }[];
  changeDocuments: { changenr: number; objectclas: string; objectid: string; tabname: string; fname: string; chngind: string;
                     value_old: string | null; value_new: string | null; username: string; udate: string; tcode: string }[];
  outbox: { call_id: number; cr_item: number; service: string; method: string; resource_path: string;
            payload: Record<string, unknown>; http_status: number; response: Record<string, unknown>; sent_at: string }[];
}

export const writeback = {
  actions: () => get<{ system: S4System; actions: ActionContract[] }>("/writeback/actions"),
  /** Static build only: a change request baked at each stage, for the read-only walkthrough. */
  example: () => get<{ proposed: ChangeRequest; posted: ChangeRequest }>("/writeback/example"),
  propose: (disruption: Disruption, requestedBy: string) =>
    post<ChangeRequest>("/writeback/propose", { disruption, requestedBy }),
  get: (id: string) => get<ChangeRequest>(`/writeback/cr/${encodeURIComponent(id)}`),
  decide: (id: string, disruption: Disruption, body: {
    decision: "APPROVE" | "REJECT"; approver: string; acknowledgements: string[]; confirmation: string; comment: string;
  }) => post<ChangeRequest>(`/writeback/cr/${encodeURIComponent(id)}/decide`, { disruption, ...body }),
  post: (id: string, disruption: Disruption) =>
    post<ChangeRequest>(`/writeback/cr/${encodeURIComponent(id)}/post`, { disruption }),
  reverse: (id: string, by: string) => post<ChangeRequest>(`/writeback/cr/${encodeURIComponent(id)}/reverse`, { by }),
  reset: () => post<{ message: string }>("/writeback/reset", {}),
};

// ---- Cortex Sense (live only) ----
// Account-specific and never baked: in the public build and the Native App these throw, and the pages say so.
export interface SenseStatus {
  fqn: string; domain: string; contextId: string | null; lastProcessedAt: string | null; description: string | null;
  scope: { managingDomainId: string; warehouse: string; versionId: string; updatedAt: string; sources: { source: string; pattern: string }[] } | null;
  state: string; verdict: string; startedBeforeSave: boolean; message: string | null; statusUpdatedAt: string | null;
  progress: { done: number; total: number };
  sources: { name: string; status: string; message: string | null }[];
  inProgress: string[]; draftLink: string | null;
  bakedAt?: string;
}
export interface SenseDraft { id: string; name: string; kind: string; description: string; edit: boolean; by: string }
export interface SenseDrafts {
  domain: string;
  published: { nodes: number; relationships: number; representations: number };
  terms: SenseDraft[];
  relationships: { id: string; type: string; label: string | null; source: string; target: string; edit: boolean; by: string }[];
  associations: { id: string; term: string; fqn: string; edit: boolean; by: string }[];
  counts: { terms: number; relationships: number; associations: number; fromSense: number };
}
export interface SenseDoc { type: string; key: string; fqn: string | null; markdown: string; outside: boolean }
export interface SenseLookup { query: string; scoped: boolean; documents: SenseDoc[]; corrections: string[]; error: string | null }

const LIVE_ONLY = "Cortex Sense needs a live Snowflake connection; run the app locally to see it.";
// The public build and the Native App read a snapshot baked by the static export (status,
// drafts, coverage, graph). Free-text lookups and traces stay live only.
async function liveGet<T>(path: string): Promise<T> {
  if (STATIC) {
    const res = await fetch(`${SNAP}/${snapshotName(path.split("?")[0])}`);
    if (!res.ok) throw new Error(LIVE_ONLY);
    return res.json() as Promise<T>;
  }
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || `HTTP ${res.status}`);
  return res.json() as Promise<T>;
}
export const sense = {
  status: (fresh = false) => liveGet<SenseStatus>(`/sense/status${fresh ? "?fresh=1" : ""}`),
  drafts: () => liveGet<SenseDrafts>("/sense/drafts"),
  lookup: (query: string) => (STATIC ? Promise.reject(new Error(LIVE_ONLY)) : post<SenseLookup>("/sense/lookup", { query })),
};

export interface SenseCoverage {
  objects: { fqn: string; object: string; indexed: boolean; score: number;
    signals: { purpose: boolean; grain: boolean; keys: boolean; questions: number; columns: number; described: number; aliases: number } | null }[];
  indexed: number; total: number; semanticViews: string[];
}
export interface SenseGraph {
  nodes: { id: string; name: string; kind: string; description: string; draft: boolean; edited?: boolean; anchor?: string | null }[];
  edges: { source: string; target: string; label: string; inferred: boolean }[];
  counts: { published: number; proposals: number; placed: number; fromSemanticView: number; edits: number };
}
export interface SenseTrace extends SenseLookup {
  trace: { nodes: { id: string; label: string; type: string; layer: number; doc?: number }[];
           edges: { source: string; target: string; bound?: boolean }[]; words: string[] };
}
export const senseViz = {
  coverage: () => liveGet<SenseCoverage>("/sense/coverage"),
  graph: () => liveGet<SenseGraph>("/sense/graph"),
  trace: (query: string) => (STATIC ? Promise.reject(new Error(LIVE_ONLY)) : post<SenseTrace>("/sense/trace", { query })),
};
