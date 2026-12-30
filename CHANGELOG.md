# Changelog

All notable releases and catalog milestones of **OpenMathIndex** are documented here.

## [Unreleased]

### Fixed
- One license spelled two ways (`ecl-2.0` from a registry, `ECL-2.0` from GitHub) now merges under its more common spelling, so it can no longer fail the weekly sync's case-duplicate check.

## [v2.1.0] — 2026-12-29

### Catalog format

`public/data/repos.json` now carries a frequency-sorted `topicsVocab` dictionary and stores each record's `topics` as integer indices into it. On the 2026-12-28 snapshot this shrinks the file by about 11% (32.29 MB to 28.74 MB) while keeping schema v2. Importers that read `topics` straight from `repos.json` must map the indices through `topicsVocab`; the web atlas, CSV/JSON exports, the Stage 1 preview shard and the standalone offline build keep exposing plain topic strings.

### Performance
- Download, parse and hydrate the full catalog in a chunked Web Worker, with synchronous and time-sliced fallbacks for Node.js and the single-file offline build.
- Lazy-load the Weekly changelog and the secondary views (Insights, Weekly, Collections, Library, Compare and the tool drawer). The initial entry bundle drops by about 29% raw and 26.5% gzipped.
- Share a lazy per-sort-order `Int32Array` index cache for broad filter and sort updates, and skip non-ASCII fallback patterns for pure-ASCII repository text.
- Drop the unused `searchMetaLower` field and its helper caches from catalog hydration.
- Crawlers now reuse keep-alive HTTP connections with bounded thread pools, run the weekly external crawlers in parallel, and hydrate GitHub records in larger adaptive GraphQL batches with thread-safe rate-limit pacing.

### Accessibility
- Portal the live announcer to `document.body` and pre-mount the library backup status/alert regions so exports, merges and upload errors are announced reliably.
- Render CompareView descriptions with the shared `BilingualDescription`, so English fallbacks carry `lang="en"` in Chinese mode.
- Raise the contrast of interactive discovery controls to meet WCAG non-text contrast.

### Fixed and security
- Send `OPENALEX_API_KEY` in the `Authorization` header instead of the request URL.
- Enforce strict full-string regex templates for copyable install commands, blocking CLI argument injection and inline R/Julia code injection.

### Added
- Explore field intersections for the current search, inspect shared tools and open an exact two-field query. Sidebar counts reflect the remaining filters and include searchable language, license and source lists.
- Complete structured searches from the keyboard, remove individual query terms and recover from conflicting filters without clearing the entire search.
- Added eight bilingual scientific computing collections, bringing the total to 24 with 96 tools. Search collections by project, compare use cases and show only differences.
- Filter saved tools by name, language, license or note. Back up a private library locally and preview a merge before importing bookmarks, searches and notes.
- Publish a matching offline ZIP alongside each Pages deployment. Four interactive figure links lead to geometry, differential equations, Fourier analysis and uncertainty.

### Fixed
- Stars, paper citations and likes now have separate thresholds and sorts. Use `likes:` for Hugging Face and `citations:` for papers. Saved `stars:` queries now exclude likes.
- Identical bilingual synonym sets share a bounded cache. Only complete text scans can populate the cache. An in-memory trigram filter skips chunks that cannot contain the search term.
- Update the official GitHub Actions used by CI, weekly refresh and Pages to Node 24 compatible releases pinned by commit. The application build still uses Node.js 22.
- The weekly swMATH pass stops after 40 minutes and the merge carries the remaining records over. On 2026-12-21 zbMATH answered so slowly that this one connector took 2 h 22 min, the job ran into GitHub's 6-hour limit and that week's data was never published.
- Registry packages whose only mathematics is one everyday keyword (`katex`, `interpolation`, `fft`, `mathml`, `pde` …) and whose name, description and other keywords describe another product leave the catalog at the next sync: 68 packages today, such as Markdown editors, string templates, tween helpers and a weather client. Packages with any mathematical vocabulary, curated seeds and packages listed by a scholarly channel stay.

## [v2.0.0] — 2026-12-23

### Export migration

Web exports now identify each record's engagement unit in `metric`. Read the matching `stars`, `citations` or `likes` field. Other units are null in JSON and blank in CSV. Importers that assumed a numeric `stars` value on every row must handle this change. The compact catalog remains at schema v2.

### Performance, accessibility and data quality

- Ship 200 active records for the initial preview, then resolve searches and exports against the complete snapshot.
- Precompute chart data, reuse analytics between visits, and avoid repeated full scans during typing and pagination.
- Add screen-reader chart tables, localized metric and description labels, visible focus indicators and keyboard navigation in dialogs.
- Validate catalog links and installation text. Separate read-only collection and build steps from publication jobs.

