// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  hydrateCatalog,
  hydrateCatalogTimeSliced,
} from '../data/catalogHydration';
import {
  createCatalogWorkerHandler,
  formatReposAsJson,
  type WorkerInboundMessage,
  type WorkerOutboundMessage,
} from '../data/catalogWorker';
import { createFacetCounts } from '../data/facets';
import { fieldOverlap, pairExamples } from '../data/fieldOverlap';
import { resolveInsightsAnalytics } from '../data/insightsAnalytics';
import { fetchCatalogData, fetchFullCatalogData } from '../data/loadCatalog';
import { DEFAULT_FILTERS, exportReposAsCsv, filterAndSortRepos, findSimilarRepos } from '../data/searchEngine';
import type { CatalogMeta } from '../types/catalog';

function makeFixture(count: number) {
  const meta: CatalogMeta = {
    v: 2,
    generated_at: '2026-01-01T00:00:00Z',
    next_scheduled_sync: '2026-01-08T00:00:00Z',
    run_mode: 'full',
    total_repos: count,
    total_candidates_scanned: count,
    filtered_out_count: 0,
    weekly_new_count: 1,
    weekly_rising_count: 1,
    niche_gems_count: 1,
    domains: [
      {
        id: 'algebra',
        name_zh: '代数',
        name_en: 'Algebra',
        desc_zh: '代数',
        desc_en: 'Algebra',
        icon: 'cpu',
        count,
        subcategories: [{ id: 'alg-sub', name_zh: '群论', name_en: 'Group Theory', count }],
      },
      {
        id: 'optimization',
        name_zh: '优化',
        name_en: 'Optimization',
        desc_zh: '优化',
        desc_en: 'Optimization',
        icon: 'cpu',
        count: Math.floor(count / 2),
        subcategories: [{ id: 'opt-sub', name_zh: '凸优化', name_en: 'Convex Optimization', count: Math.floor(count / 2) }],
      },
    ],
    platforms: [{ id: 'github', name_zh: 'GitHub', name_en: 'GitHub', count }],
    languages: [{ name: 'Python', count }],
    licenses: [{ name: 'MIT', count }],
    sources: ['github_search'],
    channel_stats: { github_search: count },
  };
  const rows = Array.from({ length: count }, (_, i) => [
    `org/math-repo-${i}`,
    i % 10 === 0 ? `矩阵求解器 ${i}` : `Linear algebra package ${i}`,
    1000 - i,
    20 + i,
    0,
    0,
    5 + i,
    '2025-02-14',
    0,
    0,
    i % 2 === 0 ? 3 : 1,
    [0],
    1,
    ['algebra', 'matrix'],
    'https://example.org',
    'v1.0.0',
    3,
    80 - (i % 20),
    0,
    `https://github.com/org/math-repo-${i}`,
    '',
  ]);
  return { meta, raw: { v: 2, fields: new Array(21).fill('f'), rows }, descZhMap: { 'org/math-repo-0': '核心矩阵库' } };
}

