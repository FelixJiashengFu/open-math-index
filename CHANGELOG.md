# Changelog

All notable releases and catalog milestones of **OpenMathIndex** are documented here.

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
