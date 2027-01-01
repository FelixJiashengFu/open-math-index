<div align="center">

<img src="docs/assets/logo.svg" width="96" alt="OpenMathIndex logo">

<h1>OpenMathIndex</h1>

<p><b>A weekly-updated, multi-platform atlas of open-source mathematical software: algebra &amp; number theory, computer algebra, geometry &amp; topology, differential equations, numerical analysis, optimization, statistics, combinatorics, formal proof, cryptography and AI for math</b><br>
{{total}} indexed entries · {{platforms_n}} platforms · {{sources_n}} discovery channels · {{domains_n}} fields · {{subs_n}} subfields · bilingual search · {{collections_n}} curated collections</p>

<p>
  <a href="https://felixjiashengfu.github.io/open-math-index/"><img alt="Live Web Atlas" src="https://img.shields.io/badge/live%20atlas-{{total_url}}%20tools-7c3aed?style=flat-square"></a>
  <a href="#ecosystem-panorama-13-platforms"><img alt="platforms and channels" src="https://img.shields.io/badge/platforms-{{platforms_n}}%20%C2%B7%20{{sources_n}}%20channels-0f766e?style=flat-square"></a>
  <a href="#14-mathematical-fields"><img alt="fields and subfields" src="https://img.shields.io/badge/fields-{{domains_n}}%20%C2%B7%20{{subs_n}}%20subfields-ea580c?style=flat-square"></a>
  <a href="docs/METHODOLOGY_AND_ARCHITECTURE.md"><img alt="21 methodology checks" src="https://img.shields.io/badge/methodology-21%20checks-15803d?style=flat-square"></a>
  <a href=".github/workflows/ci.yml"><img alt="CI python math frontend" src="https://img.shields.io/badge/CI-python%20%2B%20math%20%2B%20vite-2563eb?style=flat-square"></a>
  <a href="LICENSE"><img alt="License MIT" src="https://img.shields.io/badge/license-MIT-4f46e5?style=flat-square"></a>
</p>

<p><b>English</b> · <a href="README.zh-CN.md">简体中文</a></p>

<p align="center"><a href="https://github.com/FelixJiashengFu/open-math-index#start-of-content" title="Open the repository and select Star at the top right"><img src=".github/star.svg" width="192" height="36" alt="Star on GitHub · open-math-index"></a></p>

<p>
  <a href="https://felixjiashengfu.github.io/open-math-index/"><strong>▶ Live Web Atlas</strong></a> ·
  <a href="#what-this-is">What This Is</a> ·
  <a href="#ecosystem-panorama-13-platforms">Ecosystem</a> ·
  <a href="#14-mathematical-fields">Fields</a> ·
  <a href="#mathematical--algorithmic-foundations">Methodology &amp; Math</a> ·
  <a href="#architecture--weekly-automation">Architecture</a> ·
  <a href="#quick-start--programmatic-usage">Quick Start</a> ·
  <a href="#verification-ci--license">Verification &amp; License</a>
</p>

<img src="docs/assets/hero-preview.svg" width="920" alt="Entry counts and shares for {{domains_n}} mathematical fields, with a heatmap of the number of entries shared by each pair.">

<sub>Panel A shows shares of all {{total}} entries. An entry can belong to several fields. Both axes in B use the field numbers from A. Slashes mark self-comparisons.</sub>

</div>

---

## What This Is

Much of the core mathematical software is not on GitHub's `mathematics` topic, and a great deal of it is not on GitHub at all:

