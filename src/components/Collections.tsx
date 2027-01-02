import { ArrowRight, ArrowUpRight, Columns2, Search } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import groups from '../data/collections.json';
import type { LoadedCatalog } from '../data/loadCatalog';
import { useResolvedRepos } from '../hooks/useResolvedRepos';
import { safeHttpUrl } from '../data/safeUrl';
import { MAX_COMPARE, resolveNames } from '../data/library';
import type { RepoRecord } from '../types/catalog';
import { Share, ToolActions, useSelection } from './ToolActions';

interface Props {
  catalog: LoadedCatalog;
  collection: string;
  onSelect: (id: string) => void;
  onInspect: (repo: RepoRecord) => void;
  onCompare: () => void;
}

export function Collections({ catalog, collection, onSelect, onInspect, onCompare }: Props) {
  const { lang, setPicked, picked } = useSelection();
  const heading = useRef<HTMLHeadingElement>(null);
  const zh = lang === 'zh';
  const [term, setTerm] = useState('');
  const menu = useRef<HTMLElement>(null);
  const visible = groups.filter(g => !term.trim() ||
    [g.zh, g.en, g.id, g.descriptionZh, g.descriptionEn, ...g.items.map(item => item.name)]
      .some(text => text.toLowerCase().includes(term.trim().toLowerCase())));
  const group = visible.find(g => g.id === collection) ?? visible[0] ?? groups[0];
  useLayoutEffect(() => {
    const nav = menu.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current]');
    if (nav && current && (current.offsetTop < nav.scrollTop ||
        current.offsetTop + current.offsetHeight > nav.scrollTop + nav.clientHeight)) {
      nav.scrollTop = current.offsetTop - nav.clientHeight / 2;
    }
  }, [group.id, term]);
  const itemNames = useMemo(() => group.items.map(item => item.name), [group.id]);
  const { map: repoByName, loading: resolving } = useResolvedRepos(catalog, itemNames);
  const tools = resolveNames(itemNames, repoByName);
  const select = (id: string) => {
    onSelect(id);
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  };
  function compare() {
    const names = tools.slice(0, MAX_COMPARE).map(r => r.fullNameLower);
    if (picked.some(name => !names.includes(name)) && !window.confirm(zh
      ? '用本专题的工具替换当前对比列表？' : 'Replace the current comparison with this collection?')) return;
    setPicked(names);
    onCompare();
  }
  return (
    <>
      <div className="view-heading">
        <h1>{zh ? '精选专题' : 'Collections'}</h1>
        <p>{zh ? '按用途挑选软件，查看每个工具适合做什么。' : 'Explore tools by task and see where each one fits.'}</p>
      </div>
      <div className="collection-layout">
        <div className="collection-picker">
          <label className="facet-find collection-find">
            <Search size={16} aria-hidden />
            <input type="search" value={term} onChange={e => setTerm(e.target.value)}
              aria-label={zh ? '搜索专题或工具' : 'Find a collection or tool'}
              placeholder={zh ? '搜索专题或工具' : 'Find a collection or tool'} />
          </label>
          <p className="collection-count" role="status">
            {zh ? '专题' : 'Collections'} · {term ? visible.length + ' / ' : ''}{groups.length}
          </p>
          {!!visible.length && <select className="collection-select" aria-label={zh ? '选择专题' : 'Choose a collection'} value={group.id}
            onChange={e => select(e.target.value)}>
            {visible.map(g => <option key={g.id} value={g.id}>{g[lang]}</option>)}
          </select>}
          <nav ref={menu} className="collection-nav" aria-label={zh ? '专题目录' : 'Collections'}>
            {visible.map(g =>
              <button key={g.id} aria-current={group.id === g.id ? 'true' : undefined} type="button" onClick={() => select(g.id)}>
                <span>{String(groups.indexOf(g) + 1).padStart(2, '0')}</span>{g[lang]}
              </button>)}
          </nav>
        </div>
        {!visible.length ? <div className="empty-library">
          <p>{zh ? '没有找到匹配的专题。请尝试其他关键词或项目名。' : 'No matching collection. Try a different term or project name.'}</p>
          <button type="button" className="action" onClick={() => setTerm('')}>{zh ? '清除搜索' : 'Clear search'}</button>
        </div> : <section className="min-w-0" aria-labelledby="set-title">
          <div className="section-line">
            <h2 id="set-title" className="font-display text-2xl" tabIndex={-1} ref={heading}>{group[lang]}</h2>
            <div className="tool-actions">
              <Share params={new URLSearchParams({ tab: 'collections', set: group.id })} />
              <button className="action primary" type="button" disabled={tools.length < 2} onClick={compare}>
                <Columns2 size={15} aria-hidden />{zh ? '对比本组' : 'Compare set'}
              </button>
            </div>
          </div>
          <p className="section-copy">{zh ? group.descriptionZh : group.descriptionEn}</p>
          {tools.map(repo => {
            const item = group.items.find(entry => entry.name.toLowerCase() === repo.fullNameLower)!;
            const guide = safeHttpUrl(item.guide);
            const href = guide || safeHttpUrl(repo.url);
            return (
              <article className="selection-row" key={repo.fullName}>
                <div>
                  <button type="button" className="project-name" onClick={() => onInspect(repo)}>
                    {repo.fullName} <ArrowRight size={15} aria-hidden />
                  </button>
                  <p className="mt-1 text-sm leading-6">{item[lang]}</p>
                  <p className="meta-line collection-links">
                    {[zh ? repo.platformNameZh : repo.platformNameEn, repo.language, repo.license].filter(Boolean).join(' · ')}
                    {href && <a target="_blank" rel="noopener noreferrer" href={href}>
                      {guide ? (zh ? '使用文档' : 'Guide') : (zh ? '项目主页' : 'Project')}<ArrowUpRight size={13} aria-hidden />
                      <span className="sr-only"> {repo.fullName}</span>
                    </a>}
                  </p>
                </div>
                <ToolActions repo={repo} />
              </article>
            );
          })}
          {!resolving && tools.length < group.items.length && <p role="status">{zh ? '本期索引缺少部分条目。' : 'Some tools are missing from this snapshot.'}</p>}
        </section>}
      </div>
    </>
  );
}
