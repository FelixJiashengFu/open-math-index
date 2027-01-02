import {
  hydrateCatalog,
  hydrateCatalogTimeSliced,
  parseCreatedDateNum,
  type InitialCatalogData,
  type LoadedCatalog,
  type RawReposJson,
  type SearchLabels,
  type SearchTextChunk,
} from './catalogHydration';
import type { FacetCounts } from './facets';
import type {
  FieldOverlapData,
  WorkerInboundMessage,
  WorkerOutboundMessage,
} from './catalogWorker';
import type {
  CatalogMeta,
  FilterState,
  InsightsAnalytics,
  RepoRecord,
  WeeklyChangelog,
} from '../types/catalog';

export {
  hydrateCatalog,
  parseCreatedDateNum,
  type InitialCatalogData,
  type LoadedCatalog,
  type RawReposJson,
  type SearchLabels,
  type SearchTextChunk,
};

export interface WorkerQueryResponse {
  totalCount: number;
  pageSlice: RepoRecord[];
  topHits: RepoRecord[];
  counts: FacetCounts | null;
}

export interface WorkerOverlapResponse {
  data: FieldOverlapData;
  totalCount: number;
}

export interface WorkerExportResponse {
  totalCount: number;
  count: number;
  content: string;
}

export interface CatalogWorkerClient {
  query(
    filters: FilterState,
    page: number,
    pageSize: number,
    includeCounts?: boolean,
  ): Promise<WorkerQueryResponse>;
  lookupByNames(names: readonly string[]): Promise<Record<string, RepoRecord>>;
  hasCachedRepo(nameLower: string): boolean;
  getCachedRepo(nameLower: string): RepoRecord | null | undefined;
  seedCachedRepos(repos: readonly RepoRecord[]): void;
  findSimilar(fullNameLower: string, limit?: number): Promise<RepoRecord[]>;
  overlap(filters: FilterState): Promise<WorkerOverlapResponse>;
  pairExamples(filters: FilterState, a: number, b: number): Promise<RepoRecord[]>;
  exportMatches(filters: FilterState, limit: number, format: 'csv' | 'json'): Promise<WorkerExportResponse>;
  analytics(): Promise<InsightsAnalytics>;
  dispose(): void;
}

function isOfflineCatalog(): boolean {
  return typeof document !== 'undefined' && document.documentElement.hasAttribute('data-offline-catalog');
}

function canUseCatalogWorker(): boolean {
  return typeof Worker !== 'undefined' && typeof location !== 'undefined' && !isOfflineCatalog();
}

function createAbortError(signal?: AbortSignal): unknown {
  if (signal?.reason !== undefined) return signal.reason;
  const err = new Error('The operation was aborted.');
  err.name = 'AbortError';
  return err;
}

function createCatalogWorker(): Worker {
  return new Worker(new URL('./catalogWorker.ts', import.meta.url), { type: 'module' });
}

interface WorkerHydrationSession {
  hydrate: (meta: CatalogMeta, descZhMap: Record<string, string>) => void;
  cancel: () => void;
  promise: Promise<LoadedCatalog>;
}

interface PendingRequest {
  resolve: (value: any) => void;
  reject: (err: unknown) => void;
}

