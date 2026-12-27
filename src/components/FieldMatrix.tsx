import { useRef, useState, type KeyboardEvent } from 'react';
import type { DomainMeta, Lang } from '../types/catalog';
import type { fieldOverlap } from '../data/fieldOverlap';

type Pair = [number, number];
interface Props {
  domains: DomainMeta[];
  lang: Lang;
  data: ReturnType<typeof fieldOverlap>;
  pair: Pair;
  select: (pair: Pair) => void;
}
const number = (i: number) => String(i + 1).padStart(2, '0');

export function FieldMatrix({ domains, lang, data, pair, select }: Props) {
  const zh = lang === 'zh';
  const { counts, peak } = data;
  const [a, b] = pair;
  const table = useRef<HTMLTableElement>(null);
  const [hover, setHover] = useState<Pair | null>(null);
  const [row, column] = hover ?? pair;
  const name = (i: number) => zh ? domains[i].name_zh : domains[i].name_en;
  const label = (i: number, j: number) => name(i) + ' × ' + name(j) + ' · ' + counts[i][j].toLocaleString();

  // One tab stop for the matrix. Skip the diagonal and wrap at the edges.
  function move(e: KeyboardEvent, i: number, j: number) {
    const size = domains.length;
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft');
    const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp');
    if (!dx && !dy) return;
    e.preventDefault();
    do {
      i = (i + size + dy) % size;
      j = (j + size + dx) % size;
    } while (i === j);
    setHover(null);
    select([i, j]);
    table.current?.querySelector<HTMLButtonElement>('[data-cell="' + i + '-' + j + '"]')?.focus();
  }

  return (
    <div className="field-matrix">
      <table ref={table} onMouseLeave={() => setHover(null)}>
        <caption className="sr-only">{zh ? '两个领域共同收录的工具数，用方向键切换。' : 'Tools in both fields. Use arrow keys to move.'}</caption>
        <thead><tr>
          <th scope="col">{zh ? '数学领域' : 'Field'}</th>
          {domains.map((d, i) => <th key={d.id} scope="col" className={i === column ? 'marked' : ''} title={name(i)}>
            <span aria-hidden>{number(i)}</span><span className="sr-only">{name(i)}</span>
          </th>)}
        </tr></thead>
        <tbody>{domains.map((d, i) => (
          <tr key={d.id}>
            <th scope="row" className={i === row || i === column ? 'marked' : ''} title={name(i)}>
              <span className="axis-id">{number(i)}</span>{name(i)}
            </th>
            {domains.map((other, j) => {
              if (i === j) return <td key={other.id}><span className="matrix-diagonal" aria-hidden /></td>;
              const intensity = counts[i][j] ? 8 + 92 * Math.sqrt(counts[i][j] / peak) : 0;
              const selected = i === a && j === b;
              return <td key={other.id}>
                <button type="button" data-cell={i + '-' + j} aria-pressed={selected} tabIndex={selected ? 0 : -1}
                  aria-label={label(i, j)} onKeyDown={e => move(e, i, j)}
                  className={i === row && j === column ? 'pointed' : ''}
                  style={{ background: 'color-mix(in srgb, var(--atlas-figure) ' + intensity + '%, var(--bg-surface-alt))' }}
                  onMouseEnter={() => setHover([i, j])} onClick={() => { setHover(null); select([i, j]); }} />
              </td>;
            })}
          </tr>
        ))}</tbody>
      </table>
      <div className="matrix-legend">
        <span>0</span><span className="matrix-spectrum" /><span>{peak.toLocaleString()}</span>
        <span>{zh ? '共同收录数 · 平方根色阶' : 'Shared tools · square root scale'}</span>
      </div>
      <p className="matrix-readout">{label(row, column)}</p>
    </div>
  );
}
