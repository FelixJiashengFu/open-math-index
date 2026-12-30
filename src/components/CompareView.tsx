import { useState, type ReactNode } from 'react';
import collections from '../data/collections.json';
import { safeHttpUrl } from '../data/safeUrl';
import { BilingualDescription } from './BilingualDescription';
import { ExternalIconLink } from './ExternalIconLink';
import { metricLabel } from './MetricValue';
import { Columns2, X } from 'lucide-react';
import { MAX_COMPARE, resolveNames } from '../data/library';
import type { LoadedCatalog } from '../data/loadCatalog';
import { SOURCE_LABELS } from '../i18n/translations';
import type { RepoRecord } from '../types/catalog';
import { compareParams } from '../hooks/useUrlFilters';
import { Share, ToolActions, useSelection } from './ToolActions';

const useCases = new Map(collections.flatMap(group => group.items.map(item => [item.name.toLowerCase(), item] as const)));

export function CompareBar({ onOpen }: { onOpen: () => void }) {
  const { picked, setPicked, lang } = useSelection();
  const zh = lang === 'zh';
  if (!picked.length) return null;
  return (
    <aside aria-label={zh ? '对比栏' : 'Comparison tray'} className="compare-bar">
      <button type="button" className="action primary" onClick={onOpen}>
        <Columns2 size={16} aria-hidden />
        <span aria-live="polite">{zh ? '查看对比' : 'Compare'} · {picked.length}/{MAX_COMPARE}</span>
      </button>
      <button type="button" className="action" onClick={() => setPicked([])}>
        <X size={14} aria-hidden />{zh ? '清空' : 'Clear'}
      </button>
    </aside>
  );
}

interface Props {
  catalog: LoadedCatalog;
  onInspect: (repo: RepoRecord) => void;
  onBrowse: () => void;
  onExport: (repos: RepoRecord[], format: 'csv' | 'json') => void;
}

