import {
  buildSearchChunksWithStorage,
  hydrateRow,
  prepareHydrationContext,
  type CatalogMetaTables,
  type LoadedCatalog,
  type RawReposJson,
} from './catalogHydration';
import { createFacetCounts, type FacetCounts } from './facets';
import { fieldOverlap, pairExamples } from './fieldOverlap';
import { resolveInsightsAnalytics } from './insightsAnalytics';
import { safeHttpUrl } from './safeUrl';
import { exportReposAsCsv, filterAndSortRepos, findSimilarRepos } from './searchEngine';
import type { CatalogMeta, FilterState, InsightsAnalytics, RepoRecord } from '../types/catalog';

export type FieldOverlapData = ReturnType<typeof fieldOverlap>;

export type WorkerInboundMessage =
  | { type: 'fetch'; url: string; retries?: number }
  | { type: 'hydrate'; meta: CatalogMeta; descZhMap: Record<string, string> }
  | { type: 'query'; requestId: number; filters: FilterState; page: number; pageSize: number; includeCounts?: boolean }
  | { type: 'lookupByNames'; requestId: number; names: string[] }
  | { type: 'similar'; requestId: number; fullNameLower: string; limit: number }
  | { type: 'overlap'; requestId: number; filters: FilterState }
  | { type: 'pairExamples'; requestId: number; filters: FilterState; a: number; b: number }
  | { type: 'export'; requestId: number; filters: FilterState; limit: number; format: 'csv' | 'json' }
  | { type: 'analytics'; requestId: number };

export type WorkerOutboundMessage =
  | { type: 'ready'; totalRows: number; tables: CatalogMetaTables }
  | {
      type: 'query-result';
      requestId: number;
      totalCount: number;
      pageSlice: RepoRecord[];
      topHits: RepoRecord[];
      counts: FacetCounts | null;
    }
  | { type: 'lookupByNames-result'; requestId: number; repos: Record<string, RepoRecord> }
  | { type: 'similar-result'; requestId: number; repos: RepoRecord[] }
  | { type: 'overlap-result'; requestId: number; data: FieldOverlapData; totalCount: number }
  | { type: 'pairExamples-result'; requestId: number; examples: RepoRecord[] }
  | { type: 'export-result'; requestId: number; totalCount: number; count: number; content: string }
  | { type: 'analytics-result'; requestId: number; analytics: InsightsAnalytics }
  | { type: 'error'; requestId?: number; message: string };

interface WorkerScope {
  postMessage(message: WorkerOutboundMessage, transfer?: Transferable[]): void;
  onmessage: ((event: MessageEvent<WorkerInboundMessage>) => void) | null;
}

export function formatReposAsJson(catalog: LoadedCatalog, repos: RepoRecord[]): string {
  const payload = repos.map((r) => ({
    full_name: r.fullName,
    platform: r.platformId,
    url: safeHttpUrl(r.url),
    metric: r.metric,
    stars: r.metric === 'stars' ? r.stars : null,
    citations: r.metric === 'citations' ? r.stars : null,
    likes: r.metric === 'likes' ? r.stars : null,
    forks: r.forks,
    language: r.language,
    license: r.license,
    release_tag: r.releaseTag,
    install_cmd: r.installCmd,
    pushed_days_ago: r.pushedDays,
    description: r.desc,
    description_zh: catalog.descZhMap[r.fullNameLower] || '',
    primary_domain: catalog.domainIdByIdx[r.primaryDomIdx],
    sources: catalog.meta.sources.filter((_, i) => (r.srcMask & (1 << i)) !== 0),
    topics: r.topics,
  }));
  return JSON.stringify(payload, null, 2);
}

