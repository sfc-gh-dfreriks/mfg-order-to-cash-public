import { useScenario } from "../hooks/useScenario";
import { money } from "../lib/severity";
import type { FinActionName } from "../lib/api";
import { AskCortex } from "../components/AskCortex";
import { BuiltOn } from "../components/SourceBadge";
import { MetricCard } from "../components/Cards";

const ACTION_TONE: Record<FinActionName, string> = {
  "Set Credit Hold": "bg-rose-100 text-rose-800",
  "Set Delivery Block": "bg-indigo-100 text-indigo-800",
  "Set Billing Block": "bg-emerald-100 text-emerald-800",
  "Raise Dunning Level": "bg-amber-100 text-amber-800",
};

/** The mitigation plan: the governed S/4HANA actions the planner proposes, the cash each protects, and what no action fixes. */
export default function Mitigation({ onNavigate }: { onNavigate?: (p: any) => void }) {
  const { disruption, result, plan } = useScenario();
  if (!result || !plan) return <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Run a scenario in Scenario Studio first.</div>;
  const t = plan.totals;
  const counts = plan.actions.reduce<Record<string, number>>((m, a) => ({ ...m, [a.action]: (m[a.action] ?? 0) + 1 }), {});

  return (
    <div className="space-y-4">
      <BuiltOn walks="Every proposal is one of the governed Action nodes (Set Credit Hold, Set Delivery Block, Set Billing Block, Raise Dunning Level), parameterised from the data the ontology binds: SCN_CUSTOMER for credit and dunning, SCN_PLANT_CUSTOMER for open lines per plant, SCN_UNBILLED for deliveries without proof of delivery." />
      <div className="grid gap-3 md:grid-cols-4">
        <MetricCard label="Cash at risk" value={money(t.exposureUsd)} sub={result.shock.label ?? result.shock.kind} />
        <MetricCard label="Protected" value={`${t.protectedPct}%`} sub={money(t.protectedUsd)} accent="from-emerald-50 to-green-50 border-emerald-200" />
        <MetricCard label="Residual" value={money(t.residualUsd)} sub="no S/4 action covers it" accent={t.residualUsd > 0 ? "from-red-50 to-rose-50 border-red-200" : undefined} />
        <MetricCard label="S/4HANA actions" value={t.actions} sub={Object.entries(counts).map(([k, v]) => `${v} ${k.split(" ").slice(-2).join(" ").toLowerCase()}`).join(" · ") || "none"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-md">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-800">Proposed actions</h3>
            {onNavigate && plan.actions.length > 0 && (
              <button onClick={() => onNavigate("execute")} className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700">
                Execute in S/4HANA →
              </button>
            )}
          </div>
          {plan.actions.length === 0 && <p className="text-xs text-slate-500">No governed lever applies to this shock.</p>}
          <table className="w-full text-xs">
            <thead className="text-left text-slate-500"><tr><th className="py-1">Action</th><th>Object</th><th>Change</th><th className="text-right">Amount</th><th className="text-right">Protects</th></tr></thead>
            <tbody>
              {plan.actions.map((a, i) => (
                <tr key={i} className="border-t border-slate-100 align-top">
                  <td className="py-1.5"><span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${ACTION_TONE[a.action]}`}>{a.action}</span></td>
                  <td className="font-mono text-[11px] text-slate-700">{a.object_key}</td>
                  <td className="text-slate-700">{a.after}<div className="text-[11px] text-slate-500">{a.why}</div></td>
                  <td className="text-right">{money(a.amount_usd)}</td>
                  <td className="text-right text-emerald-700">{a.protectsUsd ? money(a.protectsUsd) : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="space-y-3">
          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-md">
            <h3 className="mb-2 text-sm font-semibold text-slate-800">Steps</h3>
            <ol className="list-decimal space-y-1 pl-4 text-xs text-slate-700">{plan.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          </div>
          {plan.unmitigable.length > 0 && (
            <div className="rounded-xl border border-red-200 bg-red-50/50 p-4 shadow-md">
              <h3 className="mb-2 text-sm font-semibold text-red-800">Not fixed by an S/4 action</h3>
              {plan.unmitigable.map((u) => (
                <div key={u.what} className="mb-2 text-xs"><b className="text-slate-800">{u.what}{u.amountUsd ? `: ${money(u.amountUsd)}` : ""}</b>
                  <div className="text-slate-600">{u.why}</div></div>
              ))}
            </div>
          )}
          <ul className="list-disc space-y-0.5 pl-4 text-[11px] text-slate-500">{plan.caveats.map((c) => <li key={c}>{c}</li>)}</ul>
          {disruption && <AskCortex topic="mitigation" args={{ disruption }} label="Ask Cortex about the plan"
            suggestions={["Which action protects the most cash, and why?", "What stays exposed and what would close it?"]} />}
        </div>
      </div>
    </div>
  );
}