- **Formal proof archives.** The Isabelle Archive of Formal Proofs, the Lean Reservoir package index and the Rocq (Coq) opam repository hold thousands of refereed or versioned proof libraries.
- **Computer algebra ecosystems.** GAP packages and Macaulay2 packages are distributed with their systems, and `PARI/GP`, `GMP`, `MPFR`, `CoCoA` and `Giac` ship from their own sites.
- **swMATH and Netlib.** zbMATH Open indexes the software cited in the mathematical literature, and Netlib keeps the ACM TOMS Collected Algorithms and classic Fortran libraries (`SLATEC`, `QUADPACK`, `ODEPACK`, `MINPACK`).
- **Institutional forges.** `CADO-NFS`, `Why3`, `GMP-ECM`, `Flocq`, `Coquelicot` and `Sollya` live on `gitlab.inria.fr`; `Eigen` and `PETSc` on GitLab.com; `Gmsh` on ONELAB; `graph-tool` on its own forge.
- **Package registries.** PyPI, conda-forge, CRAN task views, Spack, Debian Science, Octave Forge and the Julia General registry each hold a large share.
- **Data and model hubs.** Archived paper code carries Zenodo DOIs, and math reasoning models and datasets live on Hugging Face.

Specialised low-star GitHub repositories stay invisible to lists sorted by stars.

**`OpenMathIndex`** puts all of them into one deduplicated atlas, synced every week. It adds bilingual (ZH + EN) descriptions, structured operators, more than 200 ZH↔EN math synonym groups with bitmask filtering, and a documented ranking formula.

<table>
  <tr>
    <td align="center" width="25%"><h3>{{total}}</h3><sub>Indexed entries<br>{{gh}} GitHub · {{non_gh}} beyond GitHub</sub></td>
    <td align="center" width="25%"><h3>{{platforms_n}} × {{sources_n}}</h3><sub>Populated platforms<br>× discovery channels</sub></td>
    <td align="center" width="25%"><h3>{{niche}}</h3><sub>Active niche gems (&lt;60★)<br>from a G = {{gini}} long tail</sub></td>
    <td align="center" width="25%"><h3>&lt; 60 ms</h3><sub>Warm search benchmark (CI)<br>{{repos_mb}} MB columnar index ({{compression}}×)</sub></td>
  </tr>
</table>

