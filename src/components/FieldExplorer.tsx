import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Grid3X3, X } from 'lucide-react';
import { fieldOverlap, pairExamples, withFields } from '../data/fieldOverlap';
import type { FieldOverlapData } from '../data/catalogWorker';
import type { LoadedCatalog } from '../data/loadCatalog';
import { modalPortal, useModalDialog } from '../hooks/useModalDialog';
import type { DomainMeta, FilterState, Lang, RepoRecord } from '../types/catalog';
import { FieldMatrix } from './FieldMatrix';

interface Props {
  domains: DomainMeta[];
  lang: Lang;
  catalog: LoadedCatalog;
  repos: RepoRecord[];
  totalMatches: number;
  filters: FilterState;
  busy: boolean;
  onApply: (q: string) => void;
}

export function FieldExplorer(props: Props) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const dialog = useModalDialog(open, close);
  const zh = props.lang === 'zh';
  if (props.domains.length < 2) return null;
  return <>
    <button type="button" aria-haspopup="dialog" disabled={props.busy} className="action explore-trigger"
      onClick={() => setOpen(true)}>
      <Grid3X3 aria-hidden size={16} />{zh ? '交叉探索' : 'Field overlaps'}
    </button>
    {open && modalPortal(<dialog {...dialog} className="field-dialog" aria-labelledby="overlap-title">
      <div className="section-line">
        <h2 id="overlap-title">{zh ? '交叉领域地图' : 'Field overlaps'}</h2>
        <button type="button" className="action" data-dialog-close onClick={close} aria-label={zh ? '关闭' : 'Close'}>
          <X size={18} aria-hidden />
        </button>
      </div>
      <ExplorerBody {...props} onApply={q => { close(); props.onApply(q); }} />
    </dialog>)}
  </>;
}

