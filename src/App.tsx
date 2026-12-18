import { useEffect, useMemo, useState } from 'react';
import { FilterProvider, useFilters } from '@/hooks/useFilters';
import Sidebar, { NAV_ITEMS, type PageId } from '@/components/Sidebar';
import AskCortex from '@/components/AskCortex';
import AskCortexPage from '@/pages/AskCortexPage';
import Overview from '@/pages/Overview';
import OrderBook from '@/pages/OrderBook';
import Fulfillment from '@/pages/Fulfillment';
import ShipmentsInMotion from '@/pages/ShipmentsInMotion';
import Billing from '@/pages/Billing';
import Receivables from '@/pages/Receivables';
import Collections from '@/pages/Collections';
import CashApplication from '@/pages/CashApplication';
import Customers from '@/pages/Customers';
import DataSources from '@/pages/DataSources';
import FieldMapping from '@/pages/FieldMapping';
import SapMetadata from '@/pages/SapMetadata';
import Lineage from '@/pages/Lineage';
import Pipeline3D from '@/pages/Pipeline3D';
import FilterBar from '@/components/FilterBar';
import OntologyModel from '@/ontology/pages/OntologyModel';
import ScenarioStudio from '@/ontology/pages/ScenarioStudio';
import ImpactMap from '@/ontology/pages/ImpactMap';
import Mitigation from '@/ontology/pages/Mitigation';
import ExecuteS4 from '@/ontology/pages/ExecuteS4';
import CortexSense from '@/ontology/pages/CortexSense';
import SenseDrafts from '@/ontology/pages/SenseDrafts';
import SenseAsk from '@/ontology/pages/SenseAsk';
import SnowflakeOntology from '@/ontology/pages/SnowflakeOntology';
import { ONT_PAGE, type PageId as OntPageId } from '@/ontology/nav';
import ASK_TOPICS from '@/ask_topics.json';
import { NATIVE, STATIC, fetchDeliverables, type Deliverable } from '@/lib/api';

// Engine pages are always shown, whatever CONFIG.DELIVERABLES says.
const ENGINE_PAGES = new Set<string>(['ask-cortex', 'overview', 'data-sources', 'field-mapping', 'sap-metadata', 'lineage', 'pipeline-3d']);

// Ontology & scenarios pages, modelled on Finance Enterprise; they navigate with their own ids (ontology/nav.ts).
const ONT_COMPONENTS: Record<string, React.FC<any>> = {
  'ont-model': OntologyModel, 'ont-scenario': ScenarioStudio, 'ont-ripple': ImpactMap, 'ont-mitigation': Mitigation,
  'ont-execute': ExecuteS4, 'ont-sense': CortexSense, 'ont-sense-drafts': SenseDrafts, 'ont-sense-ask': SenseAsk, 'ont-agent': SnowflakeOntology,
};
// Read-only builds: the Native App has no write-back or Business Ontology access; the public site has no Sense context.
// The Cortex Sense pages are a preview that needs no connection, so they show everywhere; Execute writes, so the
// Native App (read-only) hides it.
const ONT_HIDDEN = new Set<string>(NATIVE ? ['ont-execute'] : []);
// Pages the header filters apply to.
const FILTERED = new Set<string>(['overview', 'order-book', 'fulfillment', 'shipments', 'billing', 'receivables', 'collections',
  'cash-application', 'customers']);

// Ask Cortex: per-page topic (server TOPICS in routes/askCortex.ts) + suggested questions.
const ASK: Record<string, { topic: string; suggestions: string[] }> = ASK_TOPICS.pages;

const PAGE_COMPONENTS: Record<PageId, React.FC<{ onNavigate?: (p: PageId) => void }>> = {
  'ask-cortex': AskCortexPage,
  overview: Overview,
  'order-book': OrderBook,
  fulfillment: Fulfillment,
  shipments: ShipmentsInMotion,
  billing: Billing,
  receivables: Receivables,
  collections: Collections,
  'cash-application': CashApplication,
  customers: Customers,
  'data-sources': DataSources,
  'field-mapping': FieldMapping,
  'sap-metadata': SapMetadata,
  lineage: Lineage,
  'pipeline-3d': Pipeline3D,
  ...Object.fromEntries(Object.entries(ONT_COMPONENTS).map(([id, C]) => [id, ({ onNavigate }: { onNavigate?: (p: PageId) => void }) =>
    <C onNavigate={(p: OntPageId) => onNavigate?.((ONT_PAGE[p] ?? p) as PageId)} />])),
} as unknown as Record<PageId, React.FC<{ onNavigate?: (p: PageId) => void }>>;

function AppShell() {
  const [activePage, setActivePage] = useState<PageId>('overview');
  const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
  useEffect(() => { fetchDeliverables().then(setDeliverables); }, []);
  // Pages excluded for this landscape (no row, or no table, means included).
  const excluded = useMemo(() => [
    ...deliverables
      .filter((d) => d.kind === 'page' && !d.included && !ENGINE_PAGES.has(d.componentId) && NAV_ITEMS.some((n) => n.id === d.componentId))
      .map((d) => ({ id: d.componentId as PageId, label: d.label || NAV_ITEMS.find((n) => n.id === d.componentId)!.label, reason: d.reason })),
    ...NAV_ITEMS.filter((n) => ONT_HIDDEN.has(n.id)).map((n) => ({ id: n.id, label: n.label, reason: 'needs the live Snowflake account' })),
  ], [deliverables]);
  useEffect(() => { if (excluded.some((e) => e.id === activePage)) setActivePage('overview'); }, [excluded, activePage]);
  const navItem = NAV_ITEMS.find((n) => n.id === activePage)!;
  const Icon = navItem.icon;
  const PageComponent = PAGE_COMPONENTS[activePage];
  const { dataVersion } = useFilters();
  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar activePage={activePage} onNavigate={setActivePage} excluded={excluded} />
      <main className="ml-64 min-h-screen p-6">
        <div className="mb-6 flex flex-wrap items-center gap-3 pr-[340px]">
          <Icon className="h-6 w-6 text-sf-primary" />
          <h1 className="text-2xl font-bold text-sf-deeper">{navItem.label}</h1>
          {FILTERED.has(activePage) && <div className="ml-auto"><FilterBar /></div>}
        </div>
        {NATIVE && (
          <div className="mb-4 rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-xs text-sky-900">
            Snowflake Native App: live queries over synthetic data bundled in this installation (SAP A = ECC, SAP B = S/4HANA, all non-SAP sources on).
            Ask Cortex runs live. Switching source systems needs the full deployment.
          </div>
        )}
        {STATIC && (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
            Public demo: a read-only snapshot of synthetic data (SAP A = ECC, SAP B = S/4HANA, all non-SAP sources on). Filters show an exact company
            selection, or all/one company with one product family. Cortex answers are pre-generated for the suggested questions.
          </div>
        )}
        {ASK[activePage] && (
          <div className="mb-6">
            <AskCortex key={`${activePage}-${dataVersion}`} topic={ASK[activePage].topic}
              label={`Ask Cortex about ${navItem.label}`} suggestions={ASK[activePage].suggestions} />
          </div>
        )}
        <PageComponent onNavigate={setActivePage} />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <FilterProvider>
      <AppShell />
    </FilterProvider>
  );
}
