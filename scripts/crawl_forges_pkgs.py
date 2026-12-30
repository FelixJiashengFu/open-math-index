#!/usr/bin/env python3
"""
OpenMathIndex — Non-GitHub Code Forges Crawler.

Writes normalized records to `.cache/ext_forges_pkgs.json` (Python 3.12 stdlib only).

Sources:
  1. gitlab.com + framagit.org topic search (mathematics topics, star-ranked)   platform=gitlab       source=gitlab
  2. Codeberg (Forgejo) topic search                                           platform=gitlab       source=gitlab
  3. Institutional GitLabs: Inria, CNRS PLMlab (French maths labs),
     IRMA Strasbourg, MPI Magdeburg (public projects, star-ranked)             platform=gitlab       source=gitlab
  4. SourceForge mathematics & statistics directories                          platform=sourceforge  source=sourceforge
"""

from __future__ import annotations

import argparse
import concurrent.futures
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

DEFAULT_OUT = CACHE_DIR / "ext_forges_pkgs.json"

GITLAB_COM_TOPICS = [
    "mathematics", "math", "maths", "algebra", "linear-algebra", "number-theory", "computer-algebra",
    "symbolic-computation", "cas", "geometry", "topology", "algebraic-geometry", "differential-geometry",
    "combinatorics", "graph-theory", "numerical-analysis", "numerical-methods", "numerical-linear-algebra",
    "finite-element", "finite-elements", "fem", "pde", "ode", "differential-equations", "optimization",
    "linear-programming", "mixed-integer-programming", "convex-optimization", "operations-research",
    "statistics", "probability", "bayesian", "stochastic-processes", "time-series", "theorem-proving",
    "proof-assistant", "formal-proof", "formal-verification", "coq", "rocq", "lean", "isabelle", "agda",
    "logic", "sat-solver", "smt", "category-theory", "type-theory", "group-theory", "cryptography-math",
    "elliptic-curves", "lattice-reduction", "dynamical-systems", "fractals", "mathematical-modelling",
    "interval-arithmetic", "multiprecision", "arbitrary-precision", "sagemath", "julia-math", "octave",
    "tikz", "geogebra", "math-education",
]
# Same topic search on other public GitLab-CE forges
GITLAB_TOPIC_HOSTS = {"gitlab.com": 5, "framagit.org": 2}

# Host -> (label, max pages of 100 star-ranked public projects)
INSTITUTIONAL_GITLABS = {
    "gitlab.inria.fr": ("Inria", 30),
    "plmlab.math.cnrs.fr": ("PLMlab-CNRS-Math", 12),
    "gitlab.math.unistra.fr": ("IRMA-Strasbourg", 4),
    "gitlab.mpi-magdeburg.mpg.de": ("MPI-Magdeburg", 4),
}
# Instances run by mathematics institutes: every project there is a mathematics project
MATH_INSTITUTE_HOSTS = {"plmlab.math.cnrs.fr", "gitlab.math.unistra.fr"}


def _gitlab_record(p: dict[str, Any], host: str, label: str = "") -> dict[str, Any] | None:
    path = str(p.get("path_with_namespace") or "")
    if not path or p.get("forked_from_project"):
        return None
    desc = clean_html(p.get("description"), 400)
    web = str(p.get("web_url") or f"https://{host}/{path}")
    topics = list(p.get("topics") or p.get("tag_list") or [])
    if label:
        topics = topics + [label.lower()]
    if host in MATH_INSTITUTE_HOSTS:
        topics = topics + ["mathematics"]
    prefix = "gitlab" if host == "gitlab.com" else host
    return make_record(
        rec_id=f"{prefix}:{path.lower()}",
        full_name=f"{prefix}:{path}",
        platform="gitlab",
        source="gitlab",
        url=web,
        github_url=extract_github_url(p.get("description") or ""),
        description=desc,
        stars=int(p.get("star_count") or 0),
        forks=int(p.get("forks_count") or 0),
        topics=topics,
        created_at=str(p.get("created_at") or ""),
        pushed_at=str(p.get("last_activity_at") or ""),
        install_cmd=sanitize_install_cmd(f"git clone {p.get('http_url_to_repo') or web + '.git'}"),
    )


