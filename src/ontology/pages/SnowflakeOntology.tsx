import { useState } from "react";
import { SourceBadge } from "../components/SourceBadge";
import { AgentSearch } from "../components/AgentSearch";

/**
 * What the governed Orders to Cash domain looks like inside Snowflake itself.
 *
 * These are Snowsight screenshots of the Business Ontology page, not app renderings, so a viewer can match what the
 * app reads to the place it is defined and approved (tools/capture_screenshots.py, US demo account).
 */
const SHOTS: { file: string; title: string; where: string; points: string[]; why: string }[] = [
  {
    file: "ont_graph.png", title: "The Orders to Cash domain graph", where: "Business Ontology → Graph",
    points: [
      "25 nodes and 34 relationships, approved and active: 14 entities, 6 metrics and 5 Action nodes",
      "Hierarchy: Sales Document → Sales Order Item, Delivery and Invoice",
      "Business verbs as edges: orders, ships, fulfils, bills, owes, defaults, disrupts; Action nodes act on Credit Segment, Sales Order Item, Delivery, Dunning Level and OTC Change Request",
    ],
    why: "These are the relationships the scenarios, the mitigation plan and the agent's decisions are read from.",
  },
  {
    file: "ont_action.png", title: "Set Credit Hold: a governed action", where: "Action node",
    points: [
      "Its contract: parameters, the criteria that must hold, the effects in S/4HANA and the procedure that executes it",
      "Acts on Credit Segment; the agent reads these criteria before it answers any \"can we block this customer\" question",
    ],
    why: "A decision is made against the governed contract, not inferred from data, and the same contract gates the write-back.",
  },
];

export default function SnowflakeOntology() {
  const [open, setOpen] = useState<string | null>(null);
  // screenshots are captured separately (public/snowsight/); a shot not captured yet is left out rather than shown broken
  const [missing, setMissing] = useState<Set<string>>(new Set());
  const src = (f: string) => `${import.meta.env.BASE_URL}snowsight/${f}`;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-sky-200 bg-sky-50/60 px-4 py-3 text-sm text-slate-600">
        <SourceBadge source="native" />
        {missing.size < SHOTS.length ? (
          <span>
            Screenshots from <b>Snowsight → Horizon Catalog → Business Ontology</b>, the native Snowflake
            feature. The Ontology page renders the same domain inside the app; this page shows where it is
            defined, approved and audited. Click any image to enlarge it.
          </span>
        ) : (
          <span>
            The domain is defined, approved and audited in <b>Snowsight → Horizon Catalog → Business Ontology</b>,
            the native Snowflake feature; the Ontology page renders the same domain inside the app. Below: what the
            Cortex Agent does differently once it can search it.
          </span>
        )}
      </div>

      {SHOTS.filter((s) => !missing.has(s.file)).map((s, i) => (
        <section key={s.file} className="grid gap-4 rounded-lg border border-gray-200 bg-white p-4 lg:grid-cols-[3fr_2fr]">
          <button className="overflow-hidden rounded-md border border-gray-200" onClick={() => setOpen(s.file)}>
            <img src={src(s.file)} alt={s.title} className="w-full" loading="lazy"
              onError={() => setMissing((m) => new Set(m).add(s.file))} />
          </button>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-sky-700">
              {i + 1}. {s.where}
            </div>
            <h2 className="mt-1 text-base font-bold text-slate-800">{s.title}</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
              {s.points.map((p) => <li key={p}>{p}</li>)}
            </ul>
            <p className="mt-3 text-sm text-slate-700"><b>Why it matters:</b> {s.why}</p>
          </div>
        </section>
      ))}

      <AgentSearch />

      <p className="text-xs text-slate-500">
        Business Ontology is in preview and enabled on the US demo account. Screenshots from the US demo account.
      </p>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6" onClick={() => setOpen(null)}>
          <img src={src(open)} alt="" className="max-h-full max-w-full rounded-md shadow-2xl" />
        </div>
      )}
    </div>
  );
}
