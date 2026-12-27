import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowRight, CornerDownLeft, Library, Search, SquareArrowOutUpRight, X } from 'lucide-react';
import { searchSuggestions, type Suggestion } from '../data/searchSuggestions';
import { t } from '../i18n/translations';
import type { CatalogMeta, Lang, RepoRecord } from '../types/catalog';

interface Props {
  lang: Lang;
  meta: CatalogMeta;
  query: string;
  resetVersion: number;
  inputRef: React.RefObject<HTMLInputElement | null>;
  hits: RepoRecord[];
  onQueryChange: (q: string) => void;
  onSubmit: () => void;
  onOpenSet: (id: string) => void;
  onInspect: (repo: RepoRecord) => void;
}

export function SearchBox({ lang, meta, query, resetVersion, inputRef, hits,
  onQueryChange, onSubmit, onOpenSet, onInspect }: Props) {
  const zh = lang === 'zh';
  const listId = useId();
  const [draft, setDraft] = useState(query);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(-1);
  const composing = useRef(false);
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
      setOpen(false);
    };
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, [query]);
  const options = useMemo(() =>
    searchSuggestions(draft, lang, meta, draft === query ? hits : []), [draft, lang, meta, query, hits]);
  const visible = open && options.length > 0;
  const active = visible && options[index];
  const close = () => { setOpen(false); setIndex(-1); };
  const commit = (next: string) => {
    cancel();
    setDraft(next);
    if (next !== query) onQueryChange(next);
  };
  const edit = (next: string) => {
    cancel();
    setDraft(next);
    setIndex(-1);
    setOpen(!composing.current);
    if (composing.current) return;
    if (!next) commit('');
    else pending.current = setTimeout(() => commit(next), 150);
  };
  const choose = (item: Suggestion) => {
    close();
    cancel();
    if (item.kind === 'tool') onInspect(item.repo);
    else if (item.kind === 'collection') onOpenSet(item.id);
    else {
      commit(item.query);
      inputRef.current?.focus({ preventScroll: true });
      onSubmit();
    }
  };

  return (
    <form role="search" className="search-box" onSubmit={e => {
      e.preventDefault();
      if (composing.current) return;
      close();
      commit(draft);
      onSubmit();
    }}>
      <Search size={20} aria-hidden />
      <input ref={inputRef} type="text" enterKeyHint="search" inputMode="search"
        aria-label={t(lang, 'heroSearchLabel')} value={draft} autoComplete="off" spellCheck={false}
        role="combobox" aria-expanded={visible} aria-autocomplete="list" aria-controls={visible ? listId : undefined}
        aria-activedescendant={active ? listId + '-' + index : undefined}
        placeholder={zh ? '搜索工具、算法或语言' : 'Find tools or algorithms'}
        onChange={e => edit(e.target.value)}
        onCompositionStart={() => { composing.current = true; cancel(); close(); }}
        onCompositionEnd={e => { composing.current = false; edit(e.currentTarget.value); }}
        onBlur={close} onClick={() => setOpen(true)}
        onKeyDown={e => {
          if (e.nativeEvent.isComposing || composing.current) return;
          if (e.key === 'Escape') {
            if (visible) close();
            else if (draft) commit('');
            else e.currentTarget.blur();
          } else if (e.key === 'Enter' && active) {
            e.preventDefault();
            choose(active);
          } else if (options.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            setOpen(true);
            const n = options.length;
            const next = e.key === 'ArrowDown' ? (index + 1) % n : (index <= 0 ? n - 1 : index - 1);
            setIndex(next);
            requestAnimationFrame(() => document.getElementById(listId + '-' + next)?.scrollIntoView({ block: 'nearest' }));
          }
        }} />
      {draft && <button type="button" className="clear-query" aria-label={t(lang, 'clearSearch')}
        onClick={() => { close(); commit(''); inputRef.current?.focus(); }}><X size={16} /></button>}
      <button className="submit-query" type="submit" aria-label={zh ? '搜索' : 'Search'}>
        <span className="hidden sm:inline">{zh ? '搜索' : 'Search'}</span><ArrowRight size={17} aria-hidden />
      </button>
      {visible && <ul className="search-suggestions" id={listId} role="listbox" aria-label={zh ? '搜索建议' : 'Search suggestions'}>
        {options.map((item, i) => {
          const Icon = item.kind === 'tool' ? SquareArrowOutUpRight : item.kind === 'collection' ? Library : Search;
          return <li role="option" id={listId + '-' + i} key={item.kind + '-' + item.label} aria-selected={index === i}
            onMouseDown={e => e.preventDefault()} onClick={() => choose(item)}>
            <Icon size={16} aria-hidden /><span>{item.label}</span><small>{item.detail}</small>
            {index === i && <CornerDownLeft size={14} aria-hidden />}
          </li>;
        })}
      </ul>}
    </form>
  );
}
