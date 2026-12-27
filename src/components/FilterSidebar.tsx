import { useLayoutEffect, useRef } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { modalPortal, useModalDialog } from '../hooks/useModalDialog';
import { SOURCE_LABELS, t } from '../i18n/translations';
import { FacetList, type FacetOption } from './FacetList';
import { Facet, type FacetCounts } from '../data/facets';
import type {
  CatalogMeta,
  FilterState,
  FreshnessFilter,
  Lang,
  PlatformMeta,
  QuickPreset,
  StarBucket,
} from '../types/catalog';

interface FilterSidebarProps {
  meta: CatalogMeta;
  counts: FacetCounts | null;
  totalMatches: number;
  platforms: PlatformMeta[];
  filters: FilterState;
  lang: Lang;
  version: string;
  onUpdate: (patch: Partial<FilterState>) => void;
  onReset: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function FilterSidebar({
  meta,
  counts,
  totalMatches,
  platforms,
  filters,
  lang,
  version,
  onUpdate,
  onReset,
  mobileOpen,
  onCloseMobile,
}: FilterSidebarProps) {
  const zh = lang === 'zh';
  const mobileDialog = useModalDialog(mobileOpen, onCloseMobile);
  const desktopRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (!mobileOpen) return;
    // Match Tailwind's lg breakpoint. A hidden modal would leave the page inert.
    const desktop = window.matchMedia('(min-width: 64rem)');
    const dismissOnDesktop = () => {
      if (!desktop.matches) return;
      onCloseMobile();
      // The mobile trigger is now hidden, so return focus to the desktop filters.
      requestAnimationFrame(() => desktopRef.current?.querySelector('button')?.focus({ preventScroll: true }));
    };
    dismissOnDesktop();
    desktop.addEventListener('change', dismissOnDesktop);
    return () => desktop.removeEventListener('change', dismissOnDesktop);
  }, [mobileOpen, onCloseMobile]);

  const presets: { id: QuickPreset; label: string }[] = [
    { id: 'all', label: t(lang, 'presetAll') },
    { id: 'beyond-github', label: t(lang, 'presetBeyondGithub') },
    { id: 'niche', label: t(lang, 'presetNiche') },
    { id: 'new', label: t(lang, 'presetNew') },
    { id: 'active90', label: t(lang, 'presetActive') },
    { id: 'joss', label: t(lang, 'presetJoss') },
    { id: 'systems', label: t(lang, 'presetSystems') },
    { id: 'awesome', label: t(lang, 'presetAwesome') },
  ];

  const total = (facet: number) => counts ? totalMatches + counts.extra[facet] : undefined;
  const ranked = (items: FacetOption[]) => items.sort((a, b) => (b.count ?? 0) - (a.count ?? 0));
  const languageOptions = ranked(meta.languages.map(({ name }, i) => ({
    id: name, label: name, count: counts?.languages[i],
  })));
  const licenseOptions = ranked(meta.licenses.map(({ name }, i) => ({
    id: name, label: name === 'Unspecified' && zh ? '未注明' : name, count: counts?.licenses[i],
  })));
  const selectedId = (options: FacetOption[], value: string) =>
    options.find(o => o.id.toLowerCase() === value.toLowerCase())?.id ?? value;

  const starBuckets: { id: StarBucket; label: string }[] = [
    { id: 'all', label: t(lang, 'starAll') },
    { id: '500+', label: t(lang, 'star500') },
    { id: '100-499', label: t(lang, 'star100') },
    { id: '20-99', label: t(lang, 'star20') },
    { id: '1-19', label: t(lang, 'star1') },
  ];

  const freshnessOptions: { id: FreshnessFilter; label: string }[] = [
    { id: 'all', label: t(lang, 'freshAll') },
    { id: '30d', label: t(lang, 'fresh30') },
    { id: '180d', label: t(lang, 'fresh180') },
    { id: '365d', label: t(lang, 'fresh365') },
  ];

  const renderContent = (isMobile: boolean) => (
    <div className="space-y-6 text-[13px]">
      <div className="sticky top-0 z-10 flex items-center justify-between bg-[var(--bg-surface)] py-2 lg:static lg:py-0 lg:bg-transparent">
        <h2 className="px-2.5 font-semibold text-sm">{t(lang, 'filtersBtn')}</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            className="press inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[12px] hover:bg-[var(--accent-primary-soft)] cursor-pointer"
            style={{ borderColor: 'var(--border-control)', color: 'var(--text-secondary)' }}
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>{t(lang, 'resetFilters')}</span>
          </button>
          {isMobile && (
            <button
              data-dialog-close
              type="button"
              onClick={onCloseMobile}
              aria-label={t(lang, 'close')}
              className="lg:hidden p-3 rounded-full border cursor-pointer"
              style={{ borderColor: 'var(--border-control)' }}
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <p className="facet-caption">{counts
        ? (zh ? '数字表示保留其他条件时的匹配数。' : 'Counts keep all other filters in place.')
        : (zh ? '正在计算匹配数…' : 'Calculating counts…')}</p>
      <FacetList label={t(lang, 'quickViews')} lang={lang}
        all={{ ...presets[0], count: counts?.preset.all }} selected={filters.preset}
        options={presets.slice(1).map(p => ({ ...p, count: counts?.preset[p.id] }))}
        onSelect={preset => onUpdate({ preset: preset as QuickPreset })} />

      <FacetList label={t(lang, 'languageFacet')} lang={lang} limit={8}
        all={{ id: '', label: t(lang, 'allLanguages'), count: total(Facet.lang) }}
        selected={selectedId(languageOptions, filters.lang)} options={languageOptions}
        onSelect={lang => onUpdate({ lang })} />

      {platforms.length > 1 && <FacetList label={t(lang, 'platformFacet')} lang={lang} limit={6}
        all={{ id: '', label: t(lang, 'allPlatforms'), count: total(Facet.platform) }}
        selected={filters.platform}
        options={ranked(platforms.map((p, i) => ({ id: p.id, label: zh ? p.name_zh : p.name_en, count: counts?.platforms[i] })))}
        onSelect={platform => onUpdate({ platform })} />}

      <FacetList label={t(lang, 'licenseFacet')} lang={lang} limit={6}
        all={{ id: '', label: t(lang, 'allLicenses'), count: total(Facet.license) }}
        selected={selectedId(licenseOptions, filters.license)} options={licenseOptions}
        onSelect={license => onUpdate({ license })} />

      <FacetList label={t(lang, 'freshnessFacet')} lang={lang}
        all={{ ...freshnessOptions[0], count: counts?.freshness.all }} selected={filters.freshness}
        options={freshnessOptions.slice(1).map(f => ({ ...f, count: counts?.freshness[f.id] }))}
        onSelect={freshness => onUpdate({ freshness: freshness as FreshnessFilter })}
        footer={<label className="facet-archived">
          <input type="checkbox" checked={filters.hideArchived}
            onChange={e => onUpdate({ hideArchived: e.target.checked })} />
          {t(lang, 'hideArchived')}
        </label>} />

      <FacetList label={t(lang, 'starBucket')} lang={lang}
        all={{ ...starBuckets[0], count: counts?.stars.all }} selected={filters.stars}
        options={starBuckets.slice(1).map(b => ({ ...b, count: counts?.stars[b.id] }))}
        onSelect={stars => onUpdate({ stars: stars as StarBucket })} />

      <FacetList label={t(lang, 'channelFacet')} lang={lang} limit={6}
        all={{ id: '', label: t(lang, 'allChannels'), count: total(Facet.source) }}
        selected={filters.source}
        options={ranked(meta.sources.map((id, i) => ({ id, label: SOURCE_LABELS[id]?.[lang] || id, count: counts?.sources[i] })))}
        onSelect={source => onUpdate({ source })} />

      {/* Search Operators & Synonyms Hint */}
      <div
        className="rounded-2xl border px-3 py-2.5 text-[11px] space-y-1.5"
        style={{ borderColor: 'var(--border-default)', backgroundColor: 'var(--bg-canvas)', color: 'var(--text-muted)' }}
      >
        <div className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
          {t(lang, 'searchTipsTitle')}
        </div>
        <p className="leading-relaxed">{t(lang, 'searchTipsBody')}</p>
        <div className="flex flex-wrap gap-1.5 font-mono-num text-[10px]">
          {['lang:python', 'stars:>500', 'license:mit', 'platform:gitlab', '-archived', lang === 'zh' ? '数论' : 'number theory'].map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => onUpdate({ q: ex })}
              className="inline-flex items-center min-h-6 min-w-6 px-2 py-1 rounded border hover:bg-[var(--accent-primary-soft)] cursor-pointer"
              style={{ borderColor: 'var(--border-control)', color: 'var(--text-secondary)' }}
            >
              {ex}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside ref={desktopRef} aria-label={t(lang, 'filtersBtn')} className="hidden lg:block w-60 shrink-0">
        <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto scroll-py-3 pr-2 pb-4">
          {renderContent(false)}
          <a
            href={`https://github.com/FelixJiashengFu/open-math-index/releases/tag/v${version}`}
            target="_blank"
            rel="noopener noreferrer"
            className="press mt-6 flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-[13px] font-medium"
            style={{ borderColor: 'var(--border-default)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }}
          >
            <span className="flex items-center gap-2">
              <span className="size-1.5 rounded-full" style={{ backgroundColor: 'var(--accent-green)' }} aria-hidden="true" />
              {t(lang, 'whatsNew')}
            </span>
            <span className="font-mono-num text-[12px]" style={{ color: 'var(--text-muted)' }}>
              v{version} ›
            </span>
          </a>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && modalPortal(
        <dialog
          {...mobileDialog}
          id="mobile-filter-drawer"
          aria-label={t(lang, 'filtersBtn')}
          className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden border-0 bg-transparent p-0 text-inherit open:flex backdrop:bg-transparent"
        >
          <div
            className="fixed inset-0 bg-black/45"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div
            className="relative w-72 max-w-[85vw] h-full p-4 overflow-y-auto overscroll-contain scroll-pt-16 scroll-pb-3 border-r z-10 rounded-r-3xl"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-default)',
            }}
          >
            {renderContent(true)}
            <div className="facet-apply">
              <button type="button" className="action primary" onClick={onCloseMobile}>
                {counts ? (zh ? '查看 ' + totalMatches.toLocaleString() + ' 项结果' : 'Show ' + totalMatches.toLocaleString() + ' results')
                  : (zh ? '返回结果' : 'Back to results')}
              </button>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