### Discovery and comparison
- Reconciled Armadillo, REDUCE and PETSc descriptions with the current catalog after repository moves and mirror consolidation.
- Added 16 bilingual collections featuring 64 tools, plus 80 curated Chinese summaries.
- Added literal phrases, field and presence filters, negative conditions, interactive search examples and faster selective queries.
- Added local bookmarks, notes, saved searches, four-way comparisons and shareable links.
- Added a small first-load preview, a standalone offline build and keyboard-accessible drawers.

### Fixed
- swMATH no longer vouches for popular GitHub repositories on its own. A swMATH link counts as curated evidence only for GitHub repositories under 1,000 stars; bigger ones need math evidence of their own. This removed 653 non-mathematical repositories (TypeScript, FFmpeg, freeCodeCamp, OpenSSL, Elasticsearch …) that had entered through swMATH or loose keywords.
- Weekly syncs now re-audit the GitHub records they carry over, so a rule fix reaches the existing catalog without a full `--reclassify`. If an audit would drop more than 5% of GitHub records, the run keeps the catalog and prints a warning instead.
- GitHub mirrors of GitLab, Codeberg and Framagit projects (and the reverse) are folded into one card. The forge card is kept when the GitHub description says it is a mirror; otherwise the GitHub card is kept. Stars, forks, provenance bits and the peer-reviewed flag are merged. 17 pairs were folded, including PETSc and REDUCE.
- Removed the GitHub mirror seeds `petsc/petsc` and `reduce-algebra/reduce-algebra`; PETSc stays as its GitLab card (800 curated GitHub seeds now).
- The crawler docstring listed physics GitLab hosts instead of the mathematics ones.

### Added
- Curated Chinese summaries for 106 more popular entries (`data/zh_shards/popular_math.json`), from UMAP, CUTLASS, PennyLane and GTSAM to the HoTT book, lme4, Stan and L-BFGS-B. Chinese search and cards now use them.

## [v1.0.0] — 2026-12-16

First release of OpenMathIndex, the mathematics counterpart of [OpenChemIndex](https://github.com/FelixJiashengFu/open-chem-index) and [OpenPhysIndex](https://github.com/FelixJiashengFu/open-phys-index).

### Catalog
- Mathematics taxonomy: 14 fields and 69 subfields aligned with MSC 2020, from algebra, number theory and computer algebra to formal proof, AI for mathematics and education.
- 13 platforms and 28 discovery channels. New mathematics-specific connectors: swMATH in zbMATH Open (all MSC classes), the Isabelle Archive of Formal Proofs, Lean Reservoir, the Rocq opam repository, GAP packages, Macaulay2 packages, the ACM TOMS Collected Algorithms on Netlib, CRAN task views, Octave packages, Codeberg and institutional GitLab instances (Inria, PLMlab, Strasbourg, MPI Magdeburg).
- GitHub topic search is sharded by creation date to get past the 1,000-result cap of the search API.
- External crawlers feed their GitHub links back into the GitHub crawler, so a repository linked from swMATH, Lean Reservoir, PyPI or Zenodo keeps those provenance bits.
- Mathematics homonym guards (`matrix` chat servers, `prime` UI kits, `sigma` rules, `pi` projects, `lean` management, stats cards, non-mathematical optimization, game vector maths, toy calculators, interview-prep dumps) and a trusted-host bonus for mathematics institutes.
- 802 curated GitHub seeds and 109 non-GitHub seeds (GMP, MPFR, PARI/GP, Eigen, PETSc, CADO-NFS, Maxima, SLATEC, nauty, Mizar, TPTP, MIPLIB, OEIS …), all with curated Chinese summaries.
- Optional connectors: OpenAlex journals need `OPENALEX_API_KEY`; `ZENODO_TOKEN` raises the Zenodo page size.

### Web atlas
- Math-symbol mosaic hero (number systems, analysis, operators, logic, constants, geometry, named functions), a ∑ ∫ π ∞ favicon and field icons.
- More than 200 ZH↔EN math synonym groups (定理证明 ↔ theorem proving, 凸优化 ↔ convex optimization, 拓扑数据分析 ↔ topological data analysis …) and a mathematics glossary for automatic bilingual descriptions.

### Tooling
- README and methodology documents are rendered from `docs/templates/*.tpl` with live catalog numbers; CI fails on drift.
- Mathematics benchmarks and trap lists in `verify_catalog.py`, `verify_methodology.py` and `verify_frontend.mjs`.