describe('worker-resident catalog & fallback hydration', () => {
  const originalWorker = globalThis.Worker;
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.Worker = originalWorker;
    globalThis.fetch = originalFetch;
    document.documentElement.removeAttribute('data-offline-catalog');
    document.querySelectorAll('script[id^="offline-"]').forEach((el) => el.remove());
  });

  it('produces identical LoadedCatalog from hydrateCatalog and hydrateCatalogTimeSliced', async () => {
    const { meta, raw, descZhMap } = makeFixture(1650);
    const sync = hydrateCatalog(meta, raw, descZhMap);
    const sliced = await hydrateCatalogTimeSliced(meta, raw, descZhMap);

    expect(sliced.repos).toEqual(sync.repos);
    expect(sliced.repoByNameLower.size).toBe(sync.repoByNameLower.size);
    expect(sliced.repoByNameLower.get('org/math-repo-0')).toEqual(sync.repoByNameLower.get('org/math-repo-0'));
    expect(Array.from(sliced.textChunk)).toEqual(Array.from(sync.textChunk));
    expect(Array.from(sliced.textSlot)).toEqual(Array.from(sync.textSlot));
    expect(sliced.searchText.length).toBe(sync.searchText.length);
    for (let i = 0; i < sync.searchText.length; i++) {
      expect(sliced.searchText[i].text).toBe(sync.searchText[i].text);
      expect(sliced.searchText[i].wide).toBe(sync.searchText[i].wide);
      expect(Array.from(sliced.searchText[i].ids)).toEqual(Array.from(sync.searchText[i].ids));
      expect(Array.from(sliced.searchText[i].starts)).toEqual(Array.from(sync.searchText[i].starts));
      expect(Array.from(sliced.searchText[i].trigrams!)).toEqual(Array.from(sync.searchText[i].trigrams!));
    }
  });

  it('keeps catalog resident in Worker, posts zero bulk row batches on startup, and matches sync RPC parity', async () => {
    const { meta, raw, descZhMap } = makeFixture(40);
    const syncCatalog = hydrateCatalog(meta, structuredClone(raw), descZhMap);
    const terminateSpy = vi.fn();
    const startupMessages: WorkerOutboundMessage[] = [];

    class ResidentMockWorker {
      onmessage: ((e: MessageEvent<WorkerOutboundMessage>) => void) | null = null;
      onerror: ((e: ErrorEvent) => void) | null = null;
      onmessageerror: (() => void) | null = null;
      terminate = terminateSpy;
      private handler = createCatalogWorkerHandler(
        (msg) => {
          if (msg.type === 'ready' || (msg as { type: string }).type === 'rows') {
            startupMessages.push(msg);
          }
          queueMicrotask(() => {
            this.onmessage?.({ data: structuredClone(msg) } as MessageEvent<WorkerOutboundMessage>);
          });
        },
        async () => structuredClone(raw),
      );
      postMessage(msg: WorkerInboundMessage) {
        this.handler(structuredClone(msg));
      }
    }

    globalThis.Worker = ResidentMockWorker as unknown as typeof Worker;
    const controller = new AbortController();
    const loaded = await fetchFullCatalogData(meta, descZhMap, controller.signal);

    // Regression check: zero bulk rows batches on startup, no full repos/repoByNameLower on main thread
    expect(startupMessages.map((m) => m.type)).toEqual(['ready']);
    expect(loaded.repos).toEqual([]);
    expect(loaded.repoByNameLower.size).toBe(0);
    expect(loaded.workerClient).toBeDefined();
    expect(terminateSpy).not.toHaveBeenCalled();

    const client = loaded.workerClient!;

    // 1. query + pagination + facets + topHits parity
    const queryFilters = { ...DEFAULT_FILTERS, q: '矩阵' };
    const syncCounts = createFacetCounts(syncCatalog);
    const syncFiltered = filterAndSortRepos(syncCatalog, queryFilters, syncCounts);
    const workerQuery = await client.query(queryFilters, 1, 2, true);
    expect(workerQuery.totalCount).toBe(syncFiltered.length);
    expect(workerQuery.pageSlice).toEqual(syncFiltered.slice(0, 2));
    expect(workerQuery.topHits).toEqual(syncFiltered.slice(0, 3));
    expect(workerQuery.counts).not.toBeNull();
    expect(Array.from(workerQuery.counts!.extra)).toEqual(Array.from(syncCounts.extra));
    expect(Array.from(workerQuery.counts!.domains)).toEqual(Array.from(syncCounts.domains));
    expect(Array.from(workerQuery.counts!.subs)).toEqual(Array.from(syncCounts.subs));
    expect(workerQuery.counts!.subTotal).toBe(syncCounts.subTotal);
    expect(Array.from(workerQuery.counts!.platforms)).toEqual(Array.from(syncCounts.platforms));
    expect(Array.from(workerQuery.counts!.languages)).toEqual(Array.from(syncCounts.languages));
    expect(Array.from(workerQuery.counts!.licenses)).toEqual(Array.from(syncCounts.licenses));
    expect(Array.from(workerQuery.counts!.sources)).toEqual(Array.from(syncCounts.sources));
    expect(workerQuery.counts!.preset).toEqual(syncCounts.preset);
    expect(workerQuery.counts!.stars).toEqual(syncCounts.stars);
    expect(workerQuery.counts!.freshness).toEqual(syncCounts.freshness);

    const workerPage2 = await client.query(queryFilters, 2, 2, true);
    expect(workerPage2.pageSlice).toEqual(syncFiltered.slice(2, 4));

    // 2. lookupByNames parity
    const lookedUp = await client.lookupByNames(['ORG/MATH-REPO-0', 'org/math-repo-5', 'org/missing']);
    expect(lookedUp['org/math-repo-0']).toEqual(syncCatalog.repoByNameLower.get('org/math-repo-0'));
    expect(lookedUp['org/math-repo-5']).toEqual(syncCatalog.repoByNameLower.get('org/math-repo-5'));
    expect(lookedUp['org/missing']).toBeUndefined();

    // 3. similar parity
    const target = syncCatalog.repos[0];
    const workerSimilar = await client.findSimilar(target.fullNameLower, 6);
    expect(workerSimilar).toEqual(findSimilarRepos(syncCatalog, target, 6));

    // 4. overlap & pairExamples parity
    const allFiltered = filterAndSortRepos(syncCatalog, DEFAULT_FILTERS);
    const syncOverlap = fieldOverlap(allFiltered, meta.domains.length);
    const workerOverlap = await client.overlap(DEFAULT_FILTERS);
    expect(workerOverlap.totalCount).toBe(allFiltered.length);
    expect(workerOverlap.data.multi).toBe(syncOverlap.multi);
    expect(workerOverlap.data.peak).toBe(syncOverlap.peak);
    expect(workerOverlap.data.strongest).toEqual(syncOverlap.strongest);
    expect(workerOverlap.data.counts.map((row) => Array.from(row))).toEqual(
      syncOverlap.counts.map((row) => Array.from(row)),
    );

    const workerExamples = await client.pairExamples(DEFAULT_FILTERS, 0, 1);
    expect(workerExamples).toEqual(pairExamples(allFiltered, 0, 1));

    // 5. export CSV & JSON parity
    const workerCsv = await client.exportMatches(queryFilters, 10, 'csv');
    expect(workerCsv.totalCount).toBe(syncFiltered.length);
    expect(workerCsv.count).toBe(Math.min(10, syncFiltered.length));
    expect(workerCsv.content).toBe(exportReposAsCsv(syncCatalog, syncFiltered.slice(0, 10)));

    const workerJson = await client.exportMatches(queryFilters, 10, 'json');
    expect(workerJson.content).toBe(formatReposAsJson(syncCatalog, syncFiltered.slice(0, 10)));

    // 6. analytics parity (when meta.insights is absent)
    const workerAnalytics = await client.analytics();
    expect(workerAnalytics).toEqual(resolveInsightsAnalytics(syncCatalog.meta, syncCatalog.repos));

    // 7. AbortSignal after ready terminates resident worker cleanly
    controller.abort();
    expect(terminateSpy).toHaveBeenCalledTimes(1);
    await expect(client.query(DEFAULT_FILTERS, 1, 10)).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('correlates out-of-order RPC responses by monotonic requestId', async () => {
    const { meta, raw, descZhMap } = makeFixture(20);
    const deferred: Array<() => void> = [];

    class OutOfOrderWorker {
      onmessage: ((e: MessageEvent<WorkerOutboundMessage>) => void) | null = null;
      onerror: ((e: ErrorEvent) => void) | null = null;
      onmessageerror: (() => void) | null = null;
      terminate = vi.fn();
      private handler = createCatalogWorkerHandler(
        (msg) => {
          const deliver = () => {
            this.onmessage?.({ data: structuredClone(msg) } as MessageEvent<WorkerOutboundMessage>);
          };
          if (msg.type === 'query-result') {
            deferred.push(deliver);
          } else {
            queueMicrotask(deliver);
          }
        },
        async () => structuredClone(raw),
      );
      postMessage(msg: WorkerInboundMessage) {
        this.handler(structuredClone(msg));
      }
    }

    globalThis.Worker = OutOfOrderWorker as unknown as typeof Worker;
    const loaded = await fetchFullCatalogData(meta, descZhMap);
    const client = loaded.workerClient!;

    const p1 = client.query({ ...DEFAULT_FILTERS, q: 'math-repo-0' }, 1, 5);
    const p2 = client.query({ ...DEFAULT_FILTERS, q: 'Linear' }, 1, 5);

    expect(deferred).toHaveLength(2);
    // Deliver second response before first response
    deferred[1]();
    deferred[0]();

    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1.totalCount).toBe(1);
    expect(r2.totalCount).toBe(18);
    client.dispose();
  });

  it('terminates the active worker and rejects with AbortError on AbortController.abort() before ready', async () => {
    const { meta, descZhMap } = makeFixture(10);
    const terminateSpy = vi.fn();

    class HangingWorker {
      onmessage: ((e: MessageEvent<WorkerOutboundMessage>) => void) | null = null;
      onerror: ((e: ErrorEvent) => void) | null = null;
      onmessageerror: (() => void) | null = null;
      terminate = terminateSpy;
      postMessage() {
        // intentionally never completes
      }
    }

    globalThis.Worker = HangingWorker as unknown as typeof Worker;
    const controller = new AbortController();
    const promise = fetchFullCatalogData(meta, descZhMap, controller.signal);
    controller.abort();

    await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
    expect(terminateSpy).toHaveBeenCalledTimes(1);
  });

  it('bypasses Worker and reads embedded JSON when data-offline-catalog is set', async () => {
    const { meta, raw, descZhMap } = makeFixture(12);
    const workerCtorSpy = vi.fn();
    globalThis.Worker = workerCtorSpy as unknown as typeof Worker;
    globalThis.fetch = vi.fn(() => {
      throw new Error('Network fetch must not run in offline mode');
    }) as unknown as typeof fetch;

    document.documentElement.setAttribute('data-offline-catalog', '');
    for (const [id, payload] of [
      ['offline-meta.json', meta],
      ['offline-repos.json', raw],
      ['offline-desc_zh.json', descZhMap],
    ] as const) {
      const node = document.createElement('script');
      node.type = 'application/json';
      node.id = id;
      node.textContent = JSON.stringify(payload);
      document.body.appendChild(node);
    }

    const { catalog } = await fetchCatalogData();
    expect(workerCtorSpy).not.toHaveBeenCalled();
    expect(catalog.workerClient).toBeUndefined();
    expect(catalog.repos.length).toBe(12);
    expect(catalog.repoByNameLower.get('org/math-repo-0')?.fullName).toBe('org/math-repo-0');
  });
});
