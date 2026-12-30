// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hydrateCatalog, type LoadedCatalog } from '../data/loadCatalog';
import { CompareView } from '../components/CompareView';
import { SelectionContext, type Selection } from '../components/ToolActions';
import type { CatalogMeta, Lang } from '../types/catalog';

function buildTestCatalog(): LoadedCatalog {
  const meta: CatalogMeta = {
    v: 2,
    generated_at: '2026-01-01T00:00:00Z',
    next_scheduled_sync: '2026-01-08T00:00:00Z',
    run_mode: 'full',
    total_repos: 5,
    total_candidates_scanned: 5,
    filtered_out_count: 0,
    weekly_new_count: 0,
    weekly_rising_count: 0,
    niche_gems_count: 0,
    domains: [
      {
        id: 'algebra',
        name_zh: '代数',
        name_en: 'Algebra',
        desc_zh: '代数工具',
        desc_en: 'Algebra tools',
        icon: 'sigma',
        count: 5,
        subcategories: [
          { id: 'cas', name_zh: '符号计算', name_en: 'Symbolic Computation', count: 5 },
        ],
      },
    ],
    platforms: [{ id: 'github', name_zh: 'GitHub', name_en: 'GitHub', count: 5 }],
    languages: [{ name: 'Python', count: 5 }],
    licenses: [{ name: 'MIT', count: 5 }],
    sources: ['github_search'],
    channel_stats: { github_search: 5 },
  };

  const makeRow = (fullName: string, desc: string) => [
    fullName,
    desc,
    500,
    50,
    0,
    0,
    10,
    '2025-12-01',
    0,
    0,
    1,
    [0],
    1,
    ['math'],
    'https://example.org',
    'v1.0.0',
    5,
    80,
    0,
    `https://github.com/${fullName}`,
    '',
  ];

  const rows = [
    makeRow('org/en-only', 'English fallback symbolic math solver'),
    makeRow('org/en-same', 'English fallback symbolic math solver'),
    makeRow('org/zh-localized', 'English original description'),
    makeRow('org/no-desc', ''),
    makeRow('org/cjk-desc', '纯中文数学库简介'),
  ];

  const descZhMap: Record<string, string> = {
    'org/zh-localized': '本地化中文符号计算库',
  };

  return hydrateCatalog(meta, { v: 2, fields: [], rows }, descZhMap);
}

function makeSelection(lang: Lang, picked: string[]): Selection {
  return {
    lang,
    picked,
    setPicked: vi.fn(),
    library: {
      names: [],
      searches: [],
      notes: {},
      temporary: false,
      toggleSaved: vi.fn(),
      applyMergedLibrary: vi.fn(),
      toggleSearch: vi.fn(),
      editNote: vi.fn(),
    },
  };
}

