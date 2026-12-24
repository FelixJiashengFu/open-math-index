import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Search, X } from 'lucide-react';
import { t } from '../i18n/translations';
import type { CatalogMeta, Lang, PlatformMeta } from '../types/catalog';
import { Column } from './Frame';
import { Figure } from './Figure';
import { SearchGuide } from './SearchGuide';

const SEARCH_DEBOUNCE_MS = 150;

interface HeroProps {
  lang: Lang;
  meta: CatalogMeta;
  platforms: PlatformMeta[];
  query: string;
  resetVersion: number;
  onQueryChange: (q: string) => void;
  onRun: (q: string) => void;
  onSubmit: () => void;
  onOpenSet: (id: string) => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}

export function Hero({ lang, meta, platforms, query, resetVersion, onQueryChange, onRun: runExample, onSubmit, onOpenSet, inputRef }: HeroProps) {
  const [draft, setDraft] = useState(query);
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancel = () => {
    if (pending.current !== null) clearTimeout(pending.current);
    pending.current = null;
  };
  useEffect(() => {
    cancel();
    setDraft(query);
    return cancel;
  }, [query, resetVersion]);
  useEffect(() => {
    const restore = () => {
      cancel();
      setDraft(query);
    };
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [query]);

  const commit = (next: string) => {
    cancel();
    setDraft(next);
    if (next !== query) onQueryChange(next);
  };
  const onRun = (q: string) => {
    cancel();
    setDraft(q);
    runExample(q);
  };
  const zh = lang === 'zh';
  const count = platforms.filter(p => p.count > 0).length;
  const tools = meta.total_repos.toLocaleString('en-US');
  const subs = meta.domains.reduce((sum, d) => sum + d.subcategories.length, 0);
  const examples = zh ? ['符号计算', '线性代数', 'lang:julia'] : ['SymPy', 'linear algebra', 'lang:julia'];
  return (
    <section className="atlas-hero" aria-label={t(lang, 'statsSummary')}>
      <Column className="hero-layout">
        <div className="hero-copy">
          <div className="edition">
            <span className="issue-dot" />
            {zh ? '最近同步' : 'Last synced'} <time>{meta.generated_at.slice(0, 10)}</time>
          </div>
          <h1 className="font-display">
            {zh ? '开源数学软件图谱' : 'Open math software'}
          </h1>
          <p className="hero-stats">
            {zh ? <><b>{tools}</b> 个工具 · {count} 个平台 · {meta.domains.length} 个领域 · {subs} 个子方向</>
              : <><b>{tools}</b> tools across {count} platforms, {meta.domains.length} fields and {subs} subfields.</>}
          </p>
          <form role="search" className="search-box" onSubmit={e => { e.preventDefault(); commit(draft); onSubmit(); }}>
            <Search size={20} aria-hidden />
            <input ref={inputRef} type="text" enterKeyHint="search" inputMode="search"
              aria-label={t(lang, 'heroSearchLabel')} value={draft} autoComplete="off" spellCheck={false}
              placeholder={zh ? '搜索工具名、算法或编程语言' : 'Search tools or algorithms'}
              onChange={e => {
                const next = e.target.value;
                cancel();
                setDraft(next);
                if (!next) commit('');
                else pending.current = setTimeout(() => commit(next), SEARCH_DEBOUNCE_MS);
              }}
              onKeyDown={e => {
                if (e.key !== 'Escape' || e.nativeEvent.isComposing) return;
                if (draft) commit('');
                else e.currentTarget.blur();
              }} />
            {draft && <button type="button" className="clear-query" aria-label={t(lang, 'clearSearch')}
              onClick={() => { commit(''); inputRef.current?.focus(); }}><X size={16} /></button>}
            <button className="submit-query" type="submit" aria-label={zh ? '搜索' : 'Search'}>
              <span className="hidden sm:inline">{zh ? '搜索' : 'Search'}</span><ArrowRight size={17} aria-hidden />
            </button>
          </form>
          <div className="examples">
            <span>{zh ? '试试' : 'Try'}</span>
            {examples.map(q => <button type="button" key={q} onClick={() => onRun(q)}>{q}</button>)}
            <SearchGuide lang={lang} onRun={onRun} />
          </div>
        </div>
        <button type="button" className="figure-link" onClick={() => onOpenSet('geometry')}>
          <Figure />
          <span>{zh ? '几何计算专题' : 'Geometric computing'} <ArrowUpRight size={14} aria-hidden /></span>
        </button>
      </Column>
    </section>
  );
}
