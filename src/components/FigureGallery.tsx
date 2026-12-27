import { memo, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Lang } from '../types/catalog';
import { Figure } from './Figure';

function point(x: number, y: number) {
  return x.toFixed(1) + ',' + y.toFixed(1);
}

// Integrate the Lorenz equations with RK4, skip the transient and plot (x, z).
// These figures are built only when selected, never during catalog filtering.
type Vector = [number, number, number];
function velocity([x, y, z]: Vector): Vector {
  return [10 * (y - x), x * (28 - z) - y, x * y - (8 / 3) * z];
}
function advance([x, y, z]: Vector, [a, b, c]: Vector, h: number): Vector {
  return [x + h * a, y + h * b, z + h * c];
}

const Attractor = memo(function Attractor() {
  let p: Vector = [1, 1, 1];
  const h = 0.01;
  const path: string[] = [];
  for (let i = 0; i < 9800; i++) {
    const a = velocity(p);
    const b = velocity(advance(p, a, h / 2));
    const c = velocity(advance(p, b, h / 2));
    const d = velocity(advance(p, c, h));
    p = p.map((x, j) => x + (a[j] + 2 * b[j] + 2 * c[j] + d[j]) * h / 6) as Vector;
    if (i > 1600) path.push(point(212 + 9.3 * p[0], 293 - 5.75 * p[2]));
  }
  return <svg aria-hidden viewBox="0 0 424 304" className="specimen" fill="none">
    <polyline points={path.join(' ')} stroke="currentColor" strokeWidth=".8" strokeOpacity=".82" />
  </svg>;
});

const Waves = memo(function Waves() {
  // Odd harmonics of a square wave. Each row adds one term, from back to front.
  const sum = new Float64Array(401);
  return <svg aria-hidden viewBox="0 0 424 304" className="specimen" fill="none">
    {Array.from({ length: 21 }, (_, i) => {
      const k = 2 * i + 1;
      const line = Array.from(sum, (y, j) => {
        const x = j / (sum.length - 1);
        sum[j] = y + 4 / Math.PI * Math.sin(4 * Math.PI * k * x) / k;
        return point(100 + x * 310 - i * 4.25, 82 + 8.1 * i - 25 * x - 40 * sum[j]);
      });
      return <polyline key={i} points={line.join(' ')} stroke="currentColor" strokeLinejoin="round"
        strokeOpacity={.36 + i * .032} strokeWidth={i === 20 ? 2.15 : 1.25} />;
    })}
  </svg>;
});

const Density = memo(function Density() {
  // Parallel projection of a bivariate Gaussian density, scaled to unit peak.
  const project = (x: number, y: number) => {
    const z = Math.exp(-.5 * (x * x + y * y - .8 * x * y) / .84);
    return point(212 + 37 * x - 23 * y, 194 + 11 * x + 16 * y - 157 * z);
  };
  return <svg aria-hidden viewBox="0 0 424 304" className="specimen" fill="none">
    {Array.from({ length: 44 }, (_, i) => {
      const y = (i / 43 - .5) * 6.5;
      const line = Array.from({ length: 121 }, (_, j) => project((j / 120 - .5) * 6.5, y));
      return <path key={i} d={'M' + line.join(' L')} stroke="currentColor"
        fill="var(--bg-canvas)" strokeWidth="1.35" strokeOpacity={.4 + i * .014} />;
    })}
  </svg>;
});

const figures = [
  { id: 'geometry', zh: '三叶结 · 几何计算', en: 'Trefoil · Geometry', Graphic: Figure },
  { id: 'ode-solvers', zh: '洛伦兹吸引子 · 常微分方程', en: 'Lorenz attractor · ODEs', Graphic: Attractor },
  { id: 'frequency-analysis', zh: '方波重构 · 频谱分析', en: 'Square wave · Fourier series', Graphic: Waves },
  { id: 'uncertainty', zh: '联合分布 · 不确定度', en: 'Joint density · Uncertainty', Graphic: Density },
];

export function FigureGallery({ lang, onOpenSet }: { lang: Lang; onOpenSet: (id: string) => void }) {
  const [index, setIndex] = useState(0);
  const { id, Graphic } = figures[index];
  const zh = lang === 'zh';
  const shift = (step: number) => setIndex(i => (i + step + figures.length) % figures.length);
  return <div className="figure-gallery" role="group" aria-label={zh ? '图解专题' : 'Illustrated collections'}>
    <button type="button" className="figure-link" onClick={() => onOpenSet(id)}>
      <Graphic />
      <span aria-live="polite">{figures[index][lang]} <ArrowUpRight size={14} aria-hidden /></span>
    </button>
    <div className="figure-controls">
      <button type="button" onClick={() => shift(-1)} aria-label={zh ? '上一幅图' : 'Previous figure'}><ChevronLeft size={16} aria-hidden /></button>
      <span>{index + 1} / {figures.length}</span>
      <button type="button" onClick={() => shift(1)} aria-label={zh ? '下一幅图' : 'Next figure'}><ChevronRight size={16} aria-hidden /></button>
    </div>
  </div>;
}