export function CompareView({ catalog, onInspect, onBrowse, onExport }: Props) {
  const { picked, lang, setPicked } = useSelection();
  const zh = lang === 'zh';
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const tools = resolveNames(picked, catalog.repoByNameLower);
  const unknown = zh ? '未提供' : 'Unknown';
  const rows: [string, (r: RepoRecord) => string, ((r: RepoRecord, value: string) => ReactNode)?][] = [
    [zh ? '适用场景' : 'Use case', r => useCases.get(r.fullNameLower)?.[lang] ?? ''],
    [zh ? '平台' : 'Platform', r => zh ? r.platformNameZh : r.platformNameEn],
    [zh ? '编程语言' : 'Language', r => r.language],
    [zh ? '许可证' : 'License', r => r.license],
    [zh ? '版本标记' : 'Release tag', r => r.releaseTag],
    [zh ? '最近更新' : 'Updated', r => r.isArchived ? (zh ? '已归档' : 'Archived')
      : r.pushedDays >= 9000 ? '' : r.pushedDays === 0 ? (zh ? '同步当天' : 'On sync date')
        : r.pushedDays + (zh ? ' 天前' : r.pushedDays === 1 ? ' day ago' : ' days ago')],
    [zh ? '关注指标' : 'Engagement', r => r.isNonGithub && !r.stars ? ''
      : metricLabel(r.metric, lang) + ' · ' + r.stars.toLocaleString()],
    [zh ? '所属领域' : 'Fields', r => catalog.meta.domains.filter((_, i) => ((r.domMask || 1 << r.primaryDomIdx) & (1 << i)) !== 0)
      .map(d => zh ? d.name_zh : d.name_en).join(' · ')],
    [zh ? '子方向' : 'Subfields', r => r.subIdxs.map(i => catalog.subcategories[i])
      .filter(Boolean).map(s => zh ? s.name_zh : s.name_en).join(' · ')],
    [zh ? '收录来源' : 'Sources', r => catalog.meta.sources.filter((_, i) => (r.srcMask & (1 << i)) !== 0)
      .map(s => SOURCE_LABELS[s]?.[lang] || s).join(' · ')],
    [
      zh ? '简介' : 'Description',
      r => zh ? catalog.descZhMap[r.fullNameLower] || r.desc : r.desc,
      (_, text) => (
        <BilingualDescription
          fallbackDesc={text}
          catalog={catalog}
          lang={lang}
          bilingualDesc={false}
          primaryClassName="m-0"
          emptyFallback={<span className="meta-line">{unknown}</span>}
        />
      ),
    ],
  ];
  const visibleRows = rows.map(([label, value, renderCell]) => ({ label, values: tools.map(value), renderCell }))
    .filter((row, index) => (index > 0 || row.values.some(Boolean)) &&
      (!differencesOnly || tools.length < 2 || new Set(row.values).size > 1));
  return (
    <>
      <div className="view-heading">
        <h1>{zh ? '工具对比' : 'Compare tools'}</h1>
        <p>{zh ? '最多同时查看 4 个工具。更新天数以本次同步为准，不同平台的关注指标不可直接比较。'
          : 'Compare up to 4 tools. Ages are relative to the snapshot. Engagement metrics differ by platform.'}</p>
      </div>
      <div className="section-line mb-5">
        <button type="button" className="action primary" onClick={onBrowse}>{zh ? '返回工具库' : 'Back to catalog'}</button>
        {tools.length > 0 && <div className="tool-actions">
          {tools.length >= 2 && <button className="action" type="button" aria-pressed={differencesOnly}
            onClick={() => setDifferencesOnly(value => !value)}>{zh ? '仅看差异' : 'Differences only'}</button>}
          <Share params={compareParams(picked)} />
          <button type="button" className="action" onClick={() => onExport(tools, 'csv')}>{zh ? '导出对比 CSV' : 'Export CSV'}</button>
          <button type="button" className="action" onClick={() => onExport(tools, 'json')}>{zh ? '导出对比 JSON' : 'Export JSON'}</button>
        </div>}
      </div>
      {picked.filter(n => !catalog.repoByNameLower.has(n)).map(n =>
        <p key={n} className="my-3 break-all">{n} · {zh ? '本期未收录' : 'Missing from this snapshot'}
          <button type="button" className="action" onClick={() => setPicked(picked.filter(x => x !== n))}>{zh ? '移除' : 'Remove'}</button>
        </p>)}
      {tools.length < 2 && <p className="section-copy">{zh ? '在工具或专题旁点「对比」，选两项即可并排查看。' : 'Choose Compare on at least two tools to see them side by side.'}</p>}
      {tools.length > 0 && (
        <div className="table-scroll" tabIndex={0} role="region" aria-label={zh ? '横向滚动对比表' : 'Scrollable comparison'}>
          <table className="compare-table">
            <caption className="sr-only">{zh ? '按元数据对比工具' : 'Tool metadata comparison'}</caption>
            <thead>
              <tr><th scope="col">{zh ? '工具' : 'Tool'}</th>
                {tools.map(repo => <th key={repo.id} scope="col">
                  <div className="compare-name">
                    <button className="project-name" type="button" onClick={() => onInspect(repo)}>{repo.fullName}</button>
                    {safeHttpUrl(repo.url) && <ExternalIconLink href={safeHttpUrl(repo.url)}
                      label={(zh ? '打开项目 ' : 'Open project ') + repo.fullName} />}
                  </div>
                  <div className="mt-2"><ToolActions repo={repo} /></div>
                </th>)}
              </tr>
            </thead>
            <tbody>
              {visibleRows.map(({ label, values, renderCell }) => <tr key={label}>
                <th scope="row">{label}</th>
                {tools.map((repo, i) => <td key={repo.id}>{renderCell ? renderCell(repo, values[i]) : (values[i] || <span className="meta-line">{unknown}</span>)}</td>)}
              </tr>)}
              {!visibleRows.length && <tr><td colSpan={tools.length + 1}>
                {zh ? '这些字段的值均相同。' : 'All compared fields have the same values.'}
              </td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
