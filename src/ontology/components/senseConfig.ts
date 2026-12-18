// Generated from ontology/domain.yml and profile.yml. Do not edit: change the spec and regenerate.
export const SENSE_PREVIEW = {
  "domain": "Orders to Cash",
  "contextName": "ORDERS_TO_CASH",
  "contextFqn": "MFG_ORDER_TO_CASH.PUBLIC.ORDERS_TO_CASH",
  "semanticView": "ORDER_TO_CASH",
  "scope": [
    {
      "kind": "Ontology views",
      "pattern": "MFG_ORDER_TO_CASH.ONTOLOGY.*",
      "why": "the entity views and scenario inputs the governed concepts are bound to"
    },
    {
      "kind": "Consumption layer",
      "pattern": "MFG_ORDER_TO_CASH.GOLD.*",
      "why": "the marts every page and metric is built on"
    },
    {
      "kind": "Write-back",
      "pattern": "MFG_ORDER_TO_CASH.S4_WRITEBACK.*",
      "why": "the simulated S/4HANA tables the governed actions change"
    },
    {
      "kind": "Semantic view",
      "pattern": "MFG_ORDER_TO_CASH.SEMANTIC.ORDER_TO_CASH",
      "why": "governed metrics and dimensions, with verified queries"
    },
    {
      "kind": "Query history",
      "pattern": "MFG_ORDER_TO_CASH.*",
      "why": "how people actually query and join these objects"
    }
  ],
  "questions": [
    "Which customers are overdue enough for the next dunning level and have no open dispute?",
    "Which delivered orders are not billed yet, and which of them have no proof of delivery?",
    "Which customers are past due at more than one company code?"
  ],
  "ungoverned": [
    "FCT_CASH_APPLICATION",
    "FCT_QUOTE",
    "FCT_SHIPMENT_TRACKING",
    "FCT_STOCK_TRANSFER",
    "MART_O2C_MONTHLY"
  ]
} as const;