function startCatalogWorkerSession(url: string, signal?: AbortSignal): WorkerHydrationSession {
  if (signal?.aborted) {
    return {
      hydrate: () => {},
      cancel: () => {},
      promise: Promise.reject(createAbortError(signal)),
    };
  }

  const resolvedUrl = new URL(url, location.href).href;
  const worker = createCatalogWorker();
  let startupSettled = false;
  let disposed = false;
  let storedMeta: CatalogMeta | null = null;
  let storedDescZhMap: Record<string, string> = {};
  let nextRequestId = 1;
  const pending = new Map<number, PendingRequest>();
  const lookupCache = new Map<string, RepoRecord | null>();

  let resolvePromise!: (catalog: LoadedCatalog) => void;
  let rejectPromise!: (err: unknown) => void;

  const rejectAllPending = (err: unknown) => {
    for (const entry of pending.values()) {
      entry.reject(err);
    }
    pending.clear();
  };

  const disposeWorker = (err?: unknown) => {
    if (disposed) return;
    disposed = true;
    worker.onmessage = null;
    worker.onerror = null;
    worker.onmessageerror = null;
    signal?.removeEventListener('abort', onAbort);
    worker.terminate();
    rejectAllPending(err ?? createAbortError(signal));
  };

  const failStartup = (err: unknown) => {
    if (!startupSettled) {
      startupSettled = true;
      disposeWorker(err);
      rejectPromise(err);
    } else {
      disposeWorker(err);
    }
  };

  const onAbort = () => {
    failStartup(createAbortError(signal));
  };

  const sendRequest = <T>(
    build: (requestId: number) => WorkerInboundMessage,
  ): Promise<T> => {
    if (disposed) {
      return Promise.reject(createAbortError(signal));
    }
    const requestId = nextRequestId++;
    return new Promise<T>((resolve, reject) => {
      pending.set(requestId, { resolve, reject });
      worker.postMessage(build(requestId));
    });
  };

  const client: CatalogWorkerClient = {
    query(filters, page, pageSize, includeCounts = true) {
      return sendRequest<WorkerQueryResponse>((requestId) => ({
        type: 'query',
        requestId,
        filters,
        page,
        pageSize,
        includeCounts,
      })).then((res) => {
        for (const r of res.pageSlice) lookupCache.set(r.fullNameLower, r);
        for (const r of res.topHits) lookupCache.set(r.fullNameLower, r);
        return res;
      });
    },
    lookupByNames(names) {
      const normalized: string[] = [];
      const missing: string[] = [];
      const seen = new Set<string>();
      for (const rawName of names) {
        if (!rawName) continue;
        const lower = rawName.toLowerCase();
        if (seen.has(lower)) continue;
        seen.add(lower);
        normalized.push(lower);
        if (!lookupCache.has(lower)) {
          missing.push(lower);
        }
      }
      if (missing.length === 0) {
        const result: Record<string, RepoRecord> = {};
        for (const lower of normalized) {
          const hit = lookupCache.get(lower);
          if (hit) result[lower] = hit;
        }
        return Promise.resolve(result);
      }
      return sendRequest<Record<string, RepoRecord>>((requestId) => ({
        type: 'lookupByNames',
        requestId,
        names: missing,
      })).then((fetched) => {
        for (const lower of missing) {
          const hit = Object.prototype.hasOwnProperty.call(fetched, lower) ? fetched[lower] : null;
          lookupCache.set(lower, hit);
        }
        const result: Record<string, RepoRecord> = {};
        for (const lower of normalized) {
          const hit = lookupCache.get(lower);
          if (hit) result[lower] = hit;
        }
        return result;
      });
    },
    hasCachedRepo(nameLower) {
      return lookupCache.has(nameLower);
    },
    getCachedRepo(nameLower) {
      return lookupCache.get(nameLower);
    },
    seedCachedRepos(repos) {
      for (const r of repos) {
        lookupCache.set(r.fullNameLower, r);
      }
    },
    findSimilar(fullNameLower, limit = 6) {
      return sendRequest<RepoRecord[]>((requestId) => ({
        type: 'similar',
        requestId,
        fullNameLower: fullNameLower.toLowerCase(),
        limit,
      })).then((repos) => {
        for (const r of repos) lookupCache.set(r.fullNameLower, r);
        return repos;
      });
    },
    overlap(filters) {
      return sendRequest<WorkerOverlapResponse>((requestId) => ({
        type: 'overlap',
        requestId,
        filters,
      }));
    },
    pairExamples(filters, a, b) {
      return sendRequest<RepoRecord[]>((requestId) => ({
        type: 'pairExamples',
        requestId,
        filters,
        a,
        b,
      }));
    },
    exportMatches(filters, limit, format) {
      return sendRequest<WorkerExportResponse>((requestId) => ({
        type: 'export',
        requestId,
        filters,
        limit,
        format,
      }));
    },
    analytics() {
      return sendRequest<InsightsAnalytics>((requestId) => ({
        type: 'analytics',
        requestId,
      }));
    },
    dispose() {
      disposeWorker();
    },
  };

  const promise = new Promise<LoadedCatalog>((resolve, reject) => {
    resolvePromise = resolve;
    rejectPromise = reject;
  });

  if (signal) {
    signal.addEventListener('abort', onAbort, { once: true });
  }

  worker.onmessage = (event: MessageEvent<WorkerOutboundMessage>) => {
    if (disposed) return;
    if (signal?.aborted) {
      onAbort();
      return;
    }

    const msg = event.data;
    switch (msg.type) {
      case 'ready': {
        if (startupSettled) return;
        if (!storedMeta) {
          failStartup(new Error('Catalog worker completed without metadata'));
          return;
        }
        startupSettled = true;
        resolvePromise({
          meta: storedMeta,
          repos: [],
          repoByNameLower: new Map(),
          descZhMap: storedDescZhMap,
          ...msg.tables,
          searchText: [],
          textChunk: new Int32Array(0),
          textSlot: new Int32Array(0),
          workerClient: client,
        });
        break;
      }
      case 'query-result': {
        const entry = pending.get(msg.requestId);
        if (!entry) return;
        pending.delete(msg.requestId);
        entry.resolve({
          totalCount: msg.totalCount,
          pageSlice: msg.pageSlice,
          topHits: msg.topHits,
          counts: msg.counts,
        } satisfies WorkerQueryResponse);
        break;
      }
      case 'lookupByNames-result': {
        const entry = pending.get(msg.requestId);
        if (!entry) return;
        pending.delete(msg.requestId);
        entry.resolve(msg.repos);
        break;
      }
      case 'similar-result': {
        const entry = pending.get(msg.requestId);
        if (!entry) return;
        pending.delete(msg.requestId);
        entry.resolve(msg.repos);
        break;
      }
      case 'overlap-result': {
        const entry = pending.get(msg.requestId);
        if (!entry) return;
        pending.delete(msg.requestId);
        entry.resolve({
          data: msg.data,
          totalCount: msg.totalCount,
        } satisfies WorkerOverlapResponse);
        break;
      }
      case 'pairExamples-result': {
        const entry = pending.get(msg.requestId);
        if (!entry) return;
        pending.delete(msg.requestId);
        entry.resolve(msg.examples);
        break;
      }
      case 'export-result': {
        const entry = pending.get(msg.requestId);
        if (!entry) return;
        pending.delete(msg.requestId);
        entry.resolve({
          totalCount: msg.totalCount,
          count: msg.count,
          content: msg.content,
        } satisfies WorkerExportResponse);
        break;
      }
      case 'analytics-result': {
        const entry = pending.get(msg.requestId);
        if (!entry) return;
        pending.delete(msg.requestId);
        entry.resolve(msg.analytics);
        break;
      }
      case 'error': {
        if (typeof msg.requestId === 'number') {
          const entry = pending.get(msg.requestId);
          if (entry) {
            pending.delete(msg.requestId);
            entry.reject(new Error(msg.message));
          }
        } else {
          failStartup(new Error(msg.message));
        }
        break;
      }
    }
  };

  worker.onerror = (event) => {
    failStartup(new Error(event.message || 'Catalog worker failed'));
  };

  worker.onmessageerror = () => {
    failStartup(new Error('Catalog worker message deserialization failed'));
  };

  worker.postMessage({ type: 'fetch', url: resolvedUrl, retries: 2 });

  return {
    hydrate: (meta, descZhMap) => {
      if (startupSettled || disposed) return;
      storedMeta = meta;
      storedDescZhMap = descZhMap;
      worker.postMessage({ type: 'hydrate', meta, descZhMap });
    },
    cancel: () => {
      if (disposed) return;
      startupSettled = true;
      disposeWorker();
    },
    promise,
  };
}

