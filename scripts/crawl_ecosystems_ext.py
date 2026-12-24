#!/usr/bin/env python3
"""
OpenMathIndex — Package Ecosystems Crawler.

Writes normalized records to `.cache/ext_ecosystems.json` (Python 3.12 stdlib only).

Sources:
  1. ecosyste.ms cross-registry keyword index (PyPI, conda, CRAN, npm, crates.io,
     Julia, Hackage, Go, ...) for ~60 mathematics keywords        platform=conda-pypi / julia-matlab
  2. CRAN Task Views for mathematics & statistics (curated)        platform=conda-pypi   source=cran
  3. Spack package index (HPC numerical libraries)                 platform=conda-pypi   source=spack
  4. Debian Science blend: mathematics, numerical computation,
     statistics, logic and geometry tasks                          platform=conda-pypi   source=debian
  5. GNU Octave package index                                      platform=julia-matlab source=matlab
  6. MATLAB Central File Exchange (community search API)           platform=julia-matlab source=matlab
"""

from __future__ import annotations

import argparse
import re
import sys
import urllib.parse
from pathlib import Path
from typing import Any

sys.path.insert(0, str(Path(__file__).resolve().parent))
from ext_common import (  # noqa: E402
    CACHE_DIR,
    GENERIC_TRAP_RE,
    clean_html,
    extract_github_url,
    http_get_json,
    http_get_text,
    make_record,
    run_connectors,
)
from normalizers import sanitize_install_cmd  # noqa: E402

DEFAULT_OUT = CACHE_DIR / "ext_ecosystems.json"

ECOSYSTEM_KEYWORDS = [
    "mathematics", "math", "maths", "algebra", "linear-algebra", "number-theory", "computer-algebra",
    "symbolic-math", "symbolic-computation", "cas", "geometry", "computational-geometry", "topology",
    "algebraic-topology", "combinatorics", "graph-theory", "numerical-analysis", "numerical-methods",
    "optimization", "linear-programming", "convex-optimization", "mixed-integer-programming",
    "operations-research", "statistics", "probability", "bayesian", "bayesian-inference", "stochastic-processes",
    "differential-equations", "ode", "pde", "finite-element", "interpolation", "quadrature", "special-functions",
    "polynomials", "sparse-matrix", "eigenvalues", "fft", "theorem-proving", "proof-assistant",
    "formal-verification", "logic", "sat-solver", "smt-solver", "category-theory", "group-theory",
    "elliptic-curves", "arbitrary-precision", "bignum", "interval-arithmetic", "automatic-differentiation",
    "symbolic-regression", "dynamical-systems", "fractals", "mathml", "katex", "tensor-algebra",
    "time-series", "regression", "game-theory", "numerical-integration", "root-finding",
]

# ecosyste.ms ecosystem → (platform, source, install template)
ECOSYSTEM_MAP: dict[str, tuple[str, str, str]] = {
    "pypi": ("conda-pypi", "pypi", "pip install {name}"),
    "conda": ("conda-pypi", "conda", "conda install -c conda-forge {name}"),
    "cran": ("conda-pypi", "cran", "install.packages(\"{name}\")"),
    "npm": ("conda-pypi", "npm", "npm install {name}"),
    "cargo": ("conda-pypi", "crates", "cargo add {name}"),
    "julia": ("julia-matlab", "julia", "] add {name}"),
    "go": ("conda-pypi", "pypi", "go get {name}"),
    "maven": ("conda-pypi", "pypi", ""),
    "nuget": ("conda-pypi", "pypi", "dotnet add package {name}"),
    "rubygems": ("conda-pypi", "pypi", "gem install {name}"),
    "hackage": ("conda-pypi", "pypi", "cabal install {name}"),
    "spack": ("conda-pypi", "spack", "spack install {name}"),
    "debian": ("conda-pypi", "debian", "sudo apt install {name}"),
}


