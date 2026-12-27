import type { LoadedCatalog } from './loadCatalog';
import type { FilterState, FreshnessFilter, QuickPreset, RepoRecord, StarBucket } from '../types/catalog';

// Each bit represents a control that can be changed independently. Changing
// the field also resets the subfield, so those controls share one bit.
export const Facet = {
  domain: 1, platform: 2, lang: 4, source: 8, license: 16,
  preset: 32, stars: 64, freshness: 128, archived: 256,
} as const;

const SYSTEMS = new Set(['rust', 'julia', 'c++', 'c', 'zig', 'fortran']);
const ageLimit = { all: Infinity, '30d': 30, '180d': 180, '365d': 365 };
const presetFlags: Record<QuickPreset, number> = {
  all: 0, 'beyond-github': 1, niche: 2, new: 4, active90: 8, joss: 16, systems: 32, awesome: 64,
};
function presets(r: RepoRecord) {
  return (r.isNonGithub ? presetFlags['beyond-github'] : 0) | (r.isNicheGem ? presetFlags.niche : 0)
    | (r.isNew ? presetFlags.new : 0) | (!r.isArchived && r.pushedDays <= 90 ? presetFlags.active90 : 0)
    | (r.isJoss ? presetFlags.joss : 0) | (SYSTEMS.has(r.langLower) ? presetFlags.systems : 0)
    | (r.isAwesome ? presetFlags.awesome : 0);
}

function bucket(r: RepoRecord): StarBucket | '' {
  if (r.metric !== 'stars' || r.stars < 1) return '';
  return r.stars >= 500 ? '500+' : r.stars >= 100 ? '100-499' : r.stars >= 20 ? '20-99' : '1-19';
}

/** Compile dictionary lookups once, including the missing-license slot at index 0. */
export function facetMatcher(catalog: LoadedCatalog, f: FilterState) {
  const domain = catalog.domainIdxById[f.domain];
  const sub = catalog.subIdxById[f.sub];
  const platform = catalog.platformIdxById[f.platform];
  const source = catalog.sourceIdxById[f.source];
  const domBit = Number.isInteger(domain) ? 1 << domain : 0;
  const srcBit = Number.isInteger(source) ? 1 << source : 0;
  const language = f.lang.toLowerCase();
  const langs = catalog.searchLabels.langs;
  const langPos = language && language !== 'other' ? langs.indexOf(language) : -1;
  const langIdx = langPos >= 0 && langs.lastIndexOf(language) === langPos ? langPos : -1;
  const license = f.license.toLowerCase();
  const preset = presetFlags[f.preset];
  const age = ageLimit[f.freshness];

  function inField(r: RepoRecord) {
    return !f.domain || !!((r.domMask || (1 << r.primaryDomIdx)) & domBit);
  }

  if (!f.domain && !f.sub && !f.platform && !f.source && !language && !license &&
      !preset && f.stars === 'all' && f.freshness === 'all') {
    return { inField, misses: f.hideArchived ? (r: RepoRecord) => r.isArchived ? Facet.archived : 0 : () => 0 };
  }

  function misses(r: RepoRecord) {
    let mask = 0;
    if (f.hideArchived && r.isArchived) mask |= Facet.archived;
    if (!inField(r) || (f.sub && (!Number.isInteger(sub) || !r.subIdxs.includes(sub)))) mask |= Facet.domain;
    if (f.platform && r.platformIdx !== platform) mask |= Facet.platform;
    if (f.source && !(r.srcMask & srcBit)) mask |= Facet.source;
    if (langIdx >= 0 ? r.langIdx !== langIdx : language && r.langLower !== language) mask |= Facet.lang;
    if (license && (r.licenseLower || 'unspecified') !== license) mask |= Facet.license;
    if (preset && !(presets(r) & preset)) mask |= Facet.preset;
    if (f.stars !== 'all' && bucket(r) !== f.stars) mask |= Facet.stars;
    if (r.pushedDays > age) mask |= Facet.freshness;
    return mask;
  }
  return { misses, inField };
}

export function createFacetCounts(catalog: LoadedCatalog) {
  return {
    // Extra matches from dropping just this control, in addition to the actual hits.
    extra: new Uint32Array(Facet.archived + 1),
    domains: new Uint32Array(catalog.meta.domains.length),
    subs: new Uint32Array(catalog.subcategories.length),
    subTotal: 0,
    platforms: new Uint32Array(catalog.platforms.length),
    languages: new Uint32Array(catalog.meta.languages.length),
    licenses: new Uint32Array(catalog.meta.licenses.length),
    sources: new Uint32Array(catalog.meta.sources.length),
    preset: { all: 0, 'beyond-github': 0, niche: 0, new: 0, active90: 0, joss: 0, systems: 0, awesome: 0 } as Record<QuickPreset, number>,
    stars: { all: 0, '500+': 0, '100-499': 0, '20-99': 0, '1-19': 0 } as Record<StarBucket, number>,
    freshness: { all: 0, '30d': 0, '180d': 0, '365d': 0 } as Record<FreshnessFilter, number>,
  };
}
export type FacetCounts = ReturnType<typeof createFacetCounts>;

function countBits(counts: Uint32Array, mask: number) {
  for (let bits = mask; bits; bits &= bits - 1) counts[31 - Math.clz32(bits & -bits)]++;
}

/** Called after the complete text query. A near miss can only change one facet. */
export function countCandidate(c: FacetCounts, r: RepoRecord, miss: number, inField: boolean) {
  if (miss) c.extra[miss]++;
  if (!miss || miss === Facet.domain) {
    countBits(c.domains, r.domMask || (1 << r.primaryDomIdx));
    if (inField) {
      c.subTotal++;
      for (const idx of r.subIdxs) c.subs[idx]++;
    }
  }
  if (!miss || miss === Facet.platform) c.platforms[r.platformIdx]++;
  if (!miss || miss === Facet.lang) c.languages[r.langIdx]++;
  if (!miss || miss === Facet.license) c.licenses[r.licIdx]++;
  if (!miss || miss === Facet.source) countBits(c.sources, r.srcMask);
  if (!miss || miss === Facet.preset) {
    const flags = presets(r);
    c.preset.all++;
    // Named counters avoid a dynamic property lookup per record per preset.
    if (flags & presetFlags['beyond-github']) c.preset['beyond-github']++;
    if (flags & presetFlags.niche) c.preset.niche++;
    if (flags & presetFlags.new) c.preset.new++;
    if (flags & presetFlags.active90) c.preset.active90++;
    if (flags & presetFlags.joss) c.preset.joss++;
    if (flags & presetFlags.systems) c.preset.systems++;
    if (flags & presetFlags.awesome) c.preset.awesome++;
  }
  if (!miss || miss === Facet.stars) {
    c.stars.all++;
    const group = bucket(r);
    if (group) c.stars[group]++;
  }
  if (!miss || miss === Facet.freshness) {
    c.freshness.all++;
    if (r.pushedDays <= 30) c.freshness['30d']++;
    if (r.pushedDays <= 180) c.freshness['180d']++;
    if (r.pushedDays <= 365) c.freshness['365d']++;
  }
}