async function fetchJsonWithRetry<T>(
  url: string,
  options?: { signal?: AbortSignal; optional?: boolean },
  retries = 2,
): Promise<T | null> {
  // A single-file export must never try to fetch local files or use the network.
  if (isOfflineCatalog()) {
    options?.signal?.throwIfAborted();
    const data = document.getElementById('offline-' + url.split('/').pop());
    if (data?.textContent) return JSON.parse(data.textContent) as T;
    if (options?.optional) return null;
    throw new Error('Missing embedded catalog data: ' + url);
  }
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { signal: options?.signal });
      if (!res.ok) {
        if (options?.optional && res.status >= 400 && res.status < 500) {
          return null;
        }
        throw new Error(`HTTP ${res.status} (${url})`);
      }
      return (await res.json()) as T;
    } catch (err) {
      if (options?.signal?.aborted) throw err;
      lastError = err;
      if (attempt < retries) {
        const delayMs = 250 * Math.pow(2, attempt);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }
  if (options?.optional) return null;
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}

interface CatalogPreview extends RawReposJson {
  generated_at: string;
  descZhMap: Record<string, string>;
}

type DescriptionMap = Record<string, string>;
type CatalogData = Omit<InitialCatalogData, 'isPartial'>;

function fetchPreview(signal?: AbortSignal) {
  return fetchJsonWithRetry<CatalogPreview>('./data/repos_top.json', { signal, optional: true }, 0);
}

