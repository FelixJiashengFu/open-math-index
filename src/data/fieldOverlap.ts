import { queryParts } from './searchQuery';
import type { RepoRecord } from '../types/catalog';

/** Build only on demand, from every match, before pagination and export limits. */
export function fieldOverlap(repos: RepoRecord[], size: number) {
  const counts = Array.from({ length: size }, () => new Uint32Array(size));
  let multi = 0;
  for (const r of repos) {
    let fields = r.domMask || (1 << r.primaryDomIdx);
    if (fields & (fields - 1)) multi++;
    while (fields) {
      const a = 31 - Math.clz32(fields & -fields);
      fields &= fields - 1;
      counts[a][a]++;
      for (let rest = fields; rest; rest &= rest - 1) {
        const b = 31 - Math.clz32(rest & -rest);
        counts[a][b]++;
        counts[b][a]++;
      }
    }
  }
  let peak = 0;
  let strongest: [number, number] = [0, 1];
  for (let a = 0; a < size; a++) {
    for (let b = a + 1; b < size; b++) {
      if (counts[a][b] > peak) {
        peak = counts[a][b];
        strongest = [a, b];
      }
    }
  }
  return { counts, multi, peak, strongest };
}

export function pairExamples(repos: RepoRecord[], a: number, b: number) {
  const pair = (1 << a) | (1 << b);
  const examples: RepoRecord[] = [];
  for (const repo of repos) {
    if (((repo.domMask || (1 << repo.primaryDomIdx)) & pair) === pair) examples.push(repo);
    if (examples.length === 3) break;
  }
  return examples;
}

// Prefix the constraints so an unfinished quoted phrase at the end cannot swallow them.
export function withFields(query: string, ids: string[], selectedField: string) {
  const existing = new Set(queryParts(query).filter(t => !t.negated && (t.op === 'dom' || t.op === 'domain'))
    .map(t => t.value));
  const clauses = ids.filter(id => id !== selectedField && !existing.has(id)).map(id => 'domain:' + id);
  return [...clauses, query].join(' ').trim();
}
