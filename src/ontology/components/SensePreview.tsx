import { ArrowRight, BookOpen, Database, GitPullRequest, Network, Search, ShieldCheck, Sparkles, Table2 } from "lucide-react";
import type { ReactNode } from "react";
import { SENSE_PREVIEW } from "./senseConfig";

interface Preview {
  domain: string; contextName: string; contextFqn: string; semanticView: string;
  scope: ReadonlyArray<{ kind: string; pattern: string; why: string }>;
  questions: readonly string[]; ungoverned: readonly string[];
}
const P: Preview = SENSE_PREVIEW;

// Cortex Sense preview, shared by every ontology use case (the use case's names are in ./senseConfig.ts, from
// ontology/domain.yml). This demo's data is static, so no Cortex Sense context is built for it: the three Sense pages
// explain what one would do for this domain, with the scope it would read and the questions it would ground. Same
// view live, in the Native App and on the public site; nothing here reads or writes Snowflake.

export type SenseTab = "overview" | "drafts" | "ask";

function Box({ title, subtitle, children, className = "" }: { title: string; subtitle?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-lg border border-gray-200 bg-white p-4 ${className}`}>
      <h2 className="text-sm font-bold text-slate-800">{title}</h2>
      {subtitle && <p className="mb-3 text-xs text-slate-500">{subtitle}</p>}
      {children}
    </section>
  );
}

function Banner() {
  return (
    <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
      <div className="flex items-center gap-2 font-semibold"><Sparkles size={16} /> Cortex Sense: preview</div>
      <p className="mt-1 text-xs">
        This demo runs on static synthetic data, so no Cortex Sense context is built for it. These pages show what Cortex Sense
        does for the {P.domain} domain: what it would read, what it gives agents, and how it feeds the governed ontology.
        On a customer's live data, it is set up once with the context builder in Cortex Code and refreshes as the data and its
        use change.
      </p>
    </div>
  );
}

function Tabs({ tab, onTab }: { tab: SenseTab; onTab: (t: SenseTab) => void }) {
  const items: Array<[SenseTab, string]> = [["overview", "What Sense does"], ["drafts", "Sense → Ontology"], ["ask", "Ask with Sense"]];
  return (
    <div className="flex gap-1 text-xs">
      {items.map(([id, label]) => (
        <button key={id} onClick={() => onTab(id)}
          className={`rounded-md px-3 py-1.5 ${tab === id ? "bg-slate-800 text-white" : "border border-gray-200 text-slate-600 hover:bg-slate-50"}`}>{label}</button>
      ))}
    </div>
  );
}

function Overview({ onTab }: { onTab: (t: SenseTab) => void }) {
  return (
    <>
      <div className="grid gap-5 lg:grid-cols-2">
        <Box title="Two layers, one meaning" subtitle="How Cortex Sense and the Business Ontology divide the work">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-md bg-slate-50 p-3">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800"><Network size={14} /> Business Ontology</div>
              <p className="mt-1 text-xs text-slate-600">Owns meaning: the governed concepts, metrics, relationships, representations and Action nodes of
                the {P.domain} domain that the Ontology & scenarios pages walk. Stewards approve every change.</p>
            </div>
            <div className="rounded-md bg-sky-50 p-3">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800"><Sparkles size={14} /> Cortex Sense</div>
              <p className="mt-1 text-xs text-slate-600">Owns sources and retrieval: it indexes the tables, views and semantic view below, learns how people
                query them, hands agents grounded context, and proposes new meaning back to the ontology as drafts.</p>
            </div>
          </div>
        </Box>
        <Box title="What an agent gains" subtitle="Compared with a semantic view alone">
          <ul className="space-y-2 text-xs text-slate-600">
            <li className="flex gap-2"><BookOpen size={14} className="mt-0.5 shrink-0 text-sky-600" />
              <span><b className="text-slate-800">Definitions it can cite.</b> Each concept's governed definition, synonyms and formula, instead of guessing from column names.</span></li>
            <li className="flex gap-2"><Table2 size={14} className="mt-0.5 shrink-0 text-sky-600" />
              <span><b className="text-slate-800">The right table and join.</b> Which view represents a concept, its columns and rules, and the joins people actually write.</span></li>
            <li className="flex gap-2"><ShieldCheck size={14} className="mt-0.5 shrink-0 text-sky-600" />
              <span><b className="text-slate-800">Corrections that stick.</b> Feedback such as "always exclude test rows" is applied to every later answer.</span></li>
          </ul>
        </Box>
      </div>
      <Box title="What it would read for this domain" subtitle={`Context ${P.contextFqn}, managed by the ${P.domain} domain`}>
        <table className="w-full text-xs">
          <thead className="text-left text-slate-500"><tr><th className="py-1">Source</th><th>Scope</th><th>Why</th></tr></thead>
          <tbody>
            {P.scope.map((s) => (
              <tr key={s.pattern} className="border-t border-gray-100">
                <td className="py-1.5">{s.kind}</td><td className="font-mono">{s.pattern}</td><td className="text-slate-600">{s.why}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <button onClick={() => onTab("drafts")} className="rounded-md border border-gray-200 px-3 py-1.5 hover:bg-slate-50">How it feeds the ontology →</button>
          <button onClick={() => onTab("ask")} className="rounded-md border border-gray-200 px-3 py-1.5 hover:bg-slate-50">What it grounds →</button>
        </div>
      </Box>
      <Box title="Turning it on" subtitle="For a deployment on live data">
        <ol className="list-decimal space-y-1 pl-4 text-xs text-slate-600">
          <li>In Cortex Code, run <code className="rounded bg-slate-100 px-1">$context-builder</code> and name the context {P.contextName}, managed by the {P.domain} domain.</li>
          <li>Approve the scope above (it is generated from this use case's ontology spec), the notification recipients and the description.</li>
          <li>Start the build. It is paid and runs in the background; the context then refreshes on its own schedule.</li>
          <li>Connect the context to the analyst agent, and review the drafts it files in the {P.domain} domain.</li>
        </ol>
      </Box>
    </>
  );
}

function Drafts() {
  const steps: Array<[ReactNode, string, string]> = [
    [<Database size={16} />, "Index", "Sense reads the sources in scope, their comments and the queries people run on them."],
    [<Search size={16} />, "Find", "It spots meaning the ontology does not hold yet: a table with no concept, a join no relationship covers, a synonym people use."],
    [<GitPullRequest size={16} />, "Draft", `It files each finding as a draft in the ${P.domain} domain, with the evidence it came from.`],
    [<ShieldCheck size={16} />, "Approve", "A steward approves, edits or rejects each draft. Only approved meaning reaches agents and these pages."],
  ];
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(([icon, t, body], i) => (
          <div key={t} className="rounded-lg border border-gray-200 bg-white p-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">{icon} {i + 1}. {t}</div>
            <p className="mt-1 text-xs text-slate-600">{body}</p>
          </div>
        ))}
      </div>
      <Box title="Where Sense would start here" subtitle="Consumption-layer marts this use case builds that no governed concept represents yet: the first candidates for concept drafts">
        {P.ungoverned.length === 0 ? <p className="text-xs text-slate-500">Every consumption-layer mart is already represented by a governed concept.</p> : (
          <div className="flex flex-wrap gap-1.5">
            {P.ungoverned.map((m) => <span key={m} className="rounded-md bg-amber-50 px-2 py-1 font-mono text-[11px] text-amber-800">{m}</span>)}
          </div>
        )}
        <p className="mt-3 text-[11px] text-slate-400">Read from this use case's build and its ontology spec. Which drafts a build files depends on the live data and how it is queried.</p>
      </Box>
    </>
  );
}

function Ask({ onNavigate }: { onNavigate?: (p: any) => void }) {
  const kinds: Array<[ReactNode, string, string]> = [
    [<Table2 size={14} />, "Tables", "the view that holds the answer, its columns and the rules that apply"],
    [<Network size={14} />, "Ontology concepts", `the governed ${P.domain} definitions and relationships involved`],
    [<Database size={14} />, "Semantic view", `the ${P.semanticView} metrics and dimensions to use`],
    [<Search size={14} />, "Query patterns", "how people have answered similar questions before"],
  ];
  return (
    <>
      <Box title="Questions it would ground" subtitle="Sense hands an agent the context for a question, not the answer: the agent then writes and runs the query">
        <ul className="space-y-1.5 text-sm">
          {P.questions.map((q) => <li key={q} className="flex gap-2 text-slate-700"><ArrowRight size={14} className="mt-1 shrink-0 text-sky-600" /> {q}</li>)}
        </ul>
      </Box>
      <Box title="What comes back for each" subtitle="The four kinds of grounding document a lookup returns">
        <div className="grid gap-3 sm:grid-cols-2">
          {kinds.map(([icon, t, body]) => (
            <div key={t} className="rounded-md bg-slate-50 p-3 text-xs text-slate-600">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800">{icon} {t}</div>
              <p className="mt-1">{body}</p>
            </div>
          ))}
        </div>
        {onNavigate && (
          <p className="mt-3 text-xs text-slate-500">To see governed answers in this demo, open the{" "}
            <button onClick={() => onNavigate("snowflake")} className="text-sky-700 hover:underline">Ontology Agent</button> page: the agent
            there searches the Business Ontology directly.</p>
        )}
      </Box>
    </>
  );
}

export function SensePreview({ tab, onNavigate }: { tab: SenseTab; onNavigate?: (p: any) => void }) {
  const go = (t: SenseTab) => onNavigate?.(t === "overview" ? "sense" : t === "drafts" ? "sense-drafts" : "sense-ask");
  return (
    <div className="space-y-5">
      <Banner />
      <Tabs tab={tab} onTab={go} />
      {tab === "overview" && <Overview onTab={go} />}
      {tab === "drafts" && <Drafts />}
      {tab === "ask" && <Ask onNavigate={onNavigate} />}
    </div>
  );
}
