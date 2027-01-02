// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hydrateCatalog, type LoadedCatalog } from '../data/loadCatalog';
import { getCatalogAnalytics, InsightsView } from '../components/InsightsView';
import type { CatalogMeta } from '../types/catalog';

import { createFacetCounts } from '../data/facets';
import { filterAndSortRepos } from '../data/searchEngine';
import { DEFAULT_FILTERS } from '../hooks/useUrlFilters';

const { filterReposSpy, sortFilteredReposSpy, computeFacetCountsSpy } = vi.hoisted(() => ({
  filterReposSpy: vi.fn(),
  sortFilteredReposSpy: vi.fn(),
  computeFacetCountsSpy: vi.fn(),
}));

vi.mock('../data/searchEngine', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../data/searchEngine')>();
  return {
    ...actual,
    filterRepos: (...args: Parameters<typeof actual.filterRepos>) => {
      filterReposSpy(...args);
      return actual.filterRepos(...args);
    },
    sortFilteredRepos: (...args: Parameters<typeof actual.sortFilteredRepos>) => {
      sortFilteredReposSpy(...args);
      return actual.sortFilteredRepos(...args);
    },
    computeFacetCounts: (...args: Parameters<typeof actual.computeFacetCounts>) => {
      computeFacetCountsSpy(...args);
      return actual.computeFacetCounts(...args);
    },
  };
});

let mockCatalog: LoadedCatalog;

vi.mock('../hooks/useCatalog', () => ({
  useCatalog: () => ({
    catalog: mockCatalog,
    changelog: null,
    loading: false,
    previewing: false,
    error: null,
    reload: vi.fn(),
  }),
}));

import { App } from '../App';

function buildTestCatalog(count = 70): LoadedCatalog {
  const meta: CatalogMeta = {
    v: 2,
    generated_at: '2026-01-01T00:00:00Z',
    next_scheduled_sync: '2026-01-08T00:00:00Z',
    run_mode: 'full',
    total_repos: count,
    total_candidates_scanned: count,
    filtered_out_count: 0,
    weekly_new_count: 5,
    weekly_rising_count: 5,
    niche_gems_count: 10,
    domains: [
      {
        id: 'core',
        name_zh: '核心领域',
        name_en: 'Core Domain',
        desc_zh: '核心测试领域',
        desc_en: 'Core test domain',
        icon: 'cpu',
        count,
        subcategories: [
          { id: 'core-sub', name_zh: '子类', name_en: 'Subcategory', count },
        ],
      },
    ],
    platforms: [
      { id: 'github', name_zh: 'GitHub', name_en: 'GitHub', count },
    ],
    languages: [
      { name: 'Python', count },
    ],
    licenses: [
      { name: 'MIT', count },
    ],
    sources: ['github_search'],
    channel_stats: { github_search: count },
  };

  const rows = Array.from({ length: count }, (_, i) => [
    `org/solver-repo-${i}`,
    `Differential equation solver package ${i}`,
    1000 - i * 10,
    50 + i,
    0,
    0,
    10 + i,
    `2025-01-${String((i % 28) + 1).padStart(2, '0')}`,
    0,
    0,
    1,
    [0],
    1,
    ['solver', 'differential'],
    'https://example.org',
    'v1.0.0',
    i % 15,
    90 - (i % 50),
    0,
    `https://github.com/org/solver-repo-${i}`,
    '',
  ]);

  return hydrateCatalog(meta, { v: 2, fields: [], rows }, {});
}