| What you want to do | Entry point | What it gives you |
|---|---|---|
| **Explore and filter all {{total}} tools** | [**Live Web Atlas**](https://felixjiashengfu.github.io/open-math-index/) (`src/`) | Search with `lang:`, `license:`, `platform:`, `stars:>` and `-negation`; ZH↔EN synonyms such as 定理证明 ↔ theorem proving; {{domains_n}} fields; {{platforms_n}} platforms; Lorenz and reliability analytics; CSV/JSON export |
| **Read the 8-chapter math & architecture notes** | [`docs/METHODOLOGY_AND_ARCHITECTURE.md`](docs/METHODOLOGY_AND_ARCHITECTURE.md) | Derivations from the {{sources_n}}-bit provenance mask and Gini $`G={{gini}}`$ to $`s^\star=2{,}153\star`$ saturation, with 21 checks |
| **Query the compact index from code** | [`public/data/repos.json`](public/data/repos.json) · [`meta.json`](public/data/meta.json) | {{fields_n}}-column dictionary/bitmask schema (`{{compression}}×` smaller than keyed JSON) plus {{desc_zh_n}} curated [`desc_zh.json`](public/data/desc_zh.json) summaries |
| **Suggest a missing math tool or run a local sync** | [Submit issue](https://github.com/FelixJiashengFu/open-math-index/issues/new?template=submit-repo.yml) · [`scripts/sync_refresh.py`](scripts/sync_refresh.py) | Submissions from any of the {{platforms_n}} forges or registries, plus a batched GraphQL refresh |

Three engineering guarantees:

1. **Math homonyms are rejected.** Mathematical words collide with unrelated software: `matrix` (Matrix chat servers), `prime` (PrimeNG and PrimeFaces), `sigma` (Sigma detection rules, sigma.js), `pi` (Pi-hole, Raspberry Pi), `vector` (vector graphics and vector databases), `graph` (GraphQL), `kernel` (operating systems), `topology` (network topology) and `stats` (profile-card generators). Every candidate passes [`score_math_relevance`](scripts/taxonomy.py) with negative boundary guards; interview-prep algorithm dumps and general LLM frameworks are rejected as well. Trusted math organisations, formal archives and CAS ecosystems take precedence. Unit tests and catalog gates check this.
2. **Each tool appears once.** When a PyPI, conda, CRAN, Spack, Zenodo, swMATH, AFP, Lean or Rocq record shares a GitHub slug, DOI or specific homepage with another record, `merge_all_platforms.py` folds it into the canonical card. Provenance bits, normalized licenses, install commands and peer-review flags carry over. The result has **zero duplicate `full_name` keys** across all {{total}} entries.
3. **Counts add up and outputs are deterministic.** Platform, language and license partitions each sum to exactly $`{{total_tex}}`$. `scripts/gen_visuals.py` writes byte-identical SVG figures on every run.

---

## Find and compare software

**[Download the current offline ZIP](https://felixjiashengfu.github.io/open-math-index/OpenMathIndex-offline.zip)** · [Release notes](CHANGELOG.md)

### Start with a question

| I want to… | Try this |
|---|---|
| Find solvers that span two fields | Open **Field overlaps** or [intersect differential equations and numerical analysis](https://felixjiashengfu.github.io/open-math-index/?q=domain%3Adifferential-equations+domain%3Anumerical-analysis&ui=en). Select any pair, inspect examples, then open its results. |
| Propagate measurement errors or rank model inputs | Open [Uncertainty and sensitivity](https://felixjiashengfu.github.io/open-math-index/?tab=collections&set=uncertainty&ui=en) and choose **Compare set**. Turn on **Differences only** to hide common values. |
| Find Python libraries with a recorded license | Try [`topic:linear-algebra lang:Python has:license`](https://felixjiashengfu.github.io/open-math-index/?q=topic%3Alinear-algebra+lang%3APython+has%3Alicense&ui=en). Select one search term to remove it. |
| Reuse a shortlist on another computer | Open **Saved → Back up library with notes**. Import the private JSON on the other device. Review the counts before merging. Existing notes take precedence. |

<div align="center">
<img src="docs/assets/field-map.png" width="940" alt="Field overlaps showing the shared tools, share of union and examples for differential equations and numerical analysis.">
</div>

The screenshot shows the 2026-12-17 snapshot. The map uses every current match before pagination. On small screens, pick field A and expand the ranked list to choose field B. Selecting a pair keeps your current query and filters.

**Search and refine.** Press **Ctrl/⌘ + K**, type `lang:` or `domain:`, then use the arrow keys and Enter. A quoted phrase such as `"linear algebra"` must occur in one field. Use `name:numpy`, `source:swmath` or `-lang:java` to narrow a query. Presence checks include `has:zh`, `has:release`, `has:license`, `has:homepage`, `has:topics` and `has:install`.

Each sidebar count shows the result of switching just that choice. Search all {{langs_n}} language labels and {{licenses_n}} license labels, including uncommon ones. When a single filter blocks all matches, a suggested change displays the number of results it would recover.

**Compare and share.** The {{collections_n}} searchable collections cover {{collection_tools_n}} tools, including [inverse problems](https://felixjiashengfu.github.io/open-math-index/?tab=collections&set=inverse-imaging&ui=en) and [equation discovery](https://felixjiashengfu.github.io/open-math-index/?tab=collections&set=equation-discovery&ui=en). Compare up to four tools across searches or collections. **Copy link** shares a search, tool, collection or comparison on the hosted site. Recipients see their current snapshot. Check upstream for license terms and releases.

**Metrics and privacy.** Use `stars:>=500`, `likes:>=20` or `citations:>10` to filter in one unit. The `metric` field identifies the applicable counter. Inapplicable counters are blank in CSV and `null` in JSON. Ordinary tool exports and links omit private notes. Keep the separate library backup private. It contains plain-text notes, saved searches and bookmarks.

## Ecosystem Panorama (13 Platforms)

<div align="center">
<img src="docs/assets/ecosystem-panorama.svg" width="920" alt="Platform counts on a logarithmic scale, with the ten most common language and license labels. {{non_gh_pct}}% of entries come from outside GitHub.">
</div>

<!-- oci:sort-rows col=4 -->

| # | Platform ID | Integrated sources & coverage | Tools | Share |
|---:|---|---|---:|---:|
| 0 | `github` | {{topics_n}} strict topics, {{readme_n}} README queries, {{orgs_n}} math orgs, {{awesome_n}} awesome lists, JOSS, arXiv code links, crates.io, npm, {{seeds_gh_n}} curated seeds | **{{plat_github}}** | {{plat_github_pct}}% |
| 1 | `gitlab` | GitLab.com, Framagit, Codeberg and institutional forges: `gitlab.inria.fr`, PLMlab (CNRS), Strasbourg, MPI Magdeburg, KDE, ONELAB, DUNE (`Eigen`, `PETSc`, `CADO-NFS`, `Why3`, `Gmsh`) | **{{plat_gitlab}}** | {{plat_gitlab_pct}}% |
| 2 | `swmath` | swMATH in zbMATH Open: software cited in the mathematical literature, classified by MSC 2020 | **{{plat_swmath}}** | {{plat_swmath_pct}}% |
| 3 | `formal-libs` | Isabelle Archive of Formal Proofs, Lean Reservoir and the Rocq/Coq opam repository | **{{plat_formal_libs}}** | {{plat_formal_libs_pct}}% |
| 4 | `cas-packages` | GAP package distribution and Macaulay2 packages (with certified-package flags) | **{{plat_cas_packages}}** | {{plat_cas_packages_pct}}% |
| 5 | `netlib` | Netlib and the ACM TOMS Collected Algorithms (CALGO): refereed numerical algorithms and classic Fortran libraries | **{{plat_netlib}}** | {{plat_netlib_pct}}% |
| 6 | `conda-pypi` | PyPI, conda-forge, CRAN task views, Spack and Debian Science blends via ecosyste.ms | **{{plat_conda_pypi}}** | {{plat_conda_pypi_pct}}% |
| 7 | `julia-matlab` | Julia General registry, Octave packages and MATLAB File Exchange | **{{plat_julia_matlab}}** | {{plat_julia_matlab_pct}}% |
| 8 | `zenodo` | DOI-minted research software archives on Zenodo | **{{plat_zenodo}}** | {{plat_zenodo_pct}}% |
| 9 | `huggingface` | Math reasoning and theorem-proving models, math datasets (`MATH`, `GSM8K`, `miniF2F`, `NuminaMath`) and Spaces | **{{plat_huggingface}}** | {{plat_huggingface_pct}}% |
| 10 | `journals` | Software papers via OpenAlex (`ACM TOMS`, `Mathematical Programming Computation`, `Journal of Statistical Software`, `Journal of Software for Algebra and Geometry`). Optional: needs an `OPENALEX_API_KEY` | **{{plat_journals}}** | {{plat_journals_pct}}% |
| 11 | `sourceforge` | Classic open-source math tools (`Maxima`, `REDUCE`, `lp_solve`, `msieve`, `MatCont`, `JAGS`, `gnuplot`) | **{{plat_sourceforge}}** | {{plat_sourceforge_pct}}% |
| 12 | `academic-web` | Standalone institute sites and math databases (`GMP`, `MPFR`, `PARI/GP`, `nauty`, `Mizar`, `TPTP`, `MIPLIB`, `OEIS`, `DLMF`) | **{{plat_academic_web}}** | {{plat_academic_web_pct}}% |

<!-- /oci:sort-rows -->

---

## 14 Mathematical Fields

Every entry carries a {{domains_n}}-bit field bitmask (`domMask`) and a list of indices into the {{subs_n}} subfields (`subIdxs`). Across the {{total}} entries there are **{{dom_assign}}** field assignments in total, or **{{avg_doms}} fields per tool**. The Shannon entropy is $`H = {{entropy}}\text{ bits}`$, which is **{{entropy_pct}}%** of $`\log_2 {{domains_n}}`$:

<!-- oci:sort-rows col=5 -->

| # | Field ID | English & Chinese scope | Subfields | Indexed tools | Representative flagships |
|---:|---|---|---:|---:|---|
| 1 | `algebra-number-theory` | Algebra & Number Theory · 代数与数论 | {{dom_algebra_number_theory_subs}} | **{{dom_algebra_number_theory}}** | `GAP`, `FLINT`, `PARI/GP`, `Hecke.jl`, `LMFDB`, `fplll`, `galois` |
| 2 | `computer-algebra` | Computer Algebra & Symbolic Computation · 计算机代数与符号计算 | {{dom_computer_algebra_subs}} | **{{dom_computer_algebra}}** | `SymPy`, `SageMath`, `Singular`, `Macaulay2`, `OSCAR`, `Maxima`, `msolve` |
| 3 | `geometry-topology` | Geometry & Topology · 几何与拓扑 | {{dom_geometry_topology_subs}} | **{{dom_geometry_topology}}** | `CGAL`, `GUDHI`, `SnapPy`, `Regina`, `polymake`, `libigl`, `geomstats` |
| 4 | `analysis` | Analysis · 分析学 | {{dom_analysis_subs}} | **{{dom_analysis}}** | `FFTW`, `mpmath`, `Boost.Math`, `PyWavelets`, `Chebfun`, `FINUFFT` |
| 5 | `differential-equations` | Differential Equations & Dynamical Systems · 微分方程与动力系统 | {{dom_differential_equations_subs}} | **{{dom_differential_equations}}** | `DifferentialEquations.jl`, `SUNDIALS`, `FEniCSx`, `deal.II`, `Dedalus`, `DynamicalSystems.jl` |
| 6 | `numerical-analysis` | Numerical Analysis & Scientific Computing · 数值分析与科学计算 | {{dom_numerical_analysis_subs}} | **{{dom_numerical_analysis}}** | `NumPy`, `SciPy`, `LAPACK`, `OpenBLAS`, `Eigen`, `PETSc`, `SuiteSparse` |
| 7 | `optimization-or` | Optimization & Operations Research · 最优化与运筹学 | {{dom_optimization_or_subs}} | **{{dom_optimization_or}}** | `CVXPY`, `JuMP`, `OR-Tools`, `HiGHS`, `SCIP`, `Ipopt`, `Pyomo` |
| 8 | `probability-statistics` | Probability & Statistics · 概率论与数理统计 | {{dom_probability_statistics_subs}} | **{{dom_probability_statistics}}** | `Stan`, `PyMC`, `statsmodels`, `R`, `lme4`, `emcee`, `GPyTorch` |
| 9 | `discrete-combinatorics` | Discrete Mathematics, Combinatorics & Graphs · 离散数学、组合与图论 | {{dom_discrete_combinatorics_subs}} | **{{dom_discrete_combinatorics}}** | `NetworkX`, `igraph`, `nauty`, `Graphs.jl`, `Kissat`, `OEIS` |
| 10 | `logic-formal` | Logic & Formalized Mathematics · 数理逻辑与形式化数学 | {{dom_logic_formal_subs}} | **{{dom_logic_formal}}** | `Lean 4`, `Mathlib`, `Rocq`, `Isabelle/AFP`, `Agda`, `Z3`, `cvc5` |
| 11 | `coding-crypto` | Coding, Information & Cryptographic Mathematics · 编码、信息论与密码数学 | {{dom_coding_crypto_subs}} | **{{dom_coding_crypto}}** | `AFF3CT`, `Microsoft SEAL`, `OpenFHE`, `arkworks`, `lattice-estimator`, `dit` |
| 12 | `applied-modeling` | Applied Mathematics & Modeling · 应用数学与数学建模 | {{dom_applied_modeling_subs}} | **{{dom_applied_modeling}}** | `QuantLib`, `python-control`, `Gambit`, `Covasim`, `COPASI`, `PyPortfolioOpt` |
| 13 | `ai4math` | AI for Mathematics & Reasoning · 数学 AI 与智能推理 | {{dom_ai4math_subs}} | **{{dom_ai4math}}** | `LeanDojo`, `DeepSeek-Prover`, `MATH`, `miniF2F`, `PySR`, `AlphaGeometry` |
| 14 | `general-education` | General Math, Education & Visualization · 通用数学、教育与可视化 | {{dom_general_education_subs}} | **{{dom_general_education}}** | `manim`, `GeoGebra`, `MathJax`, `KaTeX`, `Mathigon`, awesome lists |

<!-- /oci:sort-rows -->

---

## Mathematical & Algorithmic Foundations

> **Full methodology**: [**`docs/METHODOLOGY_AND_ARCHITECTURE.md`**](docs/METHODOLOGY_AND_ARCHITECTURE.md) ([简体中文版](docs/METHODOLOGY_AND_ARCHITECTURE.zh-CN.md)) derives every ranking equation, trap guard, deduplication rule and client retrieval bound. [`scripts/verify_methodology.py`](scripts/verify_methodology.py) backs it with **21 automated checks**.

<div align="center">
<img src="docs/assets/analytics-math-panels.svg" width="920" alt="GitHub star concentration (Gini {{gini}}), source counts, impact and recency scores. The top 1% of GitHub repositories account for {{top1_pct}}% of stars.">
</div>

### 1. Normalized quality score (`compute_quality_and_flags`)

Popularity signals differ across the {{platforms_n}} platforms. They are mapped onto one bounded score $`Q(r) \in [1.0, 100.0]`$ that combines:

- platform-calibrated impact $`I_p`$
- exponentially decaying maintenance recency $`R(\Delta t)`$
- engineering hygiene $`H_{\mathrm{hyg}} \in [0, 20]`$
- provenance $`P_{\mathrm{prov}} \in [0, 13]`$
- a fixed `-18` penalty for archived repositories

```math
Q(r) = \operatorname{clip}_{[1,100]}\!\Bigl(I_p(s, d) + 22\,e^{-\Delta t/365} + H_{\mathrm{hyg}}(r) + \min\!\bigl(13, \tfrac{1}{10}S_{\mathrm{rel}}\bigr) - 18\,\mathbf{1}_{\mathrm{arch}}\Bigr).
```

GitHub impact saturates at $`s^{\star} = 10^{45/13.5} - 1 \approx 2{,}153.43`$ stars, with $`I_{\mathrm{GH}}(s) = \min(45,\, 13.5\log_{10}(s+1))`$. Recency halves every $`t_{1/2} = 365\ln 2 \approx 253.00`$ days. Refereed AFP entries, certified Macaulay2 packages, accepted GAP packages, ACM TOMS algorithms and swMATH tools cited by at least three papers count as peer-reviewed.

### 2. Star concentration (Gini $`G`$) and niche-gem detection

Across all $`N = {{gh_tex}}`$ GitHub mathematics repositories, ordered by stars, the Gini coefficient shows extreme skew:

```math
G = \frac{\sum_{i=1}^{N}(2i - N - 1)\,s_{(i)}}{N\sum_{i=1}^{N} s_{(i)}} = {{gini}} \qquad (\text{top }1\% = {{top1_pct}}\%\text{ of stars},\;\; s < 60\text{ accounts for }{{lt60_pct}}\%).
```

Sorting by stars alone hides specialised research code. OpenMathIndex surfaces **{{niche}} active niche gems** (`{{niche_pct}}%` of the catalog) with this rule:

```math
\mathrm{IsNicheGem}(r) \iff \neg\mathrm{archived} \;\land\; s < 60 \;\land\; (\Delta t \le 365 \lor \mathrm{has\_release}) \;\land\; S_{\mathrm{rel}} \ge 35.
```

### 3. Channel overlap (capture–recapture)

Every record packs a {{sources_n}}-bit source mask $`\sigma_i`$:

- **{{ch1}} entries (`{{ch1_pct}}%`)** are found by one channel alone ($`\operatorname{popcount}(\sigma_i)=1`$).
- **{{ch_multi}} entries (`{{ch_multi_pct}}%`)** are confirmed by 2 to {{ch_max}} independent channels: `{{ch2}}` by 2 channels, `{{ch3}}` by 3 and `{{ch4p}}` by 4 or more.

---

## Architecture & Weekly Automation

<div align="center">
<img src="docs/assets/architecture-pipeline.svg" width="920" alt="Weekly data flow from {{platforms_n}} platforms through deduplication, classification and validation to the catalog, metadata, Chinese descriptions and changelog.">
</div>

| Path | Role & contents |
|---|---|
| [`scripts/taxonomy.py`](scripts/taxonomy.py) | {{domains_n}} fields, {{subs_n}} subfields, MSC 2020 mapping, 13 platforms, {{sources_n}} sources, trap guards, trusted math forges and quality scoring |
| [`scripts/crawl_github_math.py`](scripts/crawl_github_math.py) | GitHub crawler: topics with date sharding, README queries, orgs, awesome lists, JOSS, arXiv code links, crates/npm, plus links found by the external crawlers |
| [`scripts/crawl_science_ai.py`](scripts/crawl_science_ai.py) · [`crawl_forges_pkgs.py`](scripts/crawl_forges_pkgs.py) · [`crawl_ecosystems_ext.py`](scripts/crawl_ecosystems_ext.py) | swMATH, Isabelle AFP, Lean Reservoir, Rocq opam, GAP, Macaulay2, ACM TOMS, Zenodo, Hugging Face, OpenAlex; GitLab, Codeberg and institutional forges, SourceForge; PyPI, conda, CRAN task views, Octave, Spack, Debian Science, Julia and MATLAB |
| [`scripts/merge_all_platforms.py`](scripts/merge_all_platforms.py) · [`normalizers.py`](scripts/normalizers.py) | Cross-platform slug/DOI/homepage deduplication, SPDX/language/URL normalization and the {{fields_n}}-column JSON builder |
| [`scripts/verify_catalog.py`](scripts/verify_catalog.py) · [`verify_methodology.py`](scripts/verify_methodology.py) | Schema, hygiene and benchmark gate, plus 21 mathematical, conservation and empirical checks |
| [`scripts/gen_visuals.py`](scripts/gen_visuals.py) · [`render_social_preview.py`](scripts/render_social_preview.py) · [`render_docs.py`](scripts/render_docs.py) · [`check_math.mjs`](scripts/check_math.mjs) | Deterministic EN/ZH SVG figures (`docs/assets/`), the social preview PNG, README rendering from templates, MathJax and link linter |
| [`data/`](data/) · [`public/data/`](public/data/) | {{seeds_gh_n}} GitHub seeds, {{seeds_ngh_n}} non-GitHub seeds, {{topics_n}} strict topics, `repos.json` (`{{repos_mb}} MB`), `meta.json`, `desc_zh.json` (`{{desc_zh_n}}` curated ZH) |
| [`src/`](src/) | React 19 + TypeScript + Tailwind v4 web atlas (math-symbol mosaic hero, insights view, Lorenz and license analytics, structured and ZH↔EN synonym search); WebGL2 glass controls from [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass) (MIT, see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)) |
| [`.github/workflows/`](.github/workflows/) | [`ci.yml`](.github/workflows/ci.yml) (Python, MathJax, SVG and Vite checks) and [`weekly-sync.yml`](.github/workflows/weekly-sync.yml) (Monday `03:00 UTC` sync and Pages deploy) |

---

## Quick Start & Programmatic Usage

### Run the web atlas locally

```bash
git clone https://github.com/FelixJiashengFu/open-math-index.git
cd open-math-index
npm ci
npm run dev      # local Vite dev server
npm run build    # production bundle -> dist/
```

### Single-file offline edition

Every Pages build includes a ZIP of the same snapshot. Unzip it and open `OpenMathIndex-offline.html`. To build locally, run `npm run offline` and open `.cache/open-math-index-offline.html`. The snapshot embeds the entire catalog and interface. External project pages need a connection. Link sharing is hidden offline and local-file storage depends on the browser. Run `npm run build:pages` with Node.js and Python 3 to reproduce the site and ZIP in `dist/`.

The weekly sync publishes a preview of the first 200 non-archived tools for the web catalog. Only a small sample is shown while the full catalog loads. Filtered links skip the preview. Run `npm test` to check the production build, loading, search and saved selections. Run `python scripts/check_collections.py --strict` to verify every featured tool.

### Full multi-platform crawl (needs `gh auth login` or `GITHUB_TOKEN`)

```bash
python3 -u scripts/crawl_science_ai.py --mode full        # swMATH, AFP, Lean, Rocq, GAP, Macaulay2, TOMS, Zenodo, HF ...
python3 -u scripts/crawl_forges_pkgs.py --mode full       # GitLab, Codeberg, institutional forges, SourceForge
python3 -u scripts/crawl_ecosystems_ext.py --mode full    # PyPI, conda, CRAN, Octave, Spack, Debian, Julia, MATLAB
python3 -u scripts/crawl_github_math.py --mode full       # GitHub channels + external links
python3 -u scripts/merge_all_platforms.py --mode full --reclassify
python3 scripts/verify_catalog.py && python3 scripts/verify_methodology.py
python3 scripts/gen_visuals.py && python3 scripts/render_docs.py
```

Optional environment variables: `OPENALEX_API_KEY` turns on the journals connector; `ZENODO_TOKEN` raises the Zenodo page size; `CRAWLER_USER_AGENT` overrides the generic crawler user agent.

### Query `public/data/repos.json` in Python

```python
import json

meta = json.load(open("public/data/meta.json", encoding="utf-8"))
raw = json.load(open("public/data/repos.json", encoding="utf-8"))
fields = raw["fields"]  # {{fields_n}} compact columns

logic_bit = 1 << next(i for i, d in enumerate(meta["domains"]) if d["id"] == "logic-formal")
provers = sorted(
    (dict(zip(fields, row)) for row in raw["rows"] if row[10] & logic_bit),
    key=lambda r: -r["quality"],
)
print(f"{len(provers)} logic / formal-proof tools; top-1: {provers[0]['fullName']} (Q={provers[0]['quality']})")
```

---

## Verification, CI & License

```bash
# 1. Python taxonomy, trap-guard, connector, deduplication and seed tests
python3 -m unittest discover -s scripts/tests -v

# 2. Catalog integrity and cross-platform benchmark gate
python3 scripts/verify_catalog.py

# 3. 21 mathematical, conservation, Gini and seed-recall checks
python3 scripts/verify_methodology.py

# 3b. Every number in this README is rendered from docs/templates/*.tpl + public/data
python3 scripts/render_docs.py --check

# 4. Deterministic SVG generation and MathJax/link validation
python3 scripts/gen_visuals.py
(cd scripts && npm ci) && node scripts/check_math.mjs README.md README.zh-CN.md docs/METHODOLOGY_AND_ARCHITECTURE.md docs/METHODOLOGY_AND_ARCHITECTURE.zh-CN.md

# 5. TypeScript build and client latency benchmark (< 60 ms per query)
npm run build && node scripts/verify_frontend.mjs
```

* **License**: [MIT License](LICENSE). Catalog entries link to upstream projects, which keep their own licenses.
* **Author**: **Fe** ([@FelixJiashengFu](https://github.com/FelixJiashengFu)) · sister projects [OpenChemIndex](https://github.com/FelixJiashengFu/open-chem-index) and [OpenPhysIndex](https://github.com/FelixJiashengFu/open-phys-index).
