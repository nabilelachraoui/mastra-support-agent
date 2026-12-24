import { Mastra } from '@mastra/core/mastra';
import { LibSQLStore } from '@mastra/libsql';
import { DuckDBStore } from '@mastra/duckdb';
import { MastraCompositeStore } from '@mastra/core/storage';
import {
  MastraStorageExporter,
  MastraPlatformExporter,
  Observability,
  SensitiveDataFilter,
} from '@mastra/observability';
import { agent } from './agents/agent';
import { supportAgent } from './agents/support-agent';
import { checkerAgent, draftAgent } from './agents/approval-agents';
import { approvalWorkflow } from './workflows/approval-workflow';
import { ragAgent } from './agents/rag-agent';
import { coachAgent } from './agents/coach-agent';
import { multiuserCoach } from './agents/multiuser-coach';
import { graphAgent } from './agents/graph-agent';
import { githubAgent } from './agents/github-agent';
import { startScheduleTool, stopScheduleTool } from './tools/schedule-tools';

export const mastra = new Mastra({
  bundler: {
    externals: ['@duckdb/node-bindings', 'pg'],
  },
  agents: { agent, supportAgent, draftAgent, checkerAgent, ragAgent, coachAgent, multiuserCoach, graphAgent, githubAgent },
  workflows: { approvalWorkflow },
  tools: { startScheduleTool, stopScheduleTool },
  storage: new MastraCompositeStore({
    id: 'composite-storage',
    default: new LibSQLStore({
      id: 'mastra-storage',
      url: process.env.TURSO_DATABASE_URL || 'file:./mastra.db',
      authToken: process.env.TURSO_AUTH_TOKEN || undefined,
    }),
    domains: {
      observability: await new DuckDBStore().getStore('observability'),
    },
  }),
  observability: new Observability({
    configs: {
      default: {
        serviceName: 'mastra',
        exporters: [new MastraStorageExporter(), new MastraPlatformExporter()],
        spanOutputProcessors: [new SensitiveDataFilter()],
      },
    },
  }),
});
