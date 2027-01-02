// Run from the repository root after npm ci: node scripts/test_search.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

const bundle = await build({
  stdin: {
    contents: [
      "export * from './src/data/loadCatalog.ts'",
      "export * from './src/data/searchEngine.ts'",
      "export * from './src/data/facets.ts'",
      "export * from './src/data/searchQuery.ts'",
      "export * from './src/data/fieldOverlap.ts'",
      "export * from './src/data/trigrams.ts'",
      "export * from './src/data/searchSuggestions.ts'",
    ].join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: 'esm',
  write: false,
});
const { mightContain, queryTrigrams, fieldOverlap, pairExamples, withFields, searchSuggestions, queryParts, hydrateCatalog, DEFAULT_FILTERS, createFacetCounts, Facet, filterRepos, sortFilteredRepos, computeFacetCounts, filterAndSortRepos, findSimilarRepos, highlightTerms, exportReposAsCsv } =
  await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
const read = name => JSON.parse(readFileSync('public/data/' + name + '.json', 'utf8'));
const search = (catalog, q, patch = {}) => filterAndSortRepos(catalog, { ...DEFAULT_FILTERS, q, ...patch });
const ids = records => records.map(r => r.id).sort((a, b) => a - b);

const mini = hydrateCatalog({
  domains: [
    { id: 'graphics', name_en: 'Visual tools', name_zh: '可视化', subcategories: [] },
    { id: 'stats', name_en: 'Statistics', name_zh: '统计', subcategories: [] },
  ],
  languages: [{ name: 'Python' }, { name: 'C++' }],
  licenses: [{ name: 'Unspecified' }, { name: 'MIT' }, { name: 'NOASSERTION' }],
  sources: ['topic', 'seed'],
  platforms: [{ id: 'github' }, { id: 'zenodo' }],
}, { rows: [
  // Full name, description, stars, forks, language, license, age, created, flags, domain, mask, subdomains, sources, topics ...
  ['a/chart', 'Draw bird maps', 10, 0, 0, 1, 20, '', 0, 0, 1, [1], 3, ['plots', 'maps'], 'https://example.com/', 'v1', 0, 95, 0, '', 'pip install chart'],
  ['b/bird', 'maps for beginners', 9, 0, 1, 0, 70, '', 0, 0, 1, [1], 1, ['plots', 'maps-lite'], '', '', 0, 70],
  ['zenodo:chart book', 'bird sightings and maps', 8, 0, 1, 2, 10, '', 32, 0, 1, [1], 2, ['bird', 'maps'], '', 'Unknown', 0, 60, 1, 'https://example.com/book'],
  ['c/legacy', 'Draw bird maps', 7, 0, 0, 1, 100, '', 1, 0, 1, [1], 2, ['plots', 'maps'], '', 'v1', 0, 40],
  ['d/numbers', '', 6, 0, 0, 1, 9999, '', 0, 1, 2, [], 1, [], '', '', 0, 35],
  ['e/overlay', 'Overlay on a map', 5, 0, 0, 0, 100, '', 0, 0, 1, [1], 1, ['plots', 'maps'], '', '', 0, 30],
] }, { 'b/bird': '观察鸟类分布' });
function check(q, expected, patch) {
  assert.deepEqual(ids(search(mini, q, patch)), expected, q + ' ' + JSON.stringify(patch));
}
check('"bird maps"', [0]); // do not match adjacent fields or distinct tags
check('“BIRD MAPS”', [0]);
check('"bird maps', [0]);
check('bird -"bird maps"', [1, 2]);
check('bird -name:bird', [0, 2]);
check('bird -maps', []);
check('"观察鸟类"', [1]);
check('"visual tools"', []); // labels are not literal text
check('name:"chart book"', [2]);
check('zenodo:chart', [2]); // a registry prefix stays searchable
check('name:"bird maps"', []);
check('topic:MAPS topic:plots', [0, 5]);
check('topic:maps -topic:plots', [2]);
check('topic:map', []);
check('has:license', [0, 4]);
check('has:release has:install has:homepage', [0]);
check('-has:release', [1, 2, 4, 5]);
check('has:zh', [1]);
check('-has:topics', [4]);
check('has:license -has:license', []);
check('source:seed -platform:github', [2]);
check('source:missing', []);
check('domain:missing', []);
check('platform:missing', []);
check('name:bird', [], { source: 'missing' });
check('dom:"visual tools" language:cpp -name:book', [1]);
check('plat:github stars:>6 star:<=10 lic:mit -archived', [0], { hideArchived: false });
check('is:unarchived -license:mit -lang:cpp', [5], { hideArchived: false });
check('has:release has:license', [0, 3], { hideArchived: false });
check('has:topics', [0], { freshness: '30d', platform: 'github' });
assert.deepEqual(highlightTerms('-name:foo -"bar baz" topic:maps name:"chart book" has:license'), ['chart book', 'maps']);
assert.deepEqual(findSimilarRepos(mini, mini.repos[0], 1).map(r => r.id), [5]);
assert.deepEqual(ids(findSimilarRepos(mini, mini.repos[0])), [1, 2, 5]);
assert.deepEqual(findSimilarRepos(mini, mini.repos[0], 0), []);

// The compact catalog reuses one numeric slot. A spreadsheet must not add
// citation counts and Hugging Face likes to the number of repository stars.
const metrics = ['stars', 'citations', 'likes'];
const csvRecords = metrics.map((metric, stars) => ({ ...mini.repos[0], metric, stars }));
const [header, ...csvRows] = exportReposAsCsv(mini, csvRecords).split('\r\n');
const columns = header.split(',');
assert.equal(columns.indexOf('stars'), 3);
for (const [index, row] of csvRows.entries()) {
  const cells = row.split(','); // these fixture values have no embedded commas
  assert.equal(cells.length, columns.length);
  assert.equal(cells[columns.indexOf('metric')], metrics[index]);
  for (const metric of metrics) {
    assert.equal(cells[columns.indexOf(metric)], metric === metrics[index] ? String(index) : '');
  }
}

const raw = read('repos');
const catalog = hydrateCatalog(read('meta'), raw, read('desc_zh'));
const rows = catalog.repos;
const active = rows.filter(r => !r.isArchived);
for (const [platformId, metric] of [['journals', 'citations'], ['huggingface', 'likes'], ['github', 'stars']]) {
  const subset = active.filter(r => r.platformId === platformId);
  assert.ok(subset.length && subset.every(r => r.metric === metric), platformId);
}
assert.equal(search(catalog, '', { sort: 'citations' })[0].metric, 'citations');
assert.ok(search(catalog, 'stars:>0').every(r => r.metric === 'stars'));
function compare(q, expected, patch) {
  const hits = search(catalog, q, patch);
  assert.ok(expected.length > 0, 'Missing expected examples: ' + q);
  assert.deepEqual(ids(hits), ids(expected), q);
  console.log(q + ' → ' + hits.length.toLocaleString() + ' matches');
}
compare('topic:linear-algebra has:license', active.filter(r => r.topics.includes('linear-algebra') && !!r.license));
compare('source:seed', active.filter(r => (r.srcMask & (1 << catalog.sourceIdxById.seed)) !== 0));
compare('lang:js -lang:java', active.filter(r => r.langLower === 'javascript'));
compare('has:zh', active.filter(r => !!catalog.descZhMap[r.fullNameLower]));
compare('has:release -platform:github', active.filter(r => !!r.releaseTag && r.platformId !== 'github'));
compare('"linear algebra"', active.filter(r =>
  [r.fullNameLower, r.descLower, ...r.topics, catalog.descZhMap[r.fullNameLower] || '']
    .some(value => value.toLowerCase().includes('linear algebra'))));
compare('stars:>10 stars:<200 license:mit', active.filter(r =>
  r.metric === 'stars' && r.stars > 10 && r.stars < 200 && r.licenseLower.includes('mit')));

// The broad path scans joined chunks. The selective path inspects only candidate
// slices. Both must have the same text semantics, including exclusions and 矩阵.
for (const q of ['matrix', '矩阵', 'matrix -awesome']) {
  // Run the selective query first. Caching its partial bitmap as a full hit
  // could hide records on the next query after the topic filter is removed.
  const scoped = search(catalog, q + ' topic:linear-algebra');
  const expected = search(catalog, q).filter(r => r.topics.includes('linear-algebra'));
  assert.deepEqual(ids(scoped), ids(expected), q);
  compare(q + ' topic:linear-algebra', expected);
}
// Skipping a chunk must never discard a real hit. Compare the candidate
// filter with an independent, uncached scan of exactly the same snapshot.
const unindexed = { ...catalog, searchText: catalog.searchText.map(c => ({ ...c, trigrams: undefined })) };
for (const q of ['拓扑数据分析', '群论', '概率论', '矩阵 -awesome', 'C++', 'a', 'R', 'fft', 'eigen',
  'case-sensitive', 'solver -github', 'mcmc', 'Gaussian process', '🎯', 'sympy/sympy', 'a'.repeat(120)]) {
  assert.deepEqual(search(catalog, q).map(r => r.id), search(unindexed, q).map(r => r.id), q);
}
for (const chunk of catalog.searchText) {
  assert.ok(chunk.trigrams);
  for (const term of [chunk.text.slice(0, 12), chunk.text.slice(-8), chunk.text.slice(5, 100)]) {
    assert.ok(mightContain(chunk.trigrams, queryTrigrams(term)), 'lost a substring at a chunk boundary');
  }
}
const probe = queryTrigrams('topological data analysis');
const skipped = catalog.searchText.filter(c => !mightContain(c.trigrams, probe)).length;
assert.ok(skipped > 0 && skipped < catalog.searchText.length);
console.log('Trigram prefilter skipped ' + skipped + '/' + catalog.searchText.length + ' chunks for a multiword probe.');

// Compare every contextual count to an independent histogram of a real search
// with only that control cleared. Also check that near misses never enter results.
const countTimings = [];
function verifyFacets(patch) {
  const f = { ...DEFAULT_FILTERS, ...patch };
  const counts = createFacetCounts(catalog);
  const start = performance.now();
  const hits = filterAndSortRepos(catalog, f, counts);
  countTimings.push(performance.now() - start);
  // Composable filterRepos + sortFilteredRepos + computeFacetCounts must match filterAndSortRepos exactly
  const splitFiltered = filterRepos(catalog, f);
  const splitHits = sortFilteredRepos(catalog, splitFiltered, f.sort);
  const splitCounts = computeFacetCounts(catalog, f);
  assert.deepEqual(splitHits.map(r => r.id), hits.map(r => r.id), 'split sort parity');
  assert.deepEqual(splitCounts, counts, 'split computeFacetCounts parity');
  const query = extra => filterAndSortRepos(catalog, { ...f, ...extra });
  assert.deepEqual(hits.map(r => r.id), query({}).map(r => r.id));
  const allFor = (key, reset = { [key]: DEFAULT_FILTERS[key] }) => {
    const expected = query(reset);
    assert.equal(hits.length + counts.extra[Facet[key]], expected.length, key + ' total');
    return expected;
  };
  for (const [key, values, idx] of [
    ['lang', counts.languages, 'langIdx'], ['platform', counts.platforms, 'platformIdx'],
    ['license', counts.licenses, 'licIdx'],
  ]) {
    const bins = new Uint32Array(values.length);
    for (const r of allFor(key)) bins[r[idx]]++;
    assert.deepEqual(values, bins, key);
  }
  const fields = allFor('domain', { domain: '', sub: '' });
  const channels = allFor('source');
  const subfields = query({ sub: '' });
  assert.equal(counts.subTotal, subfields.length);
  assert.deepEqual([...counts.domains], catalog.meta.domains.map((_, i) =>
    fields.filter(r => (r.domMask || (1 << r.primaryDomIdx)) & (1 << i)).length));
  assert.deepEqual([...counts.subs], catalog.subcategories.map((_, i) =>
    subfields.filter(r => r.subIdxs.includes(i)).length));
  assert.deepEqual([...counts.sources], catalog.meta.sources.map((_, i) =>
    channels.filter(r => r.srcMask & (1 << i)).length));
  for (const key of ['preset', 'stars', 'freshness']) {
    allFor(key);
    for (const id of Object.keys(counts[key])) assert.equal(counts[key][id], query({ [key]: id }).length, key + ' ' + id);
  }
  allFor('archived', { hideArchived: false });
}

verifyFacets({});
verifyFacets({ q: 'matrix -awesome', lang: 'Python', platform: 'github', license: 'MIT' });
verifyFacets({ q: 'has:license -"linear algebra"', domain: catalog.meta.domains[5].id,
  sub: catalog.meta.domains[5].subcategories[0].id, freshness: '365d', stars: '20-99', source: 'topic' });
verifyFacets({ q: 'topic:linear-algebra', lang: 'nonexistent-language', sort: 'name' });
verifyFacets({ q: 'lang:python', hideArchived: false, preset: 'active90', sort: 'pushed' });
console.log('Faceted searches, ms:', countTimings.map(dt => dt.toFixed(2)).join(', '));

// Selective single-facet filters must stay below NARROW_SCAN_RATIO in strict filterRepos
// (deferFacetCounts === true) and avoid near-miss retention on the synchronous search path.
for (const patch of [
  { stars: '500+' },
  { lang: 'Rust' },
  { preset: 'joss' },
  { freshness: '30d' },
  { domain: 'logic-formal' },
]) {
  const f = { ...DEFAULT_FILTERS, ...patch, q: 'matrix' };
  const strict = filterRepos(catalog, f);
  assert.equal(strict.deferFacetCounts, true, 'expected deferFacetCounts for ' + JSON.stringify(patch));
  assert.ok(strict.ids.length * 6 < catalog.repos.length, 'expected narrow result count for ' + JSON.stringify(patch));
  const combinedCounts = createFacetCounts(catalog);
  const expectedHits = filterAndSortRepos(catalog, f, combinedCounts);
  assert.deepEqual(sortFilteredRepos(catalog, strict, f.sort).map(r => r.id), expectedHits.map(r => r.id));
  assert.deepEqual(computeFacetCounts(catalog, f), combinedCounts);
}
for (const metric of metrics) {
  const records = active.filter(r => r.metric === metric);
  compare(metric + ':>=0', records);
  assert.deepEqual(ids(search(catalog, 'metric:' + metric)), ids(records));
  assert.deepEqual(ids(search(catalog, metric + ':>10')), ids(records.filter(r => r.stars > 10)));
  const sorted = search(catalog, '', { sort: metric });
  assert.ok(sorted.slice(0, records.length).every((r, i) => r.metric === metric && (!i || r.stars <= sorted[i - 1].stars)));
}
assert.deepEqual(ids(search(catalog, '', { stars: '1-19' })),
  ids(active.filter(r => r.metric === 'stars' && r.stars >= 1 && r.stars < 20)));
assert.deepEqual(ids(search(catalog, '', { license: 'Unspecified' })), ids(active.filter(r => !r.licIdx)));

// Verify every intersection against actual queries, including multi-label
// records. The map is based on all matches even when the first page has 30.
const overlap = fieldOverlap(active, catalog.meta.domains.length);
assert.equal(overlap.multi, active.filter(r => (r.domMask & (r.domMask - 1)) !== 0).length);
for (const [i, a] of catalog.domainIdByIdx.entries()) {
  assert.equal(overlap.counts[i][i], search(catalog, 'domain:' + a).length);
  for (let j = i + 1; j < catalog.domainIdByIdx.length; j++) {
    const b = catalog.domainIdByIdx[j];
    const q = withFields('', [a, b], '');
    const matched = search(catalog, q);
    assert.equal(overlap.counts[i][j], matched.length, q);
    assert.equal(overlap.counts[j][i], matched.length);
    assert.ok(overlap.peak >= matched.length);
    assert.deepEqual(ids(pairExamples(active, i, j)), ids(matched.slice(0, 3)));
  }
}
assert.equal(overlap.peak, overlap.counts[overlap.strongest[0]][overlap.strongest[1]]);
assert.equal(withFields('dom:analysis "domain:geometry-topology test"', ['analysis', 'geometry-topology'], ''),
  'domain:geometry-topology dom:analysis "domain:geometry-topology test"');
assert.equal(withFields('matrix', ['analysis', 'geometry-topology'], 'analysis'), 'domain:geometry-topology matrix');
assert.equal(withFields('domain:analysis "unfinished', ['analysis', 'numerical-analysis'], ''),
  'domain:numerical-analysis domain:analysis "unfinished');
assert.deepEqual(queryParts('lang:“Jupyter Notebook” -name:"abc def" Matrix').map(t => t.raw),
  ['lang:“Jupyter Notebook”', '-name:"abc def"', 'Matrix']);

const suggest = (draft, hits = []) => searchSuggestions(draft, 'zh', catalog.meta, hits);
assert.equal(suggest('矩阵 -lang:py')[0].query, '矩阵 -lang:Python');
assert.ok(suggest('lang:"Jup').some(s => s.query === 'lang:"Jupyter Notebook"'));
assert.ok(suggest('domain:微分').some(s => s.query === 'domain:differential-equations'));
assert.equal(suggest('矩阵')[0].id, 'matrix-computing');
assert.equal(suggest('sympy', search(catalog, 'sympy'))[0].repo.fullNameLower, 'sympy/sympy');
assert.equal(suggest('sympy ').length, 0);
assert.equal(suggest('"domain:').length, 0);
assert.ok(suggest('has:').every(s => s.query.startsWith('has:')));

const preview = hydrateCatalog(catalog.meta, { rows: raw.rows.slice(0, 120), topicsVocab: raw.topicsVocab }, catalog.descZhMap);
const previewHits = search(preview, 'python');
const fullHits = search(catalog, 'python');
assert.ok(fullHits.length > 120 && previewHits.length <= 120);
assert.deepEqual(ids(previewHits), ids(fullHits.filter(r => r.id < 120)));
const dated = search(catalog, 'topic:linear-algebra', { sort: 'created' });
assert.ok(dated.every((r, i) => !i || r.createdDate <= dated[i - 1].createdDate));
const first = rows.find(r => !r.isArchived && r.topics.includes('linear-algebra'));
const related = findSimilarRepos(catalog, first);
assert.ok(related.length > 0 && related.length <= 6);
assert.ok(related.every(r => !r.isArchived && r !== first && r.fullNameLower !== first.fullNameLower));
assert.deepEqual(ids(related), ids(findSimilarRepos(catalog, first, 6)));
assert.ok(rows.every((r, i) => r.id === i), 'search must not reorder the original catalog');
console.log('PASS  Literal phrases, scoped filters, negation, recommendation ranking and ' + rows.length.toLocaleString() + ' real records.');
