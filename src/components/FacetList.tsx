import { useState, type ReactNode } from 'react';
import { ChevronDown, Search } from 'lucide-react';
import type { Lang } from '../types/catalog';
import { FilterGroup } from './FilterGroup';

export interface FacetOption {
  id: string;
  label: string;
  count?: number;
}

interface Props {
  label: string;
  lang: Lang;
  all: FacetOption;
  options: FacetOption[];
  selected: string;
  onSelect: (id: string) => void;
  limit?: number;
  footer?: ReactNode;
}

export function FacetList({ label, lang, all, options, selected, onSelect, limit, footer }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [search, setSearch] = useState('');
  const expandable = limit && options.length > limit;
  const searchable = expandable && options.length > 12;
  const zh = lang === 'zh';
  const term = expanded ? search.trim().toLowerCase() : '';
  const visible = term ? options.filter(o => (o.label + ' ' + o.id).toLowerCase().includes(term))
    : !expanded && expandable ? options.slice(0, limit) : options;
  // Deep links and uncommon choices must remain visible after collapsing.
  if (!expanded && expandable && !visible.some(o => o.id === selected)) {
    const active = options.find(o => o.id === selected);
    if (active) visible.push(active);
  }
  const row = (option: FacetOption) => {
    const active = option.id === selected;
    return <button type="button" className="facet-row" key={option.id} aria-pressed={active}
      title={option.label} onClick={() => onSelect(active ? all.id : option.id)}>
      <span>{option.label}</span>
      <span className="facet-total">{option.count?.toLocaleString() ?? '–'}</span>
    </button>;
  };
  return (
    <FilterGroup label={label} className="facet-group" footer={<>
      {expandable && <button type="button" className="facet-more" aria-expanded={expanded}
        onClick={() => { setExpanded(!expanded); setSearch(''); }}>
        {expanded ? (zh ? '收起' : 'Show less') : (zh ? '展开全部' : 'Show all') + ' · ' + options.length}
        <span className="sr-only"> {label}</span>
        <ChevronDown size={14} aria-hidden />
      </button>}
      {footer}
    </>}>
      {searchable && expanded && <label className="facet-find">
        <Search size={14} aria-hidden />
        <input type="search" placeholder={zh ? '查找' + label : 'Find ' + label.toLowerCase()}
          aria-label={(zh ? '查找' : 'Find ') + label} value={search} onChange={e => setSearch(e.target.value)} />
      </label>}
      {row(all)}
      {visible.length ? <div className={expanded ? 'facet-scroll' : undefined}>{visible.map(row)}</div>
        : <p className="facet-missing" role="status">{zh ? '没有匹配的选项' : 'No matching options'}</p>}
    </FilterGroup>
  );
}