def crawl_gitlab_com(mode: str) -> list[dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    for host, max_pages in GITLAB_TOPIC_HOSTS.items():
        _crawl_gitlab_topics(host, 1 if mode == "weekly" else max_pages, out)
    return list(out.values())


def _crawl_gitlab_topics(host: str, pages: int, out: dict[str, dict[str, Any]]) -> None:
    for topic in GITLAB_COM_TOPICS:
        for page in range(1, pages + 1):
            url = (
                f"https://{host}/api/v4/projects?topic=" + urllib.parse.quote(topic)
                + f"&order_by=star_count&sort=desc&per_page=100&page={page}&simple=false"
            )
            try:
                items = http_get_json(url, min_interval=0.6)
            except Exception:
                break
            if not isinstance(items, list) or not items:
                break
            for p in items:
                if int(p.get("star_count") or 0) < 1 and int(p.get("forks_count") or 0) < 1:
                    continue
                rec = _gitlab_record(p, host)
                if rec and not GENERIC_TRAP_RE.search(rec["full_name"] + " " + rec["description"]):
                    out[rec["id"]] = rec
            if len(items) < 100:
                break


def _crawl_one_institutional_gitlab(
    host: str,
    label: str,
    max_pages: int,
    mode: str,
) -> list[dict[str, Any]]:
    pages = max(1, max_pages // 4) if mode == "weekly" else max_pages
    host_recs: list[dict[str, Any]] = []
    for page in range(1, pages + 1):
        url = (
            f"https://{host}/api/v4/projects?visibility=public&order_by=star_count&sort=desc"
            f"&per_page=100&page={page}"
        )
        try:
            items = http_get_json(url, min_interval=0.5, timeout=60)
        except Exception as e:
            print(f"  [gitlab-inst] {host} page {page} failed: {e}", flush=True)
            break
        if not isinstance(items, list) or not items:
            break
        for p in items:
            stars = int(p.get("star_count") or 0)
            forks = int(p.get("forks_count") or 0)
            desc = str(p.get("description") or "").strip()
            # Institutional instances host lots of personal scratch space: require community signal + a description
            if (stars < 1 and forks < 2) or len(desc) < 15:
                continue
            rec = _gitlab_record(p, host, label)
            if rec and not GENERIC_TRAP_RE.search(rec["full_name"] + " " + rec["description"]):
                host_recs.append(rec)
        # Star-ranked: once a whole page has no starred project, the tail is scratch space
        if all(int(p.get("star_count") or 0) == 0 for p in items) or len(items) < 100:
            break
    print(f"  [gitlab-inst] {host}: {len(host_recs)} projects", flush=True)
    return host_recs


def crawl_institutional_gitlabs(mode: str) -> list[dict[str, Any]]:
    if not INSTITUTIONAL_GITLABS:
        return []
    hosts = list(INSTITUTIONAL_GITLABS.items())
    out: dict[str, dict[str, Any]] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=min(6, len(hosts))) as pool:
        for host_recs in pool.map(
            lambda item: _crawl_one_institutional_gitlab(item[0], item[1][0], item[1][1], mode),
            hosts,
        ):
            for rec in host_recs:
                out[rec["id"]] = rec
    return list(out.values())


# ---------------------------------------------------------------------------
# SourceForge
# ---------------------------------------------------------------------------

SOURCEFORGE_DIRS = {"mathematics": 40, "statistics": 20}
_SF_ITEM_RE = re.compile(r'<li itemprop="itemListElement"[^>]*class="project-oss[^"]*"[^>]*>(.*?)</li>', re.S)
_SF_SLUG_RE = re.compile(r'href="/projects/([a-z0-9][a-z0-9._-]*)/"\s+class="result-heading-title"')
_SF_NAME_RE = re.compile(r"<h3>(.*?)</h3>", re.S)
_SF_SUB_RE = re.compile(r'<p class="subtitle">(.*?)</p>', re.S)
_SF_DESC_RE = re.compile(r'<div class="description">(.*?)</div>', re.S)
_SF_DL_RE = re.compile(r"(\d[\d,]*)\s+(?:weekly\s+)?downloads?", re.I)


def crawl_sourceforge(mode: str) -> list[dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    for cat, max_pages in SOURCEFORGE_DIRS.items():
        pages = 2 if mode == "weekly" else max_pages
        for page in range(1, pages + 1):
            url = f"https://sourceforge.net/directory/{cat}/" + (f"?page={page}" if page > 1 else "")
            try:
                html_text = http_get_text(url, accept="text/html", min_interval=1.5)
            except Exception:
                break
            blocks = _SF_ITEM_RE.findall(html_text)
            if not blocks:
                break
            for b in blocks:
                m = _SF_SLUG_RE.search(b)
                if not m:
                    continue
                slug = m.group(1)
                name = clean_html((_SF_NAME_RE.search(b) or [None, slug])[1], 80) or slug
                sub = clean_html((_SF_SUB_RE.search(b) or [None, ""])[1], 160)
                desc = clean_html((_SF_DESC_RE.search(b) or [None, ""])[1], 380)
                dl = _SF_DL_RE.search(clean_html(b, 4000))
                text = f"{sub}. {desc}".strip(". ") if sub and sub not in desc else (desc or sub)
                if GENERIC_TRAP_RE.search(name + " " + text):
                    continue
                out[slug] = make_record(
                    rec_id=f"sf:{slug}",
                    full_name=f"sf:{name}",
                    platform="sourceforge",
                    source="sourceforge",
                    url=f"https://sourceforge.net/projects/{slug}/",
                    description=text,
                    downloads=int(dl.group(1).replace(",", "")) if dl else 0,
                    topics=[cat] + (["mathematics"] if cat == "mathematics" else ["statistics", "probability"]),
                    install_cmd=f"Download from https://sourceforge.net/projects/{slug}/files/",
                )
    return list(out.values())


# ---------------------------------------------------------------------------
# Codeberg (Forgejo)
# ---------------------------------------------------------------------------

CODEBERG_TOPICS = [
    "mathematics", "math", "algebra", "geometry", "topology", "number-theory", "combinatorics", "graph-theory",
    "numerical-analysis", "optimization", "statistics", "probability", "theorem-proving", "proof-assistant",
    "coq", "lean", "agda", "isabelle", "computer-algebra", "finite-element", "differential-equations", "logic",
]


def crawl_codeberg(mode: str) -> list[dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    pages = 1 if mode == "weekly" else 3
    refused = 0
    for topic in CODEBERG_TOPICS:
        for page in range(1, pages + 1):
            url = (
                "https://codeberg.org/api/v1/repos/search?q=" + urllib.parse.quote(topic)
                + f"&topic=true&sort=stars&order=desc&limit=50&page={page}"
            )
            try:
                d = http_get_json(url, min_interval=2.5, retries=2)
                refused = 0
            except Exception as exc:
                refused += 1
                if refused >= 3 and not out:
                    # Codeberg is rate-limiting this client: respect it and keep the previous snapshot
                    raise RuntimeError(f"Codeberg API refused repeated requests ({exc})") from exc
                break
            items = d.get("data") or [] if isinstance(d, dict) else []
            for r in items:
                full = str(r.get("full_name") or "")
                if not full or r.get("fork") or r.get("mirror") or r.get("archived") and int(r.get("stars_count") or 0) < 2:
                    continue
                if int(r.get("stars_count") or 0) < 1 and int(r.get("forks_count") or 0) < 1:
                    continue
                desc = clean_html(r.get("description"), 400)
                if GENERIC_TRAP_RE.search(full + " " + desc):
                    continue
                out[full.lower()] = make_record(
                    rec_id=f"codeberg:{full.lower()}",
                    full_name=f"codeberg:{full}",
                    platform="gitlab",
                    source="gitlab",
                    url=str(r.get("html_url") or f"https://codeberg.org/{full}"),
                    github_url=extract_github_url(desc),
                    description=desc,
                    stars=int(r.get("stars_count") or 0),
                    forks=int(r.get("forks_count") or 0),
                    language=str(r.get("language") or ""),
                    topics=[topic] + list(r.get("topics") or []),
                    homepage=str(r.get("website") or ""),
                    created_at=str(r.get("created_at") or ""),
                    pushed_at=str(r.get("updated_at") or ""),
                    install_cmd=sanitize_install_cmd(f"git clone {r.get('clone_url') or 'https://codeberg.org/' + full + '.git'}"),
                )
            if len(items) < 50:
                break
    return list(out.values())


CONNECTORS = [
    ("gitlab", crawl_gitlab_com),
    ("codeberg", crawl_codeberg),
    ("gitlab_inst", crawl_institutional_gitlabs),
    ("sourceforge", crawl_sourceforge),
]


def main() -> int:
    parser = argparse.ArgumentParser(description="Crawl non-GitHub code forges for OpenMathIndex.")
    parser.add_argument("--mode", choices=["full", "weekly"], default="full")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--sources", type=str, default="", help="Optional comma-separated subset of sources.")
    args = parser.parse_args()
    selected = {s.strip().lower() for s in args.sources.split(",") if s.strip()} or None
    return run_connectors("crawl_forges_pkgs.py", CONNECTORS, args.mode, args.out, selected)


if __name__ == "__main__":
    sys.exit(main())
