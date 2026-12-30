# Methodology, Mathematical Foundations, and System Architecture

**English** · [简体中文](METHODOLOGY_AND_ARCHITECTURE.zh-CN.md) · [← Back to README](../README.md)

OpenMathIndex is a deterministic system for discovering, deduplicating and searching mathematical software. It spans **13 hosting platforms**, **{{sources_n}} discovery channels**, **{{domains_n}} mathematical fields** and **{{subs_n}} subfields**. Rankings do not rely on raw GitHub star counts or on single-tag queries. Every record in [`public/data/repos.json`](../public/data/repos.json) has passed the statistical, bitmask and deduplication invariants implemented in [`scripts/`](../scripts/) and [`src/`](../src/).

Every formula, threshold and measurement below is checked by the **21 automated checks** in [`scripts/verify_methodology.py`](../scripts/verify_methodology.py). [`scripts/check_math.mjs`](../scripts/check_math.mjs) parses every math expression with MathJax.

---

## Contents

1. [Discovery topology and {{sources_n}}-channel capture–recapture](#1-discovery-topology-and-{{sources_n}}-channel-capturerecapture)
2. [Homonym-resistant relevance scoring (`score_math_relevance`)](#2-homonym-resistant-relevance-scoring-score_math_relevance)
3. [Multi-label bitmask taxonomy, Shannon entropy and co-occurrence (`classify_repo`)](#3-multi-label-bitmask-taxonomy-shannon-entropy-and-co-occurrence-classify_repo)
4. [Normalized quality score, logarithmic saturation and exponential decay (`compute_quality_and_flags`)](#4-normalized-quality-score-logarithmic-saturation-and-exponential-decay-compute_quality_and_flags)
5. [Long-tail star concentration (Lorenz curve, Gini coefficient) and niche gems](#5-long-tail-star-concentration-lorenz-curve-gini-coefficient-and-niche-gems)
6. [Canonical identity and cross-platform deduplication (`merge_all_platforms`)](#6-canonical-identity-and-cross-platform-deduplication-merge_all_platforms)
7. [Columnar bitmask encoding and client-side retrieval (`loadCatalog.ts`, `searchEngine.ts`)](#7-columnar-bitmask-encoding-and-client-side-retrieval-loadcatalogts-searchenginets)
8. [Fault-tolerant weekly automation and the theory ↔ code ↔ check map](#8-fault-tolerant-weekly-automation-and-the-theory--code--check-map)

---

## 1. Discovery topology and {{sources_n}}-channel capture–recapture

Mathematical software is spread across many kinds of host:

- general code forges: `github`, `gitlab`, `sourceforge`
- institutional and community forges such as `gitlab.inria.fr`, PLMlab (CNRS), KDE, ONELAB, DUNE, Framagit and Codeberg (counted under `gitlab`)
- the literature-driven software index `swmath` (zbMATH Open, classified by MSC 2020)
- formal proof archives: the Isabelle AFP, Lean Reservoir and the Rocq opam repository (`formal-libs`)
- computer algebra package ecosystems: GAP and Macaulay2 (`cas-packages`)
- refereed numerical algorithms: Netlib and the ACM TOMS Collected Algorithms (`netlib`)
- language package registries: `conda-pypi` (PyPI, conda-forge, CRAN task views, Spack, Debian Science) and `julia-matlab`
- archive and AI hubs: `zenodo`, `huggingface`
- peer-reviewed software journals: `journals`
- standalone institute sites and mathematical databases: `academic-web`

Each verified record $`r_i \in \mathcal{C}`$ carries a {{sources_n}}-bit provenance mask $`\sigma_i \in [1, 2^{ {{sources_n}} }-1]`$. Its bits record which discovery channels $`s \in \mathcal{S}`$ (`len(SOURCES) == {{sources_n}}`) found the record:

```math
\sigma_i = \sum_{k=0}^{|\mathcal{S}|-1} \mathbf{1}_{\{s_k \text{ recalled } r_i\}}\,2^k,
\qquad
c_i = \operatorname{popcount}(\sigma_i) \ge 1.
```

The live catalog has **{{total}}** verified tools: **{{gh}}** on GitHub and **{{non_gh}}** elsewhere. The capture–recapture multiplicity $`c_i`$ measures how well the channels complement each other:

- **{{ch1}} tools (`{{ch1_pct}}%`)** are found by a single channel ($`c_i = 1`$). Without that channel they would be missed. Examples are AFP-only proof developments, ACM TOMS algorithms, GAP and Macaulay2 packages and swMATH-only research codes.
- **{{ch_multi}} tools (`{{ch_multi_pct}}%`)** are confirmed by two or more channels: {{ch2}} with $`c_i=2`$, {{ch3}} with $`c_i=3`$ and {{ch4p}} with $`c_i \ge 4`$.

The external crawlers also feed GitHub links back into the GitHub crawler (`channel_external_links`). A GitHub repository that is linked from swMATH, Lean Reservoir, PyPI or Zenodo therefore keeps those provenance bits on its canonical card.

---

## 2. Homonym-resistant relevance scoring (`score_math_relevance`)

Mathematical vocabulary collides with unrelated software all the time:

- `matrix` chat servers (Matrix/Element), LED matrices and "digital rain" effects
- `prime` UI kits (PrimeNG, PrimeFaces) and `pi` projects (Pi-hole, Raspberry Pi)
- `sigma` detection rules and graph-drawing libraries, `lean` manufacturing and "six sigma"
- `stats` profile cards, sports dashboards and website analytics
- `optimization` of images, bundles and SEO; `vector`, `graph`, `kernel` and `topology` in graphics, databases, GraphQL, operating systems and networks
- vector maths for games, toy calculators, and interview-prep algorithm collections

[`score_math_relevance`](../scripts/taxonomy.py) adds several kinds of evidence:

- a seed bypass (`120` points) and a fork penalty (`-50` points)
- negative boundary predicates (`TRAP_RE` plus contextual game, calculator, stats-product, non-mathematical optimization, Matrix-protocol, Lean-management and coding-exercise guards). Overriding a guard needs at least two distinct strong mathematical terms or a specific strict math topic.
- `+35` for the mathematics-dedicated registries (AFP, Lean, Rocq, GAP/Macaulay2, Netlib), `+30` for swMATH and institute sites, and a `+25` bonus for repositories on trusted mathematics forges (`TRUSTED_MATH_HOSTS`: PLMlab, `pari.math.u-bordeaux.fr`, `isa-afp.org`, …)
- `+30` per strict math topic (capped at `60`) and `+15` per distinct strong mathematical term (capped at `45`), plus MSC and arXiv `math.*` topic hints
- membership in a mathematics or statistics CRAN Task View counts as curated evidence (`+15` points), and the view routes the package to its subfield
- general-purpose package registries publish anything, so a standalone npm, PyPI, crates.io, NuGet, Hackage, RubyGems, Maven or Go package also needs evidence of use. It must have at least 10 repository stars or reach a download floor: 500 a month on npm, 300 a month on PyPI, 5,000 in total on crates.io, NuGet and RubyGems, or 500 on Hackage. Name-squat placeholders ("security holding package") and tutorial uploads are rejected outright.
- a GitHub repository with fewer than 2 stars (usually only its author's) also needs a channel that vouches for it: a seed, a mathematics organization, JOSS, an awesome list, arXiv, a precision README query, or a curated registry (swMATH, the formal archives, CAS packages, Netlib, Zenodo, OpenAlex, CRAN, Julia, conda-forge, Spack, Debian, MATLAB). A topic tag alone, or a listing on PyPI, npm, crates.io or Hugging Face, is not enough, since those accept any upload. Topic search applies the same floor to the largest topics.

```math
S_{\mathrm{rel}}(r) = \sum_{s \in \sigma(r)} w_s + w_{\mathrm{org}}\mathbf{1}_{\mathrm{org}} + w_{\mathrm{host}}\mathbf{1}_{\mathrm{trusted\ host}} + w_{\mathrm{topic}}\bigl(\lvert T \cap T_{\mathrm{strict}}\rvert\bigr) + w_{\mathrm{math}}\bigl(\lvert U_{\mathrm{math}}\rvert\bigr) + w_{\mathrm{meta}}(r).
```

Every repository in `FORBIDDEN_TRAPS` must be absent from the catalog. These include `matrix-org/synapse`, `element-hq/element-web`, `primefaces/primeng`, `SigmaHQ/sigma`, `jacomyal/sigma.js`, `pi-hole/pi-hole`, `anuraghazra/github-readme-stats` and `TheAlgorithms/Python`. Unit tests ([`test_taxonomy.py`](../scripts/tests/test_taxonomy.py)) and catalog gates ([`verify_catalog.py`](../scripts/verify_catalog.py), and check #14 in [`verify_methodology.py`](../scripts/verify_methodology.py)) enforce this.

---

## 3. Multi-label bitmask taxonomy, Shannon entropy and co-occurrence (`classify_repo`)

Mathematical tools often cross field boundaries. For example, `sagemath/sage` spans `computer-algebra`, `algebra-number-theory` and `geometry-topology`, and `lululxvi/deepxde` spans `ai4math` and `differential-equations`. OpenMathIndex stores field membership as a {{domains_n}}-bit mask $`m_i^{\mathrm{dom}}`$ together with a primary domain index $`d_i^{\star}`$. They satisfy the membership invariant:

```math
m_i^{\mathrm{dom}} = \sum_{d \in D_i} 2^d \neq 0,
\qquad
\bigl(m_i^{\mathrm{dom}} \mathbin{\&} 2^{d_i^\star}\bigr) \neq 0.
```

Across all **{{total}}** entries and **{{subs_n}} subfields**, the field assignments sum to $`\sum_{d} N_d = {{dom_assign_tex}}`$, or **{{avg_doms}} fields per tool**. With the field proportions $`p_d = N_d / \sum_{k} N_k`$, the Shannon entropy is:

```math
H(D) = -\sum_{d} p_d \log_2 p_d = {{entropy}}\text{ bits}
\qquad
\left(\frac{H(D)}{\log_2 {{domains_n}}} = {{entropy_pct}}\%\text{ of maximum uniformity}\right).
```

A normalized entropy of $`{{entropy_pct}}\%`$ means coverage is balanced across the fields, from algebra, number theory and computer algebra through geometry, topology, analysis, differential equations, numerical analysis, optimization, statistics, combinatorics, logic and formal proof, coding and cryptography, applied modeling and AI for mathematics to education and visualization.

---

## 4. Normalized quality score, logarithmic saturation and exponential decay (`compute_quality_and_flags`)

An AFP entry, a swMATH record, an ACM TOMS algorithm, a Zenodo DOI, a Hugging Face model and a flagship GitHub library collect very different popularity signals. [`compute_quality_and_flags`](../scripts/taxonomy.py) maps them all onto one bounded score $`Q(r) \in [1.0, 100.0]`$:

```math
Q(r) = \operatorname{clip}_{[1,100]}\!\Bigl(I_p(s, d) + R(\Delta t) + H_{\mathrm{hyg}}(r) + P_{\mathrm{prov}}(r) - 18\,\mathbf{1}_{\mathrm{archived}}\Bigr).
```

### 4.1 Platform-specific impact compression $`I_p(s, d) \in [0, 45]`$

For a GitHub repository with $`s \ge 0`$ stars, impact grows logarithmically and saturates at $`45.0`$ points:

```math
I_{\mathrm{GH}}(s) = \min\!\bigl(45.0,\; 13.5\log_{10}(s + 1)\bigr),
\qquad
s^{\star} = 10^{45/13.5} - 1 \approx 2{,}153.43\text{ stars}.
```

Past the saturation point $`s^{\star} \approx 2{,}153`$ stars, extra stars add no impact. This stops very popular repositories from drowning out field-critical codes with $`200\text{–}2{,}000`$ stars. Other platforms combine stars or likes with log-scaled downloads ($`\log_{10}(d+1)`$) and curated-registry floors: `26–28` points for seeds, `20` points for the formal archives, CAS packages, Netlib and institute sites, and `16` points for Zenodo. For swMATH, $`d`$ is the number of zbMATH Open articles that cite the software, so $`I_{\mathrm{swMATH}} = \min(45, \max(20, 15\log_{10}(d+1) + 12))`$.

### 4.2 Exponential recency decay $`R(\Delta t) \in [0, 22]`$

Maintenance credit decays smoothly with $`\Delta t \ge 0`$, the number of days since the last commit or release:

```math
R(\Delta t) = 22.0 \exp\!\left(-\frac{\Delta t}{365}\right),
\qquad
t_{1/2} = 365\ln 2 \approx 253.00\text{ days},
\qquad
R(365) = \frac{22}{e} \approx 8.093.
```

### 4.3 Hygiene, provenance and the archive penalty

- **Hygiene $`H_{\mathrm{hyg}} \in [0, 20]`$**: `8` points for a tagged release (`release_tag`), `6` for an explicit SPDX license and `6` for a description of at least 15 characters.
- **Provenance $`P_{\mathrm{prov}} \in [0, 13]`$**: $`\min(13.0, S_{\mathrm{rel}} / 10.0)`$.
- **Archive penalty**: `-18.0` points when `is_archived` is true. Check #4 verifies the exact value.

Across all {{total}} records, the quality scores span $`[{{q_min}}, {{q_max}}]`$ with median **{{q_median}}** and mean **{{q_mean}}**.

---

## 5. Long-tail star concentration (Lorenz curve, Gini coefficient) and niche gems

Order the GitHub repositories by non-decreasing stars, $`s_{(1)} \le s_{(2)} \le \dots \le s_{(N)}`$ with $`N = {{gh_tex}}`$. The Gini coefficient is then:

```math
G = \frac{\sum_{i=1}^{N} (2i - N - 1)\,s_{(i)}}{N \sum_{i=1}^{N} s_{(i)}} = {{gini}}.
```

The distribution is extremely skewed ($`G = {{gini}}`$). The **top 1% of repositories hold {{top1_pct}}% of all stars**, while **{{lt60_pct}}% of GitHub mathematics repositories have fewer than 60 stars**. This is why OpenMathIndex has a **niche gem** detector (`flags & 4`):

```math
\begin{aligned}
\mathrm{IsNicheGem}(r) \iff\; & \neg \mathrm{archived} \;\land\; s < 60 \;\land\; \bigl(\Delta t \le 365 \lor \mathrm{has\_release}\bigr) \\
& \land\; \bigl(S_{\mathrm{rel}} \ge 35 \lor \mathrm{curated\ signal}\bigr).
\end{aligned}
```

A curated signal is a seed, a JOSS paper, a math-org membership or an arXiv code link. For records outside GitHub, the activity window extends to $`\Delta t \le 540`$ days. Curated registries (swMATH, the formal archives, CAS packages, Netlib, Zenodo) count as active, and downloads must stay below $`d < 50{,}000`$. Across the live catalog, **{{niche}} tools (`{{niche_pct}}%`)** qualify as active niche gems.

---

## 6. Canonical identity and cross-platform deduplication (`merge_all_platforms`)

[`merge_all_platforms.py`](../scripts/merge_all_platforms.py) merges the crawls and seeds without creating duplicate cards. It uses two tiers of identity:

1. **GitHub slug.** [`extract_github_slug`](../scripts/normalizers.py) maps any GitHub URL (`https://www.github.com/sympy/sympy.git`, `/releases/...`) to a lowercase `owner/repo` key and ignores routes that are not repositories (`topics`, `orgs`, `marketplace`). When a PyPI, conda, CRAN, Spack, Zenodo, swMATH, Lean or Rocq record points to an existing slug, it is folded into the GitHub record. Its channel bits (`src_mask`), install command (`prefer_install_cmd`), homepage and peer-review bit (`flags & 8`) carry over.
2. **DOI, URL and homepage.** Other records are also deduplicated by:
   - normalized DOI ([`extract_doi`](../scripts/normalizers.py))
   - canonical URL (`https://host/path`)
   - specific institute or project homepages
   - `(platform, id)` pairs

   [`normalizers.py`](../scripts/normalizers.py) also normalizes SPDX licenses (case-insensitive), language aliases and URLs. The catalog therefore has **zero duplicate `full_name` keys** across all $`{{total_tex}}`$ records (check #15).

---

## 7. Columnar bitmask encoding and client-side retrieval (`loadCatalog.ts`, `searchEngine.ts`)

The browser filters all {{total}} entries locally. `public/data/repos.json` packs each record into a **{{fields_n}}-element tuple**. Language (`langIdx`), license (`licIdx`) and topics (`topics`, indexed into the top-level `topicsVocab` dictionary) are dictionary-encoded, and `flags`, `domMask` and `srcMask` are integer bitmasks. Measured on the live catalog:

- Columnar `repos.json` is **`{{repos_mb}} MB`**, compared with **`{{keyed_mb}} MB`** as keyed-object JSON. That is a **{{compression}}× compression ratio** (**{{savings_pct}}% smaller**, about `{{repos_gz_mb}} MB` over gzip).
- Client hydration ([`hydrateCatalog`](../src/data/catalogHydration.ts)) does the following:
  - lower-cases strings once
  - packs each record's own text (name, description, topics, curated Chinese) into chunks of up to 32 records. Records with CJK or other wide characters get chunks of their own, so the rest stays one-byte in V8
  - sanitizes URLs (`safeHttpUrl`)
  - caches mask expansions
  - merges `public/data/desc_zh.json` (`{{desc_zh_n}}` curated entries)
- Query execution ([`filterAndSortRepos`](../src/data/searchEngine.ts)) parses the structured operators `lang:`, `license:`, `platform:`, `domain:`, `stars:>`, `-negation` and `"exact"`. It expands more than 200 ZH↔EN math synonym groups (定理证明 ↔ theorem proving, 凸优化 ↔ convex optimization, 拓扑数据分析 ↔ topological data analysis, …) and applies bitwise `AND` predicates (`domMask & domBit`, `srcMask & srcBit`). Each term is compiled once per query. Its matches against domain, subfield, platform, registry and language labels become bitmasks. The engine scans candidate chunks with native `indexOf`. A variant that contains a shorter variant is skipped, because its hits are a subset. In a query of several terms, once fewer than one record in six matches every earlier term, the next term tests only those records' text instead of scanning every chunk again.
- Relevance order (the default sort) gives each match one score, $`s = Q + (Q/100)^2 \cdot N + 15 \cdot D`$. Here $`Q`$ is the 0–100 quality score and $`D = 1`$ when every term appears in the record's own text rather than only in a label. $`N`$ is the name evidence: 60 when the name equals the query (40 when it contains the whole query), plus 10 for each term found in the name, at most 3. Registry prefixes such as `pypi:` and `lean:` are dropped from the name first, and a term of up to 4 characters must start a word of it. Names are cheap to choose, so the square makes a name match count only for well-established records: a 2-star repository named `computer-algebra-system` no longer ranks above SymPy.
- [`verify_frontend.mjs`](../scripts/verify_frontend.mjs) checks that flagship tools rank near the top of multi-word searches. It also times every benchmark query and domain filter. It fails the build if any single query takes 60 ms or more.

### Skipping impossible text matches

Each chunk has a 2 KiB [trigram filter](../src/data/trigrams.ts). Its 16,384 bits record signatures of consecutive triples of UTF-16 code units. Every substring of length three or more must have all of its tested signatures present in the chunk. A missing signature safely rules out the chunk. Collisions merely send extra candidates to the exact matcher. The filter checks at most 64 triples per search term and bypasses shorter terms. The index is built in memory, so the public catalog format stays unchanged.

### Contextual counts and field intersections

[`facets.ts`](../src/data/facets.ts) assigns one bit to each independent filter. A change of field also clears the subfield. With counts enabled, a record that fails two or more controls can be discarded immediately. The remaining records must satisfy the entire text query, including exclusions and quoted phrases. A record passing every control contributes to the list and all relevant counts. A record missing just one control contributes only to that control's alternatives. This yields counts for switching one choice while leaving the rest intact.

[`fieldOverlap.ts`](../src/data/fieldOverlap.ts) counts shared memberships across the complete result set on demand. For fields A and B, the displayed share is the Jaccard index $`J(A,B)=|A\cap B|/|A\cup B|`$. An empty union is displayed as a dash. The square-root color scale encodes shared counts. Opening a pair adds field constraints to the existing search. [The test suite](../scripts/test_search.mjs) checks every pair against the actual query results.

The 60 ms gate covers a warmed search benchmark. Cold queries, browser rendering, live counts and data loading can take longer. Equivalent synonym sets share cached text matches within one snapshot, capped at 32 groups and 4 MiB of text bitmaps.

---

## 8. Fault-tolerant weekly automation and the theory ↔ code ↔ check map

Every Monday at `03:00 UTC`, [`.github/workflows/weekly-sync.yml`](../.github/workflows/weekly-sync.yml) runs these steps:

1. Snapshot `public/data/{meta,repos}.json`.
2. Run the external crawlers:
   - [`crawl_science_ai.py`](../scripts/crawl_science_ai.py) for swMATH, the Isabelle AFP, Lean Reservoir, Rocq opam, GAP, Macaulay2, ACM TOMS, Zenodo, Hugging Face and OpenAlex
   - [`crawl_forges_pkgs.py`](../scripts/crawl_forges_pkgs.py) for GitLab, Codeberg, the institutional forges and SourceForge
   - [`crawl_ecosystems_ext.py`](../scripts/crawl_ecosystems_ext.py) for PyPI, conda, CRAN task views, Octave, Spack, Debian, Julia and MATLAB

   Each connector fails on its own and keeps its last verified snapshot during an outage.
3. Run [`crawl_github_math.py`](../scripts/crawl_github_math.py). This includes the external-links channel.
4. Merge with `merge_all_platforms.py` (`--reclassify` in full mode). A circuit breaker aborts the sync if the catalog would drop below 85% of its previous size.
5. Enforce `verify_catalog.py` and `verify_methodology.py`.
6. Regenerate the deterministic SVGs and the README numbers, render the social preview PNG from its SVG with [`render_social_preview.py`](../scripts/render_social_preview.py), rebuild the Vite app and deploy to GitHub Pages.

| Concept / invariant | Expression / definition | Implementation | Automated check |
|---|---|---|---|
| Provenance bitmask | $`\sigma_i = \sum_{k} \mathbf{1}_k 2^k`$, $`\operatorname{popcount}(\sigma_i)\ge 1`$ | [`taxonomy.py`](../scripts/taxonomy.py) | [`verify_methodology.py`](../scripts/verify_methodology.py) #10, #18 |
| Homonym guards | Negative regex + game/calculator/stats/optimization/Matrix/Lean/exercise guards + trusted hosts | [`taxonomy.py`](../scripts/taxonomy.py) | [`test_taxonomy.py`](../scripts/tests/test_taxonomy.py), #14 |
| Multi-label bitmask | $`m_i^{\mathrm{dom}} \neq 0`$, $`(m_i^{\mathrm{dom}} \mathbin{\&} 2^{d_i^\star}) \neq 0`$ | [`taxonomy.py`](../scripts/taxonomy.py) | [`verify_methodology.py`](../scripts/verify_methodology.py) #9, #17 |
| Impact saturation | $`I_{\mathrm{GH}} = \min(45, 13.5\log_{10}(s+1))`$ ($`s^\star = 2{,}153`$) | [`taxonomy.py`](../scripts/taxonomy.py) | [`verify_methodology.py`](../scripts/verify_methodology.py) #1, #3 |
| Recency half-life | $`R(\Delta t) = 22 e^{-\Delta t/365}`$ ($`t_{1/2} = 253\text{ d}`$) | [`taxonomy.py`](../scripts/taxonomy.py) | [`verify_methodology.py`](../scripts/verify_methodology.py) #2, #4 |
| Star Lorenz & Gini | $`G = \frac{\sum (2i-N-1)s_{(i)}}{N\sum s_{(i)}} = {{gini}}`$ | [`InsightsView.tsx`](../src/components/InsightsView.tsx) | [`verify_methodology.py`](../scripts/verify_methodology.py) #11, #12 |
| Partition conservation | Platforms = languages = licenses = $`{{total_tex}}`$ | [`merge_all_platforms.py`](../scripts/merge_all_platforms.py) | [`verify_methodology.py`](../scripts/verify_methodology.py) #5–#7, #15 |
| Canonical dedup | `extract_github_slug` + DOI + normalized URL/homepage | [`normalizers.py`](../scripts/normalizers.py), [`merge_all_platforms.py`](../scripts/merge_all_platforms.py) | [`test_merge_dedup.py`](../scripts/tests/test_merge_dedup.py), #13 |
| Columnar retrieval | {{fields_n}}-column tuple (`{{compression}}×`), operators + bitmask filter (< 60 ms per query) | [`catalogHydration.ts`](../src/data/catalogHydration.ts), [`searchEngine.ts`](../src/data/searchEngine.ts) | [`verify_frontend.mjs`](../scripts/verify_frontend.mjs), #19 |