def crawl_ecosystems(mode: str) -> list[dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    pages = 2 if mode == "weekly" else 10
    for kw in ECOSYSTEM_KEYWORDS:
        for page in range(1, pages + 1):
            url = f"https://packages.ecosyste.ms/api/v1/keywords/{urllib.parse.quote(kw)}?per_page=100&page={page}"
            try:
                d = http_get_json(url, min_interval=0.35, timeout=60)
            except Exception:
                break
            pkgs = (d or {}).get("packages") or []
            if not pkgs:
                break
            for p in pkgs:
                eco = str(p.get("ecosystem") or "").lower()
                if eco not in ECOSYSTEM_MAP:
                    continue
                platform, source, tmpl = ECOSYSTEM_MAP[eco]
                name = str(p.get("name") or "").strip()
                if not name:
                    continue
                key = f"{eco}:{name.lower()}"
                if key in out:
                    continue
                desc = clean_html(p.get("description"), 400)
                kws = [k for k in (p.get("keywords_array") or []) if isinstance(k, str)]
                if GENERIC_TRAP_RE.search(f"{name} {desc} {' '.join(kws)}"):
                    continue
                repo_meta = p.get("repo_metadata") or {}
                # The Go module proxy lists any fetched GitHub repo; keep only repos written in Go
                repo_lang = str(repo_meta.get("language") or "").strip().lower()
                if eco == "go" and repo_lang and repo_lang != "go":
                    continue
                downloads = int(p.get("downloads") or 0)
                deps = int(p.get("dependent_repos_count") or 0) + int(p.get("dependent_packages_count") or 0)
                stars = int(repo_meta.get("stargazers_count") or 0)
                # Skip abandoned placeholder uploads: no description, no users, no repository
                if not desc and not stars and downloads < 100 and not deps:
                    continue
                repo_url = str(p.get("repository_url") or "")
                out[key] = make_record(
                    rec_id=key,
                    full_name=f"{eco}:{name}",
                    platform=platform,
                    source=source,
                    url=str(p.get("registry_url") or repo_url or p.get("homepage") or ""),
                    github_url=extract_github_url(repo_url, p.get("homepage") or ""),
                    description=desc or str(repo_meta.get("description") or ""),
                    stars=stars,
                    forks=int(repo_meta.get("forks_count") or 0),
                    downloads=downloads,
                    language=str(repo_meta.get("language") or ""),
                    license_str=str(p.get("license_expression") or (p.get("normalized_licenses") or [""])[0] or ""),
                    topics=kws[:10] or [kw],
                    homepage=str(p.get("homepage") or ""),
                    release_tag=str(p.get("latest_release_number") or "")[:32],
                    created_at=str(p.get("first_release_published_at") or ""),
                    pushed_at=str(p.get("latest_release_published_at") or repo_meta.get("pushed_at") or ""),
                    install_cmd=sanitize_install_cmd(
                        (p.get("install_command") or tmpl.format(name=name)) if tmpl or p.get("install_command") else ""
                    ),
                )
            if len(pkgs) < 100:
                break
    return list(out.values())


# ---------------------------------------------------------------------------
# Spack
# ---------------------------------------------------------------------------

SPACK_MATH_RE = re.compile(
    r"\b(?:math\w*|algebra\w*|linear algebra|blas|lapack|eigen\w*|sparse (?:direct |linear )?solver\w*|"
    r"sparse matri\w*|matri(?:x|ces)|factori[sz]ation|preconditioner\w*|krylov|multigrid|numerical\w*|"
    r"finite element\w*|discontinuous galerkin|spectral method\w*|ode\b|pde\b|differential equation\w*|"
    r"optimi[sz]\w*|linear programming|integer programming|nonlinear programming|mixed[- ]integer|"
    r"quadratic programming|interior[- ]point|statistic\w*|probabilit\w*|random number\w*|bayesian|"
    r"polynomial\w*|number theory|primality|factoring|arbitrary precision|multiple precision|multiprecision|"
    r"floating[- ]point|interval arithmetic|fft|fourier|wavelet\w*|interpolation|quadrature|special function\w*|"
    r"geometr\w*|topolog\w*|mesh generation|delaunay|voronoi|convex hull|graph partition\w*|graph algorithm\w*|"
    r"combinator\w*|computer algebra|symbolic|theorem prover|proof assistant|sat solver|smt solver|"
    r"automatic differentiation|tensor\w*)\b",
    re.I,
)


def crawl_spack(mode: str) -> list[dict[str, Any]]:
    pkgs = http_get_json("https://packages.spack.io/data/packages.json", timeout=120)
    out = []
    for p in pkgs or []:
        name = str(p.get("name") or "").strip()
        desc = clean_html(p.get("description"), 400)
        if not name or not desc or not SPACK_MATH_RE.search(desc) or GENERIC_TRAP_RE.search(desc):
            continue
        # Language-binding re-packages are already indexed from their own registries
        if name.startswith(("py-", "r-", "perl-", "lua-", "rust-", "go-", "julia-")):
            continue
        out.append(make_record(
            rec_id=f"spack:{name}",
            full_name=f"spack:{name}",
            platform="conda-pypi",
            source="spack",
            url=f"https://packages.spack.io/package.html?name={urllib.parse.quote(name)}",
            description=desc,
            topics=["spack", "hpc"],
            install_cmd=f"spack install {name}",
        ))
    return out


# ---------------------------------------------------------------------------
# Debian blends
# ---------------------------------------------------------------------------

DEBIAN_TASKS = [
    ("science", "mathematics"), ("science", "mathematics-dev"), ("science", "numericalcomputation"),
    ("science", "statistics"), ("science", "logic"), ("science", "geometry"),
]
_DEB_DESC_RE = re.compile(r'<div class="pkgdesc">\s*<div>(.*?)</div>', re.S)
_DEB_HOME_RE = re.compile(r'<span><a href="(https?://[^"]+)">')
_DEB_LONG_RE = re.compile(r'<td colspan="2" class="project-description">(.*?)(?:<div class="published">|</td>)', re.S)


def crawl_debian(mode: str) -> list[dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    for blend, task in DEBIAN_TASKS:
        try:
            page = http_get_text(f"https://blends.debian.org/{blend}/tasks/{task}", accept="text/html", min_interval=0.8)
        except Exception:
            continue
        for chunk in page.split('<table class="project" summary="')[1:]:
            pkg, body = chunk[: chunk.find('"')], chunk
            if not re.fullmatch(r"[a-z0-9.+-]+", pkg) or pkg in out:
                continue
            short = clean_html((_DEB_DESC_RE.search(body) or [None, ""])[1], 200)
            if short.startswith("???"):
                short = ""
            longd = clean_html((_DEB_LONG_RE.search(body) or [None, ""])[1], 320)
            home = (_DEB_HOME_RE.search(body) or [None, ""])[1]
            desc = (short + (". " + longd if longd and longd not in short else "")).strip(". ")
            if not desc:
                if not home:
                    continue
                # Many Debian Math Team packages have no short description in the blends page
                desc = f"{pkg}: Debian Science {task.replace('-dev', '')} package (upstream {home})"
            out[pkg] = make_record(
                rec_id=f"debian:{pkg}",
                full_name=f"debian:{pkg}",
                platform="conda-pypi",
                source="debian",
                url=f"https://packages.debian.org/sid/{pkg}",
                github_url=extract_github_url(home),
                description=desc,
                topics=["debian-science", {"numericalcomputation": "numerical-methods", "logic": "mathematical-logic"}.get(task.replace("-dev", ""), task.replace("-dev", ""))],
                homepage=home,
                install_cmd=f"sudo apt install {pkg}",
            )
    return list(out.values())


# ---------------------------------------------------------------------------
# MATLAB File Exchange
# ---------------------------------------------------------------------------

MATLAB_QUERIES = [
    "mathematics", "linear algebra", "matrix decomposition", "eigenvalue", "sparse matrix", "numerical integration",
    "ode solver", "pde solver", "finite element", "spectral method", "chebfun", "optimization", "linear programming",
    "genetic algorithm", "particle swarm", "convex optimization", "statistics", "probability distribution",
    "bayesian", "markov chain", "time series", "graph theory", "combinatorics", "number theory", "polynomial",
    "symbolic math", "interpolation", "spline", "wavelet", "fractal", "dynamical systems", "special functions",
    "multiprecision", "geometry", "topology", "game theory", "fourier",
]


def crawl_matlab(mode: str) -> list[dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    pages = 1 if mode == "weekly" else 6
    failures = 0
    for q in MATLAB_QUERIES:
        for page in range(1, pages + 1):
            url = (
                "https://api.mathworks.com/community/v1/search?scope=file-exchange&query="
                + urllib.parse.quote(q) + f"&page={page}&count=20"
            )
            try:
                d = http_get_json(url, min_interval=0.8, retries=2)
            except Exception as exc:
                failures += 1
                if failures >= 6 and not out:
                    # API down server-side: fail the connector so the previous snapshot is kept
                    raise RuntimeError(f"MATLAB File Exchange API unavailable ({exc})") from exc
                continue  # the API intermittently 500s on single pages
            items = d.get("items") or []
            for it in items:
                fid = str(it.get("id") or "")
                title = clean_html(it.get("title"), 120)
                if not fid or not title or fid in out:
                    continue
                dl = int(it.get("download_count") or 0)
                rating_n = int(it.get("rating_count") or 0)
                if dl < 150 and rating_n < 3:
                    continue
                desc = clean_html(it.get("description"), 400)
                if GENERIC_TRAP_RE.search(f"{title} {desc}"):
                    continue
                out[fid] = make_record(
                    rec_id=f"matlab:{fid}",
                    full_name=f"MATLAB:{title}",
                    platform="julia-matlab",
                    source="matlab",
                    url=str(it.get("url") or f"https://www.mathworks.com/matlabcentral/fileexchange/{fid}"),
                    description=desc,
                    stars=rating_n,
                    downloads=dl,
                    language="MATLAB",
                    topics=[t for t in (it.get("tags") or []) if isinstance(t, str)][:10],
                    release_tag=str(it.get("version") or ""),
                    created_at=str(it.get("created_date") or ""),
                    pushed_at=str(it.get("updated_date") or ""),
                    install_cmd="Add-On Explorer in MATLAB, or download from File Exchange",
                )
            if not d.get("has_more"):
                break
    return list(out.values())


# ---------------------------------------------------------------------------
# CRAN Task Views (mathematics & statistics)
# ---------------------------------------------------------------------------

CRAN_VIEWS = [
    "NumericalMathematics", "Optimization", "DifferentialEquations", "Distributions", "Bayesian", "TimeSeries",
    "Cluster", "ExperimentalDesign", "ExtremeValue", "FunctionalData", "GraphicalModels", "MissingData",
    "MixedModels", "Robust", "Survival", "CausalInference", "CompositionalData", "MetaAnalysis", "Psychometrics",
    "TeachingStatistics", "NetworkAnalysis", "Finance", "ActuarialScience",
]
_CRAN_PKG_RE = re.compile(r"\.\./packages/([A-Za-z0-9.]+)/index\.html")
_CRAN_TITLE_RE = re.compile(
    r'<td><a href="[^"]*/packages/([^/]+)/index.html"><span class="CRAN">[^<]*</span></a></td>\s*<td>(.*?)</td>', re.S
)


def _view_topic(view: str) -> str:
    return re.sub(r"(?<!^)(?=[A-Z])", "-", view).lower()


def crawl_cran_views(mode: str) -> list[dict[str, Any]]:
    titles = dict(_CRAN_TITLE_RE.findall(http_get_text(
        "https://cran.r-project.org/web/packages/available_packages_by_name.html", accept="text/html", timeout=120
    )))
    members: dict[str, list[str]] = {}
    for view in CRAN_VIEWS:
        try:
            page = http_get_text(f"https://cran.r-project.org/web/views/{view}.html", accept="text/html", min_interval=0.5)
        except Exception:
            continue
        for pkg in dict.fromkeys(_CRAN_PKG_RE.findall(page)):
            if pkg in titles and pkg != "ctv":
                members.setdefault(pkg, []).append(view)
    out = []
    for pkg, views in sorted(members.items()):
        meta: dict[str, Any] = {}
        if mode != "weekly":
            try:
                meta = http_get_json(
                    f"https://packages.ecosyste.ms/api/v1/registries/cran.r-project.org/packages/{urllib.parse.quote(pkg)}",
                    min_interval=0.3, retries=1, timeout=30,
                ) or {}
            except Exception:
                meta = {}
        repo_meta = meta.get("repo_metadata") or {}
        title = clean_html(titles.get(pkg, ""), 160)
        long_desc = clean_html(meta.get("description") or "", 300)
        desc = title + (". " + long_desc if long_desc and long_desc.lower() != title.lower() else "")
        out.append(make_record(
            rec_id=f"cran:{pkg.lower()}",
            full_name=f"cran:{pkg}",
            platform="conda-pypi",
            source="cran",
            url=f"https://cran.r-project.org/package={pkg}",
            github_url=extract_github_url(str(meta.get("repository_url") or ""), str(meta.get("homepage") or "")),
            description=desc,
            stars=int(repo_meta.get("stargazers_count") or 0),
            forks=int(repo_meta.get("forks_count") or 0),
            downloads=int(meta.get("downloads") or 0),
            language="R",
            license_str=str(meta.get("licenses") or ""),
            topics=["r-package", "cran-task-view"] + [_view_topic(v) for v in views][:6],
            homepage=str(meta.get("homepage") or ""),
            release_tag=str(meta.get("latest_release_number") or ""),
            created_at=str(meta.get("first_release_published_at") or ""),
            pushed_at=str(meta.get("latest_release_published_at") or ""),
            install_cmd=f'install.packages("{pkg}")',
        ))
    return out


# ---------------------------------------------------------------------------
# GNU Octave packages
# ---------------------------------------------------------------------------

_OCT_ROW_RE = re.compile(
    r'<td><a href="/packages/([a-z0-9_-]+)">[^<]*</a></td>\s*<td><div class="description">(.*?)</div></td>\s*'
    r'<td>(?:<a href="([^"]+)">(\d*)</a>)?</td>\s*<td>([^<]*)</td>\s*<td>([^<]*)</td>',
    re.S,
)


def crawl_octave(mode: str) -> list[dict[str, Any]]:
    page = http_get_text("https://gnu-octave.github.io/packages/", accept="text/html", timeout=90)
    out = []
    for name, desc, repo, stars, ver, date in _OCT_ROW_RE.findall(page):
        desc = clean_html(desc, 400)
        if not desc:
            continue
        out.append(make_record(
            rec_id=f"octave:{name}",
            full_name=f"octave:{name}",
            platform="julia-matlab",
            source="matlab",
            url=f"https://gnu-octave.github.io/packages/{name}",
            github_url=extract_github_url(repo),
            description=f"GNU Octave package — {desc}",
            stars=int(stars or 0),
            language="MATLAB",
            topics=["octave", "gnu-octave"],
            homepage=repo,
            release_tag=ver.strip(),
            pushed_at=date.strip(),
            install_cmd=f"pkg install -forge {name}" if not repo else f"pkg install {name}",
        ))
    return out


CONNECTORS = [
    ("ecosystems", crawl_ecosystems),
    ("cran", crawl_cran_views),
    ("octave", crawl_octave),
    ("spack", crawl_spack),
    ("debian", crawl_debian),
    ("matlab", crawl_matlab),
]


def main() -> int:
    parser = argparse.ArgumentParser(description="Crawl package ecosystems for OpenMathIndex.")
    parser.add_argument("--mode", choices=["full", "weekly"], default="full")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--sources", type=str, default="", help="Optional comma-separated subset of sources.")
    args = parser.parse_args()
    selected = {s.strip().lower() for s in args.sources.split(",") if s.strip()} or None
    return run_connectors("crawl_ecosystems_ext.py", CONNECTORS, args.mode, args.out, selected)


if __name__ == "__main__":
    sys.exit(main())
