import type { RepoMetric } from '../types/catalog';

/** The compact wire format stores the applicable popularity metric in row[2]. */
export function metricForPlatform(platformId: string): RepoMetric {
  if (platformId === 'journals') return 'citations';
  if (platformId === 'huggingface') return 'likes';
  return 'stars';
}
