import { useEffect, useMemo, useState } from "react";
import { DEFAULT_DISRUPTION, DURATION_LABEL, KIND_HINT, KIND_LABEL, SEVERITY_LABEL, useNetwork, useScenario } from "../hooks/useScenario";
import { money } from "../lib/severity";
import type { Shock, ShockKind } from "../lib/api";
import { AskCortex } from "../components/AskCortex";
import { BuiltOn } from "../components/SourceBadge";
import { MetricCard } from "../components/Cards";
import { EntityMap } from "../components/EntityMap";

const KINDS: ShockKind[] = ["default", "fulfilment"];
const key = (c: { company_code: string; customer_id: string }) => `${c.company_code}/${c.customer_id}`;

/** Build an order-to-cash shock (a customer defaults, a plant loses capacity), run it, and read what it puts at risk. */
export default function ScenarioStudio() {
  const { net, presets, error: netError } = useNetwork();
  const { disruption, result, plan, running, error, run } = useScenario();
  const [draft, setDraft] = useState<Shock>(disruption ?? DEFAULT_DISRUPTION);
  const [find, setFind] = useState("");

  useEffect(() => {
    if (net && !result && !running && !error) run(draft);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [net]);

  const toggle = (id: string) => setDraft((d) => {
    const has = d.targets.includes(id);
    const targets = has ? d.targets.filter((t) => t !== id) : [...d.targets, id];
    return { ...d, targets: targets.length ? targets : d.targets, label: undefined };
  });
  const setKind = (k: ShockKind) => setDraft((d) => d.kind === k ? d : {
    kind: k, label: undefined, severity: k === "default" ? 0.5 : 0.5, durationDays: k === "default" ? 90 : 30,
    targets: k === "default" ? [key(net!.customers[0])] : [net!.entities[0].node_id] });
  const impacts = useMemo(() => new Map(result?.entities.map((e) => [e.node_id, e]) ?? []), [result]);
  const customers = useMemo(() => (net?.customers ?? [])
    .filter((c) => !find || c.customer_name.toLowerCase().includes(find.toLowerCase()) || c.customer_id.includes(find))
    .slice(0, find ? 40 : 15), [net, find]);
  const t = result?.totals;
  const isDefault = draft.kind === "default";

  if (netError) return <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{netError}</div>;

  return (
    <div className="space-y-4">
      <BuiltOn walks="Shocks run on the governed concepts: Customer orders Sales Order Item and owes AR Item; Plant ships Sales Order Item; Delivery fulfils it and Invoice bills it; Order to Cash Scenario defaults Customer and disrupts Plant. Inputs are the ONTOLOGY.SCN_* views those concepts bind." />

      {presets && (
        <div className="grid gap-3 md:grid-cols-3">
          {presets.map((p) => (
            <button key={p.id} onClick={() => { const d = { ...p }; setDraft(d); run(d); }}
              className={`rounded-xl border p-3 text-left shadow-sm transition hover:border-sky-400 ${disruption?.label === p.label ? "border-sky-500 bg-sky-50" : "border-gray-200 bg-white"}`}>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-sky-700">{KIND_LABEL[p.kind]}</div>
              <div className="text-sm font-semibold text-slate-800">{p.label}</div>
              <div className="mt-1 text-xs text-slate-500">{p.blurb}</div>
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[380px_1fr]">
        <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-md">
          <h3 className="text-sm font-semibold text-slate-800">Build a shock</h3>
          <div className="grid grid-cols-2 gap-2">
            {KINDS.map((k) => (
              <button key={k} onClick={() => net && setKind(k)}
                className={`rounded-lg border px-2 py-1.5 text-xs font-medium ${draft.kind === k ? "border-sky-500 bg-sky-50 text-sky-800" : "border-gray-200 text-slate-600 hover:bg-slate-50"}`}>
                {KIND_LABEL[k]}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500">{KIND_HINT[draft.kind]}</p>
          {isDefault ? (
            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600">
                Customers <span className="font-normal text-slate-400">{draft.targets.length} chosen</span>
              </div>
              <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a customer"
                className="mb-1 w-full rounded border border-gray-200 px-2 py-1 text-xs" />
              <div className="max-h-56 space-y-1 overflow-y-auto">
                {customers.map((c) => (
                  <label key={key(c)} className="flex items-center gap-2 text-xs text-slate-700">
                    <input type="checkbox" checked={draft.targets.includes(key(c))} onChange={() => toggle(key(c))} />
                    <span className="truncate">{c.customer_name}</span>
                    <span className="ml-auto shrink-0 text-slate-400">{c.risk_tier} · AR {money(c.open_ar_usd)}</span>
                  </label>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <div className="mb-1 text-xs font-medium text-slate-600">Plants</div>
              <div className="space-y-1">
                {net?.entities.map((e) => (
                  <label key={e.node_id} className="flex items-center gap-2 text-xs text-slate-700">
                    <input type="checkbox" checked={draft.targets.includes(e.node_id)} onChange={() => toggle(e.node_id)} />
                    {e.node_id} {e.node_name} · ships {money(e.daily_ship_usd)}/day · {(e.on_time_rate * 100).toFixed(0)}% on time
                  </label>
                ))}
              </div>
            </div>
          )}
          <label className="block text-xs text-slate-600">{SEVERITY_LABEL[draft.kind]}: <b>{Math.round(draft.severity * 100)}%</b>
            <input type="range" className="w-full" min={0.05} max={1} step={0.05} value={draft.severity}
              onChange={(e) => setDraft((d) => ({ ...d, severity: Number(e.target.value), label: undefined }))} />
          </label>
          <label className="block text-xs text-slate-600">{DURATION_LABEL[draft.kind]}: <b>{draft.durationDays}</b>
            <input type="range" className="w-full" min={7} max={isDefault ? 180 : 90} step={7} value={draft.durationDays}
              onChange={(e) => setDraft((d) => ({ ...d, durationDays: Number(e.target.value), label: undefined }))} />
          </label>
          <button onClick={() => run({ ...draft, label: draft.label ?? `${KIND_LABEL[draft.kind]}: ${draft.targets.length} ${isDefault ? "customer(s)" : "plant(s)"}, ${Math.round(draft.severity * 100)}%` })}
            disabled={running || !draft.targets.length}
            className="w-full rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50">
            {running ? "Running…" : "Run scenario"}
          </button>
          {error && <div className="text-xs text-red-600">{error}</div>}
        </div>

        <div className="space-y-3">
          {t && plan && (
            <div className="grid gap-3 md:grid-cols-4">
              <MetricCard label="Cash at risk" value={money(t.cashAtRiskUsd)} sub={`${t.customersHit} customer${t.customersHit === 1 ? "" : "s"} · ${t.entitiesHit} plant${t.entitiesHit === 1 ? "" : "s"}`}
                accent="from-red-50 to-rose-50 border-red-200" />
              <MetricCard label={result!.shock.kind === "default" ? "Expected loss" : "Shipments delayed"}
                value={money(result!.shock.kind === "default" ? t.lossUsd : t.delayedUsd)}
                sub={result!.shock.kind === "default" ? "AR, backlog and new orders" : `dispute loss ${money(t.lossUsd)}`} />
              <MetricCard label="Carrying cost" value={money(t.carryingCostUsd)} sub={result!.shock.kind === "default" ? "none: the loss is the cost" : "cash arriving later"} />
              <MetricCard label="Protected by the plan" value={`${plan.totals.protectedPct}%`} sub={`${money(plan.totals.protectedUsd)} · ${plan.totals.actions} S/4HANA actions`}
                accent="from-emerald-50 to-green-50 border-emerald-200" />
            </div>
          )}
          {net && <EntityMap entities={net.entities} links={[]} impacts={impacts} height={300} />}
          {result && (
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-md">
              <h3 className="mb-2 text-sm font-semibold text-slate-800">Customers hit</h3>
              <table className="w-full text-xs">
                <thead className="text-left text-slate-500"><tr>
                  <th className="py-1">Customer</th><th>Risk</th><th className="text-right">AR lost</th><th className="text-right">Backlog lost</th>
                  <th className="text-right">New orders lost</th><th className="text-right">Delayed</th><th className="text-right">At risk</th>
                </tr></thead>
                <tbody>
                  {result.customers.slice(0, 12).map((c) => (
                    <tr key={c.key} className="border-t border-slate-100">
                      <td className="py-1 font-medium text-slate-800">{c.customer_name} <span className="font-normal text-slate-400">{c.key}</span></td>
                      <td>{c.risk_tier}</td>
                      <td className="text-right">{money(c.arLossUsd)}</td><td className="text-right">{money(c.backlogLossUsd)}</td>
                      <td className="text-right">{money(c.newOrderLossUsd)}</td><td className="text-right">{money(c.delayedUsd)}</td>
                      <td className="text-right font-semibold">{money(c.exposureUsd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {result.customers.length > 12 && <p className="mt-1 text-[11px] text-slate-400">and {result.customers.length - 12} more</p>}
              <ul className="mt-3 list-disc space-y-0.5 pl-4 text-[11px] text-slate-500">{result.assumptions.map((a) => <li key={a}>{a}</li>)}</ul>
            </div>
          )}
          {disruption && <AskCortex topic="scenario" args={{ disruption }} label="Ask Cortex about this scenario"
            suggestions={["Where is the cash at risk, and what protects it fastest?", "Which customers and plants does this touch?"]} />}
        </div>
      </div>
    </div>
  );
}
