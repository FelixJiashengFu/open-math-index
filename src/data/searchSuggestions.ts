import type { CatalogMeta, Lang, RepoRecord } from '../types/catalog';
import { SOURCE_LABELS } from '../i18n/translations';
import { COLLECTION_INDEX as groups } from './collectionIndex';
import { SYNONYM_GROUPS } from './searchEngine';
import { queryParts } from './searchQuery';

export type Suggestion =
  | { kind: 'query'; label: string; detail: string; query: string }
  | { kind: 'collection'; label: string; detail: string; id: string }
  | { kind: 'tool'; label: string; detail: string; repo: RepoRecord };

const presence = [
  ['license', '许可信息', 'License'], ['release', '版本标记', 'Release tag'],
  ['install', '安装命令', 'Install command'], ['zh', '人工中文简介', 'Curated Chinese summary'],
  ['topics', '项目标签', 'Topic tags'], ['homepage', '工具主页', 'Homepage'],
];

function choices(op: string, meta: CatalogMeta, lang: Lang): string[][] | undefined {
  const zh = lang === 'zh';
  switch (op) {
    case 'has': return presence.map(([value, cn, en]) => [value, zh ? cn : en]);
    case 'domain':
    case 'dom': return meta.domains.map(d => [d.id, zh ? d.name_zh : d.name_en, zh ? d.name_en : d.name_zh]);
    case 'platform':
    case 'plat': return meta.platforms?.map(p => [p.id, zh ? p.name_zh : p.name_en, zh ? p.name_en : p.name_zh]);
    case 'source': return meta.sources.map(id => [id, SOURCE_LABELS[id]?.[lang] ?? id]);
    case 'lic':
    case 'license': return meta.licenses.filter(l => l.name !== 'Unspecified').map(l => [l.name, zh ? '许可证' : 'License']);
    case 'lang':
    case 'language': return meta.languages.map(l => [l.name, zh ? '编程语言' : 'Language']);
    case 'metric': return [['stars', zh ? '星标' : 'Stars'], ['likes', zh ? '点赞' : 'Likes'], ['citations', zh ? '被引' : 'Citations']];
  }
}

/** Suggestions come from metadata and the already ranked result page. Never scan the full catalog here. */
export function searchSuggestions(draft: string, lang: Lang, meta: CatalogMeta, hits: RepoRecord[]): Suggestion[] {
  const zh = lang === 'zh';
  const q = draft.trim().toLowerCase();
  if (!q || q.length > 256 || /\s$/.test(draft)) return [];
  const last = queryParts(draft).at(-1);
  if (!last) return [];
  const operator = /^(-?)([a-z]+):["“]?([^"”]*)$/i.exec(last.raw);
  if (operator) {
    const [, minus, op, suffix] = operator;
    const prefix = draft.slice(0, -last.raw.length);
    const value = suffix.toLowerCase();
    const options = choices(op.toLowerCase(), meta, lang);
    if (options) return options.filter(([id, label, alias]) => id.toLowerCase() !== value &&
      (!value || id.toLowerCase().includes(value) || (alias && (label + ' ' + alias).toLowerCase().includes(value))))
      .sort(([a], [b]) => Number(b.toLowerCase().startsWith(value)) - Number(a.toLowerCase().startsWith(value)))
      .slice(0, 5).map(([id, detail]) => {
        const label = minus + op + ':' + (/\s/.test(id) ? '"' + id + '"' : id);
        return { kind: 'query', label, detail, query: prefix + label };
      });
  }

  const suggestions: Suggestion[] = [];
  if (!last.op && !last.negated && !last.quoted && (q.length > 1 || /[一-鿿]/.test(q))) {
    const group = groups.find(g => [g.zh, g.en, g.id].some(label => label.toLowerCase().includes(q)));
    if (group) suggestions.push({ kind: 'collection', id: group.id, label: group[lang], detail: zh ? '精选专题' : 'Collection' });
    const terms = SYNONYM_GROUPS.filter(g => g.some(t => t.startsWith(q) && t !== q) && !g.includes(q));
    for (const termsGroup of terms.slice(0, 2)) {
      const term = termsGroup.find(t => t.startsWith(q))!;
      const alias = termsGroup.find(t => /[一-鿿]/.test(t) !== /[一-鿿]/.test(term));
      suggestions.push({ kind: 'query', label: term, query: term, detail: alias ?? (zh ? '数学术语' : 'Math term') });
    }
  }
  if (q.length >= 2 || /[一-鿿]/.test(q)) {
    for (const repo of hits.slice(0, 3)) {
      suggestions.push({ kind: 'tool', label: repo.fullName, repo,
        detail: repo.language === 'Other' ? (zh ? repo.platformNameZh : repo.platformNameEn) : repo.language });
    }
  }
  return suggestions.slice(0, 5);
}