describe('CompareView BilingualDescription integration', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
  });

  function renderCompare(lang: Lang, picked: string[], catalog = buildTestCatalog()) {
    act(() => {
      root.render(
        <SelectionContext.Provider value={makeSelection(lang, picked)}>
          <CompareView
            catalog={catalog}
            onInspect={vi.fn()}
            onBrowse={vi.fn()}
            onExport={vi.fn()}
          />
        </SelectionContext.Provider>
      );
    });
  }

  function findDescriptionRow(): HTMLTableRowElement | undefined {
    const rows = Array.from(container.querySelectorAll<HTMLTableRowElement>('tbody tr'));
    return rows.find((row) => {
      const header = row.querySelector('th')?.textContent?.trim();
      return header === '简介' || header === 'Description';
    });
  }

  it('sets lang="en" on English fallback descriptions in Chinese mode and omits lang on Chinese and empty cells', () => {
    renderCompare('zh', ['org/en-only', 'org/zh-localized', 'org/no-desc']);

    const descRow = findDescriptionRow();
    expect(descRow).toBeDefined();
    const cells = Array.from(descRow!.querySelectorAll('td'));
    expect(cells).toHaveLength(3);

    // 1. English fallback description in Chinese mode -> lang="en"
    const enParagraph = cells[0].querySelector('p');
    expect(enParagraph).not.toBeNull();
    expect(enParagraph?.textContent).toBe('English fallback symbolic math solver');
    expect(enParagraph?.getAttribute('lang')).toBe('en');
    expect(enParagraph?.className).toContain('m-0');

    // 2. Chinese localized description in Chinese mode -> no lang override
    const zhParagraph = cells[1].querySelector('p');
    expect(zhParagraph).not.toBeNull();
    expect(zhParagraph?.textContent).toBe('本地化中文符号计算库');
    expect(zhParagraph?.hasAttribute('lang')).toBe(false);
    expect(zhParagraph?.className).toContain('m-0');

    // 3. Empty description in Chinese mode -> empty fallback label with no lang override
    const emptyParagraph = cells[2].querySelector('p');
    expect(emptyParagraph).not.toBeNull();
    expect(emptyParagraph?.hasAttribute('lang')).toBe(false);
    expect(emptyParagraph?.querySelector('.meta-line')?.textContent).toBe('未提供');
  });

  it('sets lang="zh-CN" on CJK-only descriptions in English mode and omits lang on English and empty cells', () => {
    renderCompare('en', ['org/en-only', 'org/cjk-desc', 'org/no-desc']);

    const descRow = findDescriptionRow();
    expect(descRow).toBeDefined();
    const cells = Array.from(descRow!.querySelectorAll('td'));
    expect(cells).toHaveLength(3);

    // 1. English description in English mode -> no lang override
    const enParagraph = cells[0].querySelector('p');
    expect(enParagraph).not.toBeNull();
    expect(enParagraph?.textContent).toBe('English fallback symbolic math solver');
    expect(enParagraph?.hasAttribute('lang')).toBe(false);

    // 2. CJK-only description in English mode -> lang="zh-CN"
    const cjkParagraph = cells[1].querySelector('p');
    expect(cjkParagraph).not.toBeNull();
    expect(cjkParagraph?.textContent).toBe('纯中文数学库简介');
    expect(cjkParagraph?.getAttribute('lang')).toBe('zh-CN');

    // 3. Empty description in English mode -> Unknown fallback with no lang override
    const emptyParagraph = cells[2].querySelector('p');
    expect(emptyParagraph).not.toBeNull();
    expect(emptyParagraph?.hasAttribute('lang')).toBe(false);
    expect(emptyParagraph?.querySelector('.meta-line')?.textContent).toBe('Unknown');
  });

  it('preserves differencesOnly string comparison for description cells', () => {
    // Different descriptions: Description row stays visible when differencesOnly is enabled
    renderCompare('zh', ['org/en-only', 'org/zh-localized']);
    const diffBtn = Array.from(container.querySelectorAll('button')).find(
      (btn) => btn.textContent?.trim() === '仅看差异'
    );
    expect(diffBtn).toBeDefined();
    act(() => {
      diffBtn!.click();
    });
    const descRow = findDescriptionRow();
    expect(descRow).toBeDefined();
    const cells = Array.from(descRow!.querySelectorAll('td'));
    expect(cells[0].querySelector('p')?.getAttribute('lang')).toBe('en');
    expect(cells[1].querySelector('p')?.hasAttribute('lang')).toBe(false);

    // Identical descriptions: Description row is hidden when differencesOnly is enabled
    act(() => {
      root.unmount();
    });
    root = createRoot(container);
    renderCompare('zh', ['org/en-only', 'org/en-same']);
    const diffBtn2 = Array.from(container.querySelectorAll('button')).find(
      (btn) => btn.textContent?.trim() === '仅看差异'
    );
    expect(diffBtn2).toBeDefined();
    act(() => {
      diffBtn2!.click();
    });
    expect(findDescriptionRow()).toBeUndefined();
  });
});