function ExplorerBody({ domains, catalog, repos, totalMatches, filters, lang, onApply }: Props) {
  const zh = lang === 'zh';
  const workerClient = catalog.workerClient ?? null;
  const syncData = useMemo(
    () => (workerClient ? null : fieldOverlap(repos, domains.length)),
    [workerClient, repos, domains.length],
  );
  const [workerOverlap, setWorkerOverlap] = useState<{ data: FieldOverlapData; totalCount: number } | null>(null);
  const overlapSeqRef = useRef(0);

  useEffect(() => {
    if (!workerClient) {
      setWorkerOverlap(null);
      return;
    }
    const seq = ++overlapSeqRef.current;
    let active = true;
    void workerClient.overlap(filters).then(
      (res) => {
        if (!active || seq !== overlapSeqRef.current) return;
        setWorkerOverlap(res);
        select(res.data.strongest);
      },
      () => {},
    );
    return () => {
      active = false;
    };
  }, [workerClient, filters]);

  const data = syncData ?? workerOverlap?.data ?? null;
  const matchCount = workerClient ? (workerOverlap?.totalCount ?? totalMatches) : repos.length;
  const [pair, select] = useState<[number, number]>(() => data?.strongest ?? [0, 1]);
  const [a, b] = pair;

  const syncExamples = useMemo(
    () => (workerClient ? null : pairExamples(repos, a, b)),
    [workerClient, repos, a, b],
  );
  const [workerExamples, setWorkerExamples] = useState<RepoRecord[]>([]);
  const examplesSeqRef = useRef(0);

  useEffect(() => {
    if (!workerClient || !data) return;
    const seq = ++examplesSeqRef.current;
    let active = true;
    void workerClient.pairExamples(filters, a, b).then(
      (res) => {
        if (active && seq === examplesSeqRef.current) setWorkerExamples(res);
      },
      () => {},
    );
    return () => {
      active = false;
    };
  }, [workerClient, data, filters, a, b]);

  if (!data) {
    return <p className="section-copy" role="status">{zh ? '正在计算交叉领域分布…' : 'Computing field overlaps…'}</p>;
  }

  const { counts, strongest: _strongest, multi } = data;
  const shared = counts[a][b];
  const union = counts[a][a] + counts[b][b] - shared;
  const percent = union ? (100 * shared / union).toFixed(1) + '%' : '–';
  const examples = syncExamples ?? workerExamples;
  const name = (i: number) => zh ? domains[i].name_zh : domains[i].name_en;
  const choices = domains.map((_, i) => i).filter(i => i !== a).sort((i, j) => counts[a][j] - counts[a][i]);
  if (!multi) return <p className="section-copy">{zh ? '当前结果没有同时属于两个领域的工具。请放宽筛选后重试。'
    : 'No tools in this result set span two fields. Try removing a filter.'}</p>;
  return <>
    <p className="overlap-intro">
      {zh ? <>当前 <b>{matchCount.toLocaleString()}</b> 项结果中，<b>{multi.toLocaleString()}</b> 项涉及多个领域。选择两个领域查看交集。</>
        : <>Of <b>{matchCount.toLocaleString()}</b> matches, <b>{multi.toLocaleString()}</b> span multiple fields. Pick two to explore their intersection.</>}
    </p>
    <div className="overlap-layout">
      <FieldMatrix data={data} domains={domains} pair={pair} lang={lang} select={select} />
      <div className="overlap-info">
        <label>{zh ? '领域 A' : 'Field A'}
          <select value={a} onChange={e => {
            const index = Number(e.target.value);
            select([index, index === b ? a : b]);
          }}>
            {domains.map((d, i) => <option key={d.id} value={i}>{name(i)}</option>)}
          </select>
        </label>
        <label>{zh ? '领域 B' : 'Field B'}
          <select value={b} onChange={e => select([a, Number(e.target.value)])}>
            {choices.map(i => <option key={domains[i].id} value={i}>{name(i)} · {counts[a][i].toLocaleString()}</option>)}
          </select>
        </label>
        <details className="overlap-ranking">
          <summary>{zh ? '查看领域 A 的全部交叉分布' : 'See all overlaps with field A'}</summary>
          {choices.map(i => <button key={domains[i].id} type="button" aria-pressed={i === b}
            onClick={e => {
              select([a, i]);
              const details = e.currentTarget.closest('details');
              if (details) { details.open = false; details.querySelector('summary')?.focus(); }
            }}>
            <span>{name(i)}</span><b>{counts[a][i].toLocaleString()}</b>
            <i aria-hidden style={{ width: (counts[a][i] / (counts[a][choices[0]] || 1) * 100) + '%' }} />
          </button>)}
        </details>
        <div className="overlap-stats" aria-live="polite" aria-atomic="true">
          <div><strong>{shared.toLocaleString()}</strong>{zh ? '共同收录' : 'In both fields'}</div>
          <div><strong>{percent}</strong>{zh ? '交集占并集' : 'Share of union'}</div>
        </div>
        <div className="overlap-parts">
          <div className="overlap-scale" aria-hidden>
            <span style={{ flexGrow: counts[a][a] - shared }} />
            <span style={{ flexGrow: shared }} />
            <span style={{ flexGrow: counts[b][b] - shared }} />
          </div>
          <p><span>{zh ? '仅 A' : 'A only'} · {(counts[a][a] - shared).toLocaleString()}</span>
            <span>{zh ? '仅 B' : 'B only'} · {(counts[b][b] - shared).toLocaleString()}</span></p>
        </div>
        <div className="overlap-examples">
          {shared ? <h3>{zh ? '按当前排序显示' : 'In current sort order'}</h3>
            : <p>{zh ? '这两个领域暂无共同收录的工具。' : 'No shared tools for this pair.'}</p>}
          {examples.map(r => <p key={r.id} title={r.fullName}><span>{r.fullName}</span><small>{r.language}</small></p>)}
        </div>
        <button type="button" className="action primary" disabled={!shared}
          onClick={() => onApply(withFields(filters.q, [domains[a].id, domains[b].id], filters.domain))}>
          {zh ? '查看 ' + shared.toLocaleString() + ' 个工具' : 'Show ' + shared.toLocaleString() + ' tools'}
          <ArrowRight size={16} aria-hidden />
        </button>
      </div>
    </div>
  </>;
}