async function defaultFetchJsonWithRetry(url: string, retries = 2): Promise<RawReposJson> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} (${url})`);
      }
      const text = await res.text();
      return JSON.parse(text) as RawReposJson;
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        const delayMs = 250 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

function filterCacheKey(f: FilterState): string {
  return JSON.stringify([
    f.q,
    f.domain,
    f.sub,
    f.platform,
    f.preset,
    f.lang,
    f.stars,
    f.freshness,
    f.hideArchived,
    f.source,
    f.license,
    f.sort,
  ]);
}

export function createCatalogWorkerHandler(
  postMessage: (message: WorkerOutboundMessage, transfer?: Transferable[]) => void,
  fetchJson: (url: string, retries?: number) => Promise<RawReposJson> = defaultFetchJsonWithRetry,
) {
  let rawPromise: Promise<RawReposJson> | null = null;
  let hydrateConfig: { meta: CatalogMeta; descZhMap: Record<string, string> } | null = null;
  let startedHydration = false;
  let catalog: LoadedCatalog | null = null;
  let lastFilterCache: { key: string; filtered: RepoRecord[]; counts: FacetCounts | null } | null = null;

  function getFiltered(filters: FilterState, includeCounts = false) {
    if (!catalog) {
      throw new Error('Catalog is not ready in worker');
    }
    const key = filterCacheKey(filters);
    if (lastFilterCache && lastFilterCache.key === key && (!includeCounts || lastFilterCache.counts !== null)) {
      return lastFilterCache;
    }
    const counts = includeCounts ? createFacetCounts(catalog) : null;
    const filtered = filterAndSortRepos(catalog, filters, counts ?? undefined);
    lastFilterCache = { key, filtered, counts };
    return lastFilterCache;
  }

  async function runHydration() {
    if (startedHydration || !rawPromise || !hydrateConfig) return;
    startedHydration = true;
    try {
      const raw = await rawPromise;
      rawPromise = null;
      const { meta, descZhMap } = hydrateConfig;
      hydrateConfig = null;

      if (!raw || raw.v !== meta.v || !Array.isArray(raw.rows) || raw.rows.length !== meta.total_repos) {
        throw new Error('Catalog metadata and repository rows do not match');
      }

      const totalRows = raw.rows.length;
      const ctx = prepareHydrationContext(
        meta,
        totalRows,
        descZhMap,
        Array.isArray(raw.topicsVocab) ? raw.topicsVocab : null,
      );

      const recordText: string[] = new Array(totalRows);
      const repos: RepoRecord[] = new Array(totalRows);
      const repoByNameLower = new Map<string, RepoRecord>();
      for (let i = 0; i < totalRows; i++) {
        const r = hydrateRow(ctx, raw.rows[i], i, recordText);
        repos[i] = r;
        repoByNameLower.set(r.fullNameLower, r);
        // Release raw row references immediately to bound peak worker memory
        raw.rows[i] = null as unknown as any[];
      }
      raw.rows.length = 0;

      const { chunks, textChunk, textSlot } = buildSearchChunksWithStorage(recordText);
      recordText.length = 0;

      catalog = {
        meta,
        repos,
        repoByNameLower,
        descZhMap,
        ...ctx.tables,
        searchText: chunks,
        textChunk,
        textSlot,
      };
      lastFilterCache = null;

      postMessage({ type: 'ready', totalRows, tables: ctx.tables });
    } catch (err) {
      postMessage({
        type: 'error',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return function handleMessage(msg: WorkerInboundMessage) {
    if (msg.type === 'fetch') {
      rawPromise = fetchJson(msg.url, msg.retries ?? 2);
      // Prevent unhandled rejection if fetch fails before hydrate message arrives
      void rawPromise.catch(() => {});
      void runHydration();
      return;
    }
    if (msg.type === 'hydrate') {
      hydrateConfig = { meta: msg.meta, descZhMap: msg.descZhMap };
      void runHydration();
      return;
    }

    const { requestId } = msg;
    try {
      if (!catalog) {
        throw new Error('Catalog is not ready in worker');
      }
      switch (msg.type) {
        case 'query': {
          const { filtered, counts } = getFiltered(msg.filters, msg.includeCounts ?? true);
          const totalCount = filtered.length;
          const totalPages = Math.max(1, Math.ceil(totalCount / Math.max(1, msg.pageSize)));
          const safePage = Math.min(Math.max(1, msg.page), totalPages);
          const start = (safePage - 1) * msg.pageSize;
          const pageSlice = filtered.slice(start, start + msg.pageSize);
          const topHits = filtered.slice(0, 3);
          postMessage({
            type: 'query-result',
            requestId,
            totalCount,
            pageSlice,
            topHits,
            counts: msg.includeCounts === false ? null : counts,
          });
          break;
        }
        case 'lookupByNames': {
          const repos: Record<string, RepoRecord> = {};
          for (const rawName of msg.names) {
            const lower = rawName.toLowerCase();
            const found = catalog.repoByNameLower.get(lower);
            if (found) repos[lower] = found;
          }
          postMessage({ type: 'lookupByNames-result', requestId, repos });
          break;
        }
        case 'similar': {
          const target = catalog.repoByNameLower.get(msg.fullNameLower.toLowerCase());
          const repos = target ? findSimilarRepos(catalog, target, msg.limit) : [];
          postMessage({ type: 'similar-result', requestId, repos });
          break;
        }
        case 'overlap': {
          const { filtered } = getFiltered(msg.filters, false);
          const data = fieldOverlap(filtered, catalog.meta.domains.length);
          postMessage({ type: 'overlap-result', requestId, data, totalCount: filtered.length });
          break;
        }
        case 'pairExamples': {
          const { filtered } = getFiltered(msg.filters, false);
          const examples = pairExamples(filtered, msg.a, msg.b);
          postMessage({ type: 'pairExamples-result', requestId, examples });
          break;
        }
        case 'export': {
          const { filtered } = getFiltered(msg.filters, false);
          const slice = filtered.slice(0, msg.limit);
          const content =
            msg.format === 'csv'
              ? exportReposAsCsv(catalog, slice)
              : formatReposAsJson(catalog, slice);
          postMessage({
            type: 'export-result',
            requestId,
            totalCount: filtered.length,
            count: slice.length,
            content,
          });
          break;
        }
        case 'analytics': {
          const analytics = resolveInsightsAnalytics(catalog.meta, catalog.repos);
          postMessage({ type: 'analytics-result', requestId, analytics });
          break;
        }
      }
    } catch (err) {
      postMessage({
        type: 'error',
        requestId,
        message: err instanceof Error ? err.message : String(err),
      });
    }
  };
}

if (typeof self !== 'undefined' && typeof (self as unknown as WorkerScope).postMessage === 'function') {
  const workerSelf = self as unknown as WorkerScope;
  const handleMessage = createCatalogWorkerHandler((msg, transfer) => {
    workerSelf.postMessage(msg, transfer);
  });
  workerSelf.onmessage = (event: MessageEvent<WorkerInboundMessage>) => {
    handleMessage(event.data);
  };
}