function hydratePreview(meta: CatalogMeta | null, preview: CatalogPreview | null) {
  if (!meta || !preview || preview.generated_at !== meta.generated_at || preview.v !== meta.v ||
      !Array.isArray(preview.rows) || preview.rows.length !== Math.min(200, meta.total_repos) ||
      !Array.isArray(preview.fields) || preview.fields.length !== 21 ||
      !preview.rows.every(row => Array.isArray(row) && row.length === preview.fields.length &&
        typeof row[0] === 'string' && !(Number(row[8]) & 1))) return null;
  return hydrateCatalog(meta, preview, preview.descZhMap);
}

// Callers can choose a small first page only, or request it in parallel with the
// full catalog. Both paths use the same snapshot checks and optional resources.
function fetchContext(signal?: AbortSignal) {
  const metadata = fetchJsonWithRetry<CatalogMeta>('./data/meta.json', { signal });
  const context = Promise.all([
    metadata,
    fetchJsonWithRetry<DescriptionMap>('./data/desc_zh.json', { signal, optional: true }),
  ]).then(([meta, descZhMap]) => {
    if (!meta) throw new Error('Failed to load catalog metadata');
    return {
      meta,
      descZhMap: descZhMap ?? {},
    };
  });
  return { metadata, context };
}

function validateFullRaw(meta: CatalogMeta, raw: RawReposJson | null): asserts raw is RawReposJson {
  if (!raw || raw.v !== meta.v || !Array.isArray(raw.rows) || raw.rows.length !== meta.total_repos) {
    throw new Error('Catalog metadata and repository rows do not match');
  }
}

export async function fetchFullCatalogData(
  meta: CatalogMeta,
  descZhMap: DescriptionMap = {},
  signal?: AbortSignal,
): Promise<LoadedCatalog> {
  signal?.throwIfAborted();
  if (canUseCatalogWorker()) {
    const session = startCatalogWorkerSession('./data/repos.json', signal);
    session.hydrate(meta, descZhMap);
    return session.promise;
  }
  const raw = await fetchJsonWithRetry<RawReposJson>('./data/repos.json', { signal });
  signal?.throwIfAborted();
  validateFullRaw(meta, raw);
  return hydrateCatalogTimeSliced(meta, raw, descZhMap, signal);
}

export async function fetchInitialCatalogData(signal?: AbortSignal): Promise<InitialCatalogData> {
  const [meta, preview] = await Promise.all([
    fetchJsonWithRetry<CatalogMeta>('./data/meta.json', { signal }),
    fetchPreview(signal),
  ]);
  signal?.throwIfAborted();
  if (!meta) throw new Error('Failed to load catalog metadata');
  const catalog = hydratePreview(meta, preview);
  if (catalog) return { catalog, isPartial: true };
  const [raw, descZhMap] = await Promise.all([
    fetchJsonWithRetry<RawReposJson>('./data/repos.json', { signal }),
    fetchJsonWithRetry<DescriptionMap>('./data/desc_zh.json', { signal, optional: true }),
  ]);
  signal?.throwIfAborted();
  validateFullRaw(meta, raw);
  return {
    catalog: await hydrateCatalogTimeSliced(meta, raw, descZhMap ?? {}, signal),
    isPartial: false,
  };
}

