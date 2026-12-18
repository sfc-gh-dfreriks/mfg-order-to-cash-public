import { useMemo, useState } from "react";
import { useNetwork, useScenario, KIND_LABEL } from "../hooks/useScenario";
import { money } from "../lib/severity";
import { AskCortex } from "../components/AskCortex";
import { BuiltOn } from "../components/SourceBadge";
import { EntityMap, hitColor, hitScore } from "../components/EntityMap";

/** Where the shock lands: the plants on the map, then the customers it reaches, in order. */
export default function ImpactMap() {
  const { net } = useNetwork();
  const { disruption, result, plan } = useScenario();
  const [sel, setSel] = useState<string | null>(null);
  const impacts = useMemo(() => new Map(result?.entities.map((e) => [e.node_id, e]) ?? []), [result]);

  if (!net) return <div className="text-sm text-slate-500">Loading plants…</div>;
  if (!result) return <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Run a scenario in Scenario Studio first.</div>;
  const focus = sel ? impacts.get(sel) : null;
  const ent = sel ? net.entities.find((e) => e.node_id === sel) : null;
  const s = result.shock;
  const isDefault = s.kind === "default";
  const touching = (plant: string) => (plan?.actions ?? []).filter((a) => a.plant === plant
    || (a.delivery_id && net.unbilled.some((u: any) => u.delivery_id === a.delivery_id && u.plant === plant))).length;

  return (
    <div className="space-y-4">
      <BuiltOn walks={isDefault
        ? "Order to Cash Scenario defaults Customer; Customer owes AR Item and orders Sales Order Item; Plant ships Sales Order Item, so the plants holding the customer's backlog are the next hop."
        : "Order to Cash Scenario disrupts Plant; Plant ships Sales Order Item; Customer orders it, so the customers waiting on that backlog are the next hop; Delivery delays raise the Dispute Rate."} />
      <div className="grid gap-4 lg:grid-cols-[1fr_400px]">
        <div className="space-y-2">
          <EntityMap entities={net.entities} links={[]} impacts={impacts} selected={sel} onSelect={setSel} height={440} />
          <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
            {[["#dc2626", "most at risk"], ["#f97316", "hit"], ["#facc15", "touched"], ["#29B5E8", "not hit"]].map(([c, l]) => (
              <span key={l} className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />{l}</span>
            ))}
            <span>colour = cash at risk against half the plant's backlog · click a plant</span>
          </div>
          {ent && (
            <div className="rounded-xl border border-gray-200 bg-white p-4 text-xs shadow-md">
              <div className="mb-2 text-sm font-semibold text-slate-800">{ent.node_name} <span className="text-slate-500">(plant {ent.node_id}, {ent.company_name})</span></div>
              <div className="grid grid-cols-2 gap-x-6 gap-y-1 md:grid-cols-3">
                <div>Backlog <b>{money(ent.backlog_usd)}</b></div><div>Past due <b>{money(ent.past_due_backlog_usd)}</b></div><div>Open lines <b>{ent.open_lines}</b></div>
                <div>Ships a day <b>{money(ent.daily_ship_usd)}</b></div><div>On time <b>{(ent.on_time_rate * 100).toFixed(0)}%</b></div><div>Customers <b>{ent.customers}</b></div>
                <div>Unbilled <b>{money(ent.unbilled_usd)}</b></div><div>Unbilled deliveries <b>{ent.unbilled_deliveries}</b></div>
              </div>
              {focus && <div className="mt-2 rounded bg-slate-50 p-2" style={{ borderLeft: `4px solid ${hitColor(hitScore(focus))}` }}>
                {money(focus.cashAtRiskUsd)} at risk{focus.delayedUsd ? `, ${money(focus.delayedUsd)} of shipments delayed, on time ${(focus.onTimeBefore * 100).toFixed(0)}% → ${(focus.onTimeAfter * 100).toFixed(0)}%` : ""}.
                {" "}{touching(ent.node_id)} governed actions in the plan touch this plant.
              </div>}
            </div>
          )}
        </div>
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-slate-800">How it spreads</h3>
          <Step n={1} tone="#1e293b" title={KIND_LABEL[s.kind]}
            text={`${s.label ?? s.targets.join(", ")}: ${Math.round(s.severity * 100)}% ${isDefault ? "loss given default" : "of capacity lost"} over ${s.durationDays} days.`} />
          {isDefault
            ? result.customers.map((c, i) => <Step key={c.key} n={i + 2} tone="#dc2626" title={c.customer_name}
                text={`AR ${money(c.arLossUsd)}, backlog still to ship ${money(c.backlogLossUsd)}, new orders ${money(c.newOrderLossUsd)}.`} />)
            : result.entities.map((e, i) => <Step key={e.node_id} n={i + 2} tone={hitColor(hitScore(e))} title={`${e.node_id} ${e.node_name}`}
                text={`${money(e.delayedUsd)} of shipments delayed; disputes cost ${money(e.disputeLossUsd)}; ${e.customersHit} customers waiting.`} />)}
          <Step n={(isDefault ? result.customers.length : result.entities.length) + 2} tone="#0369a1" title={isDefault ? "Plants holding the backlog" : "Customers waiting"}
            text={isDefault
              ? result.entities.map((e) => `${e.node_name} ${money(e.cashAtRiskUsd)}`).join(", ") || "none"
              : result.customers.slice(0, 5).map((c) => `${c.customer_name} ${money(c.delayedUsd)}`).join(", ") + (result.customers.length > 5 ? ` and ${result.customers.length - 5} more` : "")} />
          {disruption && <AskCortex topic="ripple" args={{ disruption }} label="Ask Cortex how it spreads"
            suggestions={["Which customers and plants does this touch most?", "What should customer service tell the customers who are waiting?"]} />}
        </div>
      </div>
    </div>
  );
}

function Step({ n, tone, title, text }: { n: number; tone: string; title: string; text: string }) {
  return (
    <div className="flex gap-3 rounded-lg border border-gray-200 bg-white p-3 shadow-sm">
      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white" style={{ background: tone }}>{n}</div>
      <div><div className="text-xs font-semibold text-slate-800">{title}</div><div className="text-xs text-slate-600">{text}</div></div>
    </div>
  );
}
