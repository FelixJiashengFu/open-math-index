// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildSearchChunksWithStorage,
  hydrateCatalog,
  hydrateCatalogTimeSliced,
  prepareHydrationContext,
  hydrateRow,
} from '../data/catalogHydration';
import { fetchCatalogData, fetchFullCatalogData } from '../data/loadCatalog';
import type { WorkerInboundMessage, WorkerOutboundMessage } from '../data/catalogWorker';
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
    1,
    [0],
    1,
    ['algebra', 'matrix'],
    'https://example.org',
    'v1.0.0',
    3,
    80,
    0,
    `https://github.com/org/math-repo-${i}`,
    '',
  ]);
  return { meta, raw: { v: 2, fields: new Array(21).fill('f'), rows }, descZhMap: { 'org/math-repo-0': '核心矩阵库' } };
}

describe('chunked catalog worker & fallback hydration', () => {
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

  it('streams batches from Worker, reattaches trigrams, and terminates on completion', async () => {
    const { meta, raw, descZhMap } = makeFixture(40);
    const expected = hydrateCatalog(meta, raw, descZhMap);
    const terminateSpy = vi.fn();

    class MockWorker {
      onmessage: ((e: MessageEvent<WorkerOutboundMessage>) => void) | null = null;
      onerror: ((e: ErrorEvent) => void) | null = null;
      onmessageerror: (() => void) | null = null;
      terminate = terminateSpy;
      postMessage(msg: WorkerInboundMessage) {
        if (msg.type === 'hydrate') {
          queueMicrotask(() => {
            const ctx = prepareHydrationContext(msg.meta, raw.rows.length, msg.descZhMap);
            const recordText: string[] = new Array(raw.rows.length);
            const repos = raw.rows.map((r, i) => hydrateRow(ctx, r, i, recordText));
            const { chunks, textChunk, textSlot, trigramStorage } = buildSearchChunksWithStorage(recordText);

            this.onmessage?.({ data: { type: 'meta', totalRows: repos.length, tables: ctx.tables } } as MessageEvent);
            this.onmessage?.({ data: { type: 'rows', offset: 0, rows: repos.slice(0, 20) } } as MessageEvent);
            this.onmessage?.({ data: { type: 'rows', offset: 20, rows: repos.slice(20) } } as MessageEvent);
            this.onmessage?.({
              data: { type: 'indices', chunkCount: chunks.length, textChunk, textSlot, trigramStorage },
            } as MessageEvent);
            this.onmessage?.({
              data: {
                type: 'search-chunks',
                startIndex: 0,
                chunks: chunks.map(({ ids, starts, text, wide }) => ({ ids, starts, text, wide })),
              },
            } as MessageEvent);
            this.onmessage?.({ data: { type: 'done' } } as MessageEvent);
          });
        }
      }
    }

    globalThis.Worker = MockWorker as unknown as typeof Worker;
    const loaded = await fetchFullCatalogData(meta, descZhMap);

    expect(terminateSpy).toHaveBeenCalledTimes(1);
    expect(loaded.repos).toEqual(expected.repos);
    expect(loaded.repoByNameLower.get('org/math-repo-0')?.fullName).toBe('org/math-repo-0');
    expect(loaded.searchText.length).toBe(expected.searchText.length);
    expect(Array.from(loaded.searchText[0].trigrams!)).toEqual(Array.from(expected.searchText[0].trigrams!));
  });

  it('terminates the active worker and rejects with AbortError on AbortController.abort()', async () => {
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
    expect(catalog.repos.length).toBe(12);
    expect(catalog.repoByNameLower.get('org/math-repo-0')?.fullName).toBe('org/math-repo-0');
  });
});