export async function fetchCatalogData(
  signal?: AbortSignal,
  onPreview?: (catalog: LoadedCatalog) => void,
): Promise<CatalogData> {
  const { metadata, context } = fetchContext(signal);
  let finished = false;
  if (onPreview) {
    void Promise.all([metadata, fetchPreview(signal)]).then(([meta, preview]) => {
      if (finished || signal?.aborted) return;
      const catalog = hydratePreview(meta, preview);
      if (catalog) onPreview(catalog);
    }).catch(() => { /* A missing, stale or malformed preview must never delay the full catalog. */ });
  }

  if (canUseCatalogWorker()) {
    const session = startCatalogWorkerSession('./data/repos.json', signal);
    // Avoid unhandled rejection if context rejects before we await session.promise
    void session.promise.catch(() => {});
    try {
      const { meta, descZhMap } = await context;
      signal?.throwIfAborted();
      session.hydrate(meta, descZhMap);
      const catalog = await session.promise;
      signal?.throwIfAborted();
      return { catalog };
    } catch (err) {
      session.cancel();
      throw err;
    } finally {
      finished = true;
    }
  }

  try {
    const [{ meta, descZhMap }, raw] = await Promise.all([
      context, fetchJsonWithRetry<RawReposJson>('./data/repos.json', { signal }),
    ]);
    signal?.throwIfAborted();
    validateFullRaw(meta, raw);
    const catalog = await hydrateCatalogTimeSliced(meta, raw, descZhMap, signal);
    signal?.throwIfAborted();
    return { catalog };
  } finally {
    finished = true;
  }
}

interface ChangelogCacheEntry {
  key: string;
  value: WeeklyChangelog | null;
}

interface InflightChangelog {
  key: string;
  controller: AbortController;
  waiters: number;
  promise: Promise<WeeklyChangelog | null>;
}

let changelogCache: ChangelogCacheEntry | null = null;
let inflightChangelog: InflightChangelog | null = null;

export function clearWeeklyChangelogCache() {
  inflightChangelog?.controller.abort();
  inflightChangelog = null;
  changelogCache = null;
}

export function fetchWeeklyChangelog(
  meta: Pick<CatalogMeta, 'generated_at'>,
  signal?: AbortSignal,
): Promise<WeeklyChangelog | null> {
  if (signal?.aborted) {
    return Promise.reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
  }
  const key = meta.generated_at ?? '';
  if (changelogCache && changelogCache.key === key) {
    return Promise.resolve(changelogCache.value);
  }

  let entry = inflightChangelog;
  if (!entry || entry.key !== key) {
    entry?.controller.abort();
    const controller = new AbortController();
    const next: InflightChangelog = {
      key,
      controller,
      waiters: 0,
      promise: fetchJsonWithRetry<WeeklyChangelog>('./data/weekly_changelog.json', {
        signal: controller.signal,
        optional: true,
      })
        .then((raw) => {
          const validated = raw && (!key || raw.generated_at === key) ? raw : null;
          if (!controller.signal.aborted) {
            changelogCache = { key, value: validated };
          }
          return validated;
        })
        .finally(() => {
          if (inflightChangelog === next) {
            inflightChangelog = null;
          }
        }),
    };
    inflightChangelog = next;
    entry = next;
  }

  const active = entry;
  active.waiters += 1;
  return new Promise<WeeklyChangelog | null>((resolve, reject) => {
    let settled = false;
    const cleanup = () => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener('abort', onAbort);
      active.waiters = Math.max(0, active.waiters - 1);
    };
    const onAbort = () => {
      cleanup();
      if (active.waiters === 0) {
        active.controller.abort();
      }
      reject(signal?.reason ?? new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
    active.promise.then(
      (value) => {
        if (settled) return;
        cleanup();
        resolve(value);
      },
      (err) => {
        if (settled) return;
        cleanup();
        reject(err);
      },
    );
  });
}
