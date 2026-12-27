import { Download } from 'lucide-react';
import { SearchBox } from './SearchBox';
import { t } from '../i18n/translations';
import type { CatalogMeta, Lang, PlatformMeta, RepoRecord } from '../types/catalog';
import { Column } from './Frame';
import { FigureGallery } from './FigureGallery';
import { SearchGuide } from './SearchGuide';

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
  hits: RepoRecord[];
  onInspect: (repo: RepoRecord) => void;
}

export function Hero(props: HeroProps) {
  const { lang, meta, platforms, onRun, onOpenSet } = props;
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
            {import.meta.env.MODE === 'pages' && !document.documentElement.hasAttribute('data-offline-catalog') &&
              <a className="offline-download" href="./OpenMathIndex-offline.zip" download>
                <Download size={14} aria-hidden />{zh ? '下载离线版' : 'Offline ZIP'}
              </a>}
          </div>
          <h1 className="font-display">
            {zh ? '开源数学软件图谱' : 'Open math software'}
          </h1>
          <p className="hero-stats">
            {zh ? <><b>{tools}</b> 个工具 · {count} 个平台 · {meta.domains.length} 个领域 · {subs} 个子方向</>
              : <><b>{tools}</b> tools across {count} platforms, {meta.domains.length} fields and {subs} subfields.</>}
          </p>
          <SearchBox {...props} />
          <div className="examples">
            <span>{zh ? '试试' : 'Try'}</span>
            {examples.map(q => <button type="button" key={q} onClick={() => onRun(q)}>{q}</button>)}
            <SearchGuide lang={lang} onRun={onRun} />
          </div>
        </div>
        <FigureGallery lang={lang} onOpenSet={onOpenSet} />
      </Column>
    </section>
  );
}
