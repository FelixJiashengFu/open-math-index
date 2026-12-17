# Security Policy

## Reporting a Vulnerability

If you find a security vulnerability in the OpenMathIndex web atlas, build toolchain or catalog pipeline (for example XSS in description or search rendering, unsafe URL handling, or workflow privilege issues), please report it privately through [GitHub Security Advisories](https://github.com/FelixJiashengFu/open-math-index/security/advisories/new) instead of posting exploit details publicly.

## Token & Crawler Hygiene

- GitHub Actions uses `CRAWLER_TOKEN` (or the scoped `GITHUB_TOKEN`) only in memory, in HTTPS API headers. Credentials are never logged or written to `data/`, `public/` or workflow artifacts.
- Optional secrets `OPENALEX_API_KEY` and `ZENODO_TOKEN` are read from the environment in the same way and are never persisted.
- External registries (swMATH/zbMATH Open, the Isabelle AFP mirror, Lean Reservoir, Rocq opam, GAP and Macaulay2 package indexes, Netlib, Zenodo, Hugging Face, ecosyste.ms, CRAN, Octave packages, Spack, Debian, MATLAB File Exchange, GitLab instances, Codeberg, SourceForge) are queried through public read-only endpoints with polite pacing and a generic crawler user agent (`CRAWLER_USER_AGENT` overrides it).
- The site is a fully static client-side build with no backend state and no user telemetry.