function setNativeInputValue(input: HTMLInputElement, value: string) {
  const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  descriptor?.set?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('Catalog UI performance optimizations', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    mockCatalog = buildTestCatalog(70);
    filterReposSpy.mockClear();
    sortFilteredReposSpy.mockClear();
    computeFacetCountsSpy.mockClear();
    window.history.replaceState(null, '', '/?ui=en');
    Element.prototype.scrollIntoView = vi.fn();
    window.scrollTo = vi.fn();
    HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
    if (!window.matchMedia) {
      window.matchMedia = vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }));
    }
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('does not rerun filtering or facet counting when page, pageSize, viewMode, or sort changes', () => {
    act(() => {
      root.render(<App />);
    });

    const initialFilterCalls = filterReposSpy.mock.calls.length;
    const initialSortCalls = sortFilteredReposSpy.mock.calls.length;
    const initialCountCalls = computeFacetCountsSpy.mock.calls.length;
    expect(initialFilterCalls).toBe(1);
    expect(initialSortCalls).toBe(1);
    expect(initialCountCalls).toBe(1);

    // 1. Change page (click Next page button)
    const nextBtn = container.querySelector('button[aria-label="Next"]') as HTMLButtonElement | null;
    expect(nextBtn).not.toBeNull();
    act(() => {
      nextBtn!.click();
    });
    expect(filterReposSpy).toHaveBeenCalledTimes(initialFilterCalls);
    expect(sortFilteredReposSpy).toHaveBeenCalledTimes(initialSortCalls);
    expect(computeFacetCountsSpy).toHaveBeenCalledTimes(initialCountCalls);

    // 2. Change pageSize (click 60 per page)
    const pageSize60Btn = container.querySelector('button[aria-label="Per page 60"]') as HTMLButtonElement | null;
    expect(pageSize60Btn).not.toBeNull();
    act(() => {
      pageSize60Btn!.click();
    });
    expect(filterReposSpy).toHaveBeenCalledTimes(initialFilterCalls);
    expect(sortFilteredReposSpy).toHaveBeenCalledTimes(initialSortCalls);
    expect(computeFacetCountsSpy).toHaveBeenCalledTimes(initialCountCalls);

    // 3. Change viewMode (switch to Grid view)
    const gridBtn = container.querySelector('[aria-label="Grid view"]') as HTMLElement | null;
    expect(gridBtn).not.toBeNull();
    act(() => {
      gridBtn!.click();
    });
    expect(filterReposSpy).toHaveBeenCalledTimes(initialFilterCalls);
    expect(sortFilteredReposSpy).toHaveBeenCalledTimes(initialSortCalls);
    expect(computeFacetCountsSpy).toHaveBeenCalledTimes(initialCountCalls);

    // 4. Changing sort reruns ONLY sortFilteredRepos (skipping filtering and facet counting) and updates rendered order
    const namesBefore = Array.from(container.querySelectorAll('main article h3')).map((el) => el.textContent);
    const sortSelect = container.querySelector('select[aria-label="Sort"]') as HTMLSelectElement | null;
    expect(sortSelect).not.toBeNull();
    act(() => {
      sortSelect!.value = 'name';
      sortSelect!.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(filterReposSpy).toHaveBeenCalledTimes(initialFilterCalls);
    expect(computeFacetCountsSpy).toHaveBeenCalledTimes(initialCountCalls);
    expect(sortFilteredReposSpy).toHaveBeenCalledTimes(initialSortCalls + 1);
    const namesAfter = Array.from(container.querySelectorAll('main article h3')).map((el) => el.textContent);
    expect(namesAfter).not.toEqual(namesBefore);
  });

  it('debounces rapid typing in Hero search while keeping input immediate and respecting external resets', async () => {
    vi.useFakeTimers();
    const replaceStateSpy = vi.spyOn(window.history, 'replaceState');

    act(() => {
      root.render(<App />);
    });

    const initialFilterCalls = filterReposSpy.mock.calls.length;
    replaceStateSpy.mockClear();

    const searchInput = container.querySelector('input[inputmode="search"]') as HTMLInputElement | null;
    expect(searchInput).not.toBeNull();

    const keystrokes = ['s', 'so', 'sol', 'solv', 'solve', 'solver'];
    for (const text of keystrokes) {
      await act(async () => {
        setNativeInputValue(searchInput!, text);
        vi.advanceTimersByTime(25);
        await Promise.resolve();
      });
      // Input reflects each keystroke immediately
      expect(searchInput!.value).toBe(text);
    }

    // Before debounce settles, neither filterRepos nor replaceState has fired for the typing burst
    expect(filterReposSpy).toHaveBeenCalledTimes(initialFilterCalls);
    expect(replaceStateSpy).toHaveBeenCalledTimes(0);

    // After debounce delay, filtering and URL update run once (far fewer than 6 keystrokes)
    await act(async () => {
      vi.advanceTimersByTime(200);
      await Promise.resolve();
    });
    expect(filterReposSpy).toHaveBeenCalledTimes(initialFilterCalls + 1);
    expect(replaceStateSpy).toHaveBeenCalledTimes(1);
    expect(filterReposSpy.mock.calls.at(-1)?.[1].q).toBe('solver');

    // Type again and trigger external Reset before debounce fires: pending query must be cancelled
    await act(async () => {
      setNativeInputValue(searchInput!, 'solver-stale');
      vi.advanceTimersByTime(50);
      await Promise.resolve();
    });
    expect(searchInput!.value).toBe('solver-stale');

    const resetBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Reset'),
    );
    expect(resetBtn).toBeDefined();
    await act(async () => {
      resetBtn!.click();
      await Promise.resolve();
    });
    expect(searchInput!.value).toBe('');

    const callsAfterReset = filterReposSpy.mock.calls.length;
    await act(async () => {
      vi.advanceTimersByTime(300);
      await Promise.resolve();
    });
    // Stale debounced query must never overwrite the reset
    expect(searchInput!.value).toBe('');
    expect(filterReposSpy).toHaveBeenCalledTimes(callsAfterReset);

    // Browser Back/Forward (popstate) immediately syncs local input and cancels pending debounce
    await act(async () => {
      setNativeInputValue(searchInput!, 'pending-before-back');
      vi.advanceTimersByTime(50);
      await Promise.resolve();
    });
    await act(async () => {
      window.history.replaceState(null, '', '/?ui=en&q=restored');
      window.dispatchEvent(new PopStateEvent('popstate'));
      await Promise.resolve();
    });
    expect(searchInput!.value).toBe('restored');
    const callsAfterPop = filterReposSpy.mock.calls.length;
    await act(async () => {
      vi.advanceTimersByTime(300);
      await Promise.resolve();
    });
    expect(searchInput!.value).toBe('restored');
    expect(filterReposSpy).toHaveBeenCalledTimes(callsAfterPop);

    // Unmounting while a debounce timer is pending cancels the timer
    await act(async () => {
      setNativeInputValue(searchInput!, 'pending-before-unmount');
      vi.advanceTimersByTime(50);
      await Promise.resolve();
    });
    const callsBeforeUnmount = filterReposSpy.mock.calls.length;
    replaceStateSpy.mockClear();
    act(() => {
      root.unmount();
    });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(filterReposSpy).toHaveBeenCalledTimes(callsBeforeUnmount);
    expect(replaceStateSpy).toHaveBeenCalledTimes(0);
  });

  it('keeps IME composition local and accepts a keyboard completion without a stale search', () => {
    vi.useFakeTimers();
    act(() => root.render(<App />));
    const input = container.querySelector<HTMLInputElement>('input[role=combobox]')!;
    const key = (key: string) => act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    });
    act(() => {
      input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
      setNativeInputValue(input, '矩');
      vi.advanceTimersByTime(200);
    });
    expect(filterReposSpy).toHaveBeenCalledTimes(1);
    expect(input.getAttribute('aria-expanded')).toBe('false');
    act(() => {
      input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
      setNativeInputValue(input, 'solver lang:py');
    });
    expect(input.getAttribute('aria-expanded')).toBe('true');
    key('ArrowDown');
    expect(document.getElementById(input.getAttribute('aria-activedescendant')!)?.textContent).toContain('lang:Python');
    key('Enter');
    act(() => { vi.advanceTimersByTime(400); });
    expect(input.value).toBe('solver lang:Python');
    expect(new URLSearchParams(window.location.search).get('q')).toBe(input.value);
    expect(container.querySelector('[role=listbox]')).toBeNull();
    act(() => { container.querySelector<HTMLButtonElement>('[aria-label="Remove filter: lang:Python"]')!.click(); });
    expect(input.value).toBe('solver');
  });

  it('keeps the query when dropping a conflicting facet and restores the advertised count', () => {
    window.history.replaceState(null, '', '/?ui=en&q=solver&lang=Julia');
    act(() => root.render(<App />));
    expect(container.querySelector('.catalog-toolbar strong')?.textContent).toBe('0');
    const action = container.querySelector<HTMLButtonElement>('main .action.primary')!;
    expect(action.textContent).toBe('All Languages · 70');
    act(() => { action.click(); });
    expect(container.querySelector('.catalog-toolbar strong')?.textContent).toBe('70');
    expect(new URLSearchParams(window.location.search).get('q')).toBe('solver');
    expect(new URLSearchParams(window.location.search).has('lang')).toBe(false);
  });

  it('finds languages beyond the first forty and keeps a rare selection visible when collapsed', () => {
    const extra = Array.from({ length: 60 }, (_, i) => ({ name: 'Rare-' + i, count: 0 }));
    mockCatalog.meta.languages.push(...extra);
    act(() => root.render(<App />));
    const expand = container.querySelector<HTMLButtonElement>('.facet-more')!;
    act(() => { expand.click(); });
    const input = container.querySelector<HTMLInputElement>('.facet-find input')!;
    act(() => { setNativeInputValue(input, 'rare-55'); });
    const option = container.querySelector<HTMLButtonElement>('.facet-scroll button')!;
    expect(option.textContent).toContain('Rare-55');
    act(() => { option.click(); });
    act(() => { expand.click(); });
    expect(container.querySelector('button[title="Rare-55"]')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('opens a figure collection on demand without changing the current catalog search', () => {
    window.history.replaceState(null, '', '/?ui=en&q=solver');
    act(() => root.render(<App />));
    act(() => { container.querySelector<HTMLButtonElement>('[aria-label="Previous figure"]')!.click(); });
    expect(container.querySelector('.figure-link')?.textContent).toContain('Uncertainty');
    act(() => { container.querySelector<HTMLButtonElement>('.figure-link')!.click(); });
    const route = new URLSearchParams(window.location.search);
    expect(route.get('set')).toBe('uncertainty');
    expect(route.get('q')).toBe('solver');
    expect(route.get('tab')).toBe('collections');
  });

  it('attaches the global keydown listener once on mount instead of reattaching on rerenders', () => {
    const addSpy = vi.spyOn(window, 'addEventListener');
    const removeSpy = vi.spyOn(window, 'removeEventListener');

    act(() => {
      root.render(<App />);
    });

    const keydownAdds = () => addSpy.mock.calls.filter(([type]) => type === 'keydown').length;
    const keydownRemoves = () => removeSpy.mock.calls.filter(([type]) => type === 'keydown').length;

    expect(keydownAdds()).toBe(1);
    expect(keydownRemoves()).toBe(0);

    // Trigger multiple App re-renders (page change, pageSize change, sort change)
    const nextBtn = container.querySelector('button[aria-label="Next"]') as HTMLButtonElement;
    const pageSize60Btn = container.querySelector('button[aria-label="Per page 60"]') as HTMLButtonElement;
    act(() => {
      nextBtn.click();
    });
    act(() => {
      pageSize60Btn.click();
    });

    expect(keydownAdds()).toBe(1);
    expect(keydownRemoves()).toBe(0);
  });

  it('reuses cached WeakMap analytics when InsightsView unmounts and remounts with the same catalog', () => {
    const catalog = buildTestCatalog(40);
    // Monitor a real data read, regardless of whether aggregation uses arrays or typed buffers.
    const quality = catalog.repos[0].quality;
    const readQuality = vi.fn(() => quality);
    Object.defineProperty(catalog.repos[0], 'quality', { configurable: true, get: readQuality });

    const props = {
      catalog,
      lang: 'en' as const,
      onFilterPlatform: vi.fn(),
      onFilterDomain: vi.fn(),
      onFilterLang: vi.fn(),
      onFilterSource: vi.fn(),
      onFilterLicense: vi.fn(),
    };

    // First mount computes analytics
    act(() => {
      root.render(<InsightsView {...props} />);
    });
    expect(readQuality).toHaveBeenCalled();
    const firstAnalytics = getCatalogAnalytics(catalog);

    // Unmount and remount with the same catalog reference
    act(() => {
      root.unmount();
    });
    readQuality.mockClear();

    root = createRoot(container);
    act(() => {
      root.render(<InsightsView {...props} />);
    });

    // Cached analytics reused without scanning or resorting catalog.repos
    expect(readQuality).not.toHaveBeenCalled();
    expect(getCatalogAnalytics(catalog)).toBe(firstAnalytics);

    // A distinct catalog reference computes its own analytics object
    const otherCatalog = buildTestCatalog(20);
    expect(getCatalogAnalytics(otherCatalog)).not.toBe(firstAnalytics);
  });

  it('defers disjunctive facet counts under selective single-facet search, cancels stale idle passes, and matches filterAndSortRepos', () => {
    // >1024 records so selective stars=500+ (51 hits, < 1200/6) defers near-miss facet counting
    mockCatalog = buildTestCatalog(1200);
    window.history.replaceState(null, '', '/?ui=en&stars=500%2B&q=solver');

    const idleQueue = new Map<number, IdleRequestCallback>();
    let nextIdleId = 1;
    const cancelIdleSpy = vi.fn((id: number) => {
      idleQueue.delete(id);
    });
    const origRic = window.requestIdleCallback;
    const origCic = window.cancelIdleCallback;
    window.requestIdleCallback = vi.fn((cb: IdleRequestCallback) => {
      const id = nextIdleId++;
      idleQueue.set(id, cb);
      return id;
    });
    window.cancelIdleCallback = cancelIdleSpy;

    try {
      act(() => {
        root.render(<App />);
      });

      // Strict filtering ran synchronously; facet counting is deferred to idle
      expect(filterReposSpy).toHaveBeenCalledTimes(1);
      expect(sortFilteredReposSpy).toHaveBeenCalledTimes(1);
      expect(computeFacetCountsSpy).toHaveBeenCalledTimes(0);
      expect(idleQueue.size).toBe(1);
      // Sidebar shows loading placeholder while counts are pending
      expect(container.querySelector('.facet-caption')?.textContent).toContain('Calculating counts');

      // Update query before idle pass fires -> previous idle pass is cancelled
      act(() => {
        window.history.replaceState(null, '', '/?ui=en&stars=500%2B&q=differential');
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
      expect(cancelIdleSpy).toHaveBeenCalledTimes(1);
      expect(computeFacetCountsSpy).toHaveBeenCalledTimes(0);
      expect(idleQueue.size).toBe(1);

      // Run the surviving idle pass -> exact disjunctive counts populate
      const pending = Array.from(idleQueue.values());
      idleQueue.clear();
      act(() => {
        for (const cb of pending) cb({ didTimeout: false, timeRemaining: () => 50 });
      });

      expect(computeFacetCountsSpy).toHaveBeenCalledTimes(1);
      expect(container.querySelector('.facet-caption')?.textContent).toContain('Counts keep all other filters');

      // Verify committed counts match filterAndSortRepos(catalog, filters, counts)
      const expectedCounts = createFacetCounts(mockCatalog);
      const finalFilters = { ...DEFAULT_FILTERS, stars: '500+' as const, q: 'differential' };
      filterAndSortRepos(mockCatalog, finalFilters, expectedCounts);
      expect(container.querySelector('.domain-options button')?.textContent).toContain(
        expectedCounts.domains[0].toLocaleString(),
      );

      // Changing sort after counts settled does NOT rerun filterRepos or computeFacetCounts
      const sortSelect = container.querySelector('select[aria-label="Sort"]') as HTMLSelectElement | null;
      expect(sortSelect).not.toBeNull();
      act(() => {
        sortSelect!.value = 'name';
        sortSelect!.dispatchEvent(new Event('change', { bubbles: true }));
      });
      expect(filterReposSpy).toHaveBeenCalledTimes(2);
      expect(computeFacetCountsSpy).toHaveBeenCalledTimes(1);
      expect(sortFilteredReposSpy).toHaveBeenCalledTimes(3);
    } finally {
      window.requestIdleCallback = origRic;
      window.cancelIdleCallback = origCic;
    }
  });
});
