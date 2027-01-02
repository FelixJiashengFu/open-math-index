import { useEffect, useMemo, useRef, useState } from 'react';
import type { LoadedCatalog } from '../data/loadCatalog';
import type { RepoRecord } from '../types/catalog';

const EMPTY_MAP = new Map<string, RepoRecord>();

/**
 * Resolves repository records by lower-cased full name.
 * - In synchronous/offline/preview mode (`!catalog.workerClient`), returns `catalog.repoByNameLower` synchronously.
 * - In worker-resident mode, serves cached entries immediately and fetches missing names via `lookupByNames` RPC.
 */
export function useResolvedRepos(
  catalog: LoadedCatalog | null,
  names: readonly string[],
): { map: Map<string, RepoRecord>; loading: boolean } {
  const workerClient = catalog?.workerClient ?? null;
  const normalizedNames = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const raw of names) {
      if (!raw) continue;
      const lower = raw.toLowerCase();
      if (!seen.has(lower)) {
        seen.add(lower);
        out.push(lower);
      }
    }
    return out;
  }, [names.join('\u0000')]);

  const requestKey = normalizedNames.join('\u0000');
  const [resolvedVersion, setResolvedVersion] = useState(0);
  const seqRef = useRef(0);

  const missingNames = useMemo(() => {
    if (!workerClient || normalizedNames.length === 0) return [];
    const missing: string[] = [];
    for (const lower of normalizedNames) {
      if (!workerClient.hasCachedRepo(lower)) {
        missing.push(lower);
      }
    }
    return missing;
  }, [workerClient, requestKey, resolvedVersion]);

  useEffect(() => {
    if (!workerClient || missingNames.length === 0) return;
    const seq = ++seqRef.current;
    let active = true;
    void workerClient.lookupByNames(missingNames).then(
      () => {
        if (active && seq === seqRef.current) {
          setResolvedVersion((v) => v + 1);
        }
      },
      () => {
        // Ignore aborted or failed worker lookups after unmount/reload
      },
    );
    return () => {
      active = false;
    };
  }, [workerClient, requestKey, missingNames.length]);

  const map = useMemo(() => {
    if (!catalog) return EMPTY_MAP;
    if (!workerClient) return catalog.repoByNameLower;
    const next = new Map<string, RepoRecord>();
    for (const lower of normalizedNames) {
      const hit = workerClient.getCachedRepo(lower);
      if (hit) next.set(lower, hit);
    }
    return next;
  }, [catalog, workerClient, requestKey, resolvedVersion]);

  return {
    map,
    loading: Boolean(workerClient && missingNames.length > 0),
  };
}
