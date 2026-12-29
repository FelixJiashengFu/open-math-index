"""
OpenMathIndex — Mathematics Registries, Formal-Proof Archives, AI Hub & Journals Crawler.

Writes normalized records to `.cache/ext_science_ai.json` (Python 3.12 stdlib only).

Sources (10):
  1. swMATH / zbMATH Open software (every mathematics MSC class)     platform=swmath        source=swmath
  2. Isabelle Archive of Formal Proofs (Mathematics & Logic entries)  platform=formal-libs   source=afp
  3. Lean Reservoir package index                                    platform=formal-libs   source=lean
  4. Rocq (Coq) opam repository — released packages                  platform=formal-libs   source=rocq
  5. GAP package distribution (PackageDistro meta.json)              platform=cas-packages  source=cas
  6. Macaulay2 packages shipped with M2                              platform=cas-packages  source=cas
  7. ACM Collected Algorithms (CALGO / TOMS) on Netlib               platform=netlib        source=netlib
  8. Zenodo software records (mathematics queries)                   platform=zenodo        source=zenodo
  9. Hugging Face Hub (math models & datasets)                       platform=huggingface   source=huggingface
 10. OpenAlex — mathematical software journals (TOMS, MPC, JSS, ...) platform=journals      source=openalex
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import time
import tomllib
import urllib.parse
from datetime import date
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
from http_utils import validate_url  # noqa: E402
from taxonomy import MSC_NAMES, MSC_SUBCATEGORY, msc_topic  # noqa: E402

DEFAULT_OUT = CACHE_DIR / "ext_science_ai.json"

MATH_TERMS_RE = re.compile(
    r"\b(?:math\w*|algebra\w*|arithmetic|number theory|primes?|polynomial\w*|matri(?:x|ces)|linear algebra|"
    r"geometr\w*|topolog\w*|manifold\w*|homolog\w*|homotop\w*|knot\w*|graph theory|graphs?|combinator\w*|"
    r"permutation\w*|calculus|integral\w*|differential equation\w*|odes?|pdes?|finite element\w*|"
    r"numerical|interpolation|quadrature|approximation|optimi[sz]\w*|linear programming|integer programming|"
    r"convex|solver\w*|statistic\w*|probabilit\w*|stochastic|bayesian|monte carlo|markov|regression|"
    r"time series|theorem\w*|proofs?|lemma\w*|formali[sz]\w*|lean|coq|rocq|isabelle|agda|logic\w*|"
    r"set theory|category theory|lambda calculus|type theory|group theory|groups?|rings?|lattice\w*|"
    r"fourier|wavelet\w*|special functions?|dynamical system\w*|chaos|fractal\w*|game theory|"
    r"coding theory|cryptograph\w*|elliptic curve\w*|symbolic|computer algebra|eigen\w*|tensor\w*)\b",
    re.I,
)


_PROVER_NAMES_RE = re.compile(r"\b(?:lean ?4?|coq|rocq|isabelle|agda)\b", re.I)


def is_mathy(*texts: Any) -> bool:
    blob = " ".join(str(t or "") for t in texts)
    return bool(MATH_TERMS_RE.search(blob)) and not GENERIC_TRAP_RE.search(blob)


def is_mathy_beyond_prover(*texts: Any) -> bool:
    """Math evidence other than the bare name of a proof assistant (Lean 4 is also a programming language)."""
    return is_mathy(_PROVER_NAMES_RE.sub(" ", " ".join(str(t or "") for t in texts)))


def _github_token() -> str:
    for k in ("CRAWLER_TOKEN", "GH_PAT", "GITHUB_TOKEN"):
        if os.environ.get(k, "").strip():
            return os.environ[k].strip()
    try:
        return subprocess.check_output(["gh", "auth", "token"], text=True, stderr=subprocess.DEVNULL).strip()
    except Exception:
        return ""


def _gh_headers() -> dict[str, str] | None:
    tok = _github_token()
    return {"Authorization": f"Bearer {tok}", "X-GitHub-Api-Version": "2022-11-28"} if tok else None


def gh_tree(repo: str, ref: str, recursive: bool = False) -> list[dict[str, Any]]:
    url = f"https://api.github.com/repos/{repo}/git/trees/{urllib.parse.quote(ref, safe='')}" + ("?recursive=1" if recursive else "")
    d = http_get_json(url, headers=_gh_headers(), min_interval=0.2)
    return list(d.get("tree") or [])


def gh_subtree(repo: str, ref: str, path: str) -> list[dict[str, Any]]:
    """Walk a path one directory at a time (avoids truncated recursive trees of huge repos)."""
    entries = gh_tree(repo, ref)
    for part in [p for p in path.split("/") if p]:
        node = next((e for e in entries if e.get("path") == part and e.get("type") == "tree"), None)
        if not node:
            return []
        tree_url = str(node.get("url") or "")
        validate_url(tree_url, allow_http=False, allowed_hosts={"api.github.com"})
        entries = list(
            http_get_json(
                tree_url,
                headers=_gh_headers(),
                min_interval=0.2,
                allowed_hosts={"api.github.com"},
            ).get("tree")
            or []
        )
    return entries


def gh_raw(repo: str, ref: str, path: str) -> str:
    return http_get_text(
        f"https://raw.githubusercontent.com/{repo}/{ref}/{urllib.parse.quote(path)}", accept="text/plain", min_interval=0.03
    )


def gh_pushed_at(repo: str) -> str:
    try:
        return str(http_get_json(f"https://api.github.com/repos/{repo}", headers=_gh_headers()).get("pushed_at") or "")
    except Exception:
        return ""


# ---------------------------------------------------------------------------
# 1. swMATH / zbMATH Open
# ---------------------------------------------------------------------------

# Mathematics MSC classes (68 computer science and 70-86 physics are other indexes' territory)
MSC_MATH = {c: n for c, n in MSC_NAMES.items() if c != "68"}
SWMATH_MIN_ARTICLES = 3
# A healthy weekly pass takes about half an hour. On 2026-12-21 zbMATH answered so slowly that it took 2 h 22 min
# and the whole job ran into GitHub's 6-hour limit, so a weekly pass stops here and the merge carries the rest over.
SWMATH_WEEKLY_BUDGET_S = 40 * 60


def crawl_swmath(mode: str) -> list[dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    # zbMATH refuses result windows beyond 10,000 hits, i.e. 100 pages of 100
    weekly = mode == "weekly"
    max_pages = 6 if weekly else 100
    deadline = time.monotonic() + SWMATH_WEEKLY_BUDGET_S if weekly else float("inf")
    classes_todo = sorted(MSC_MATH)
    if weekly:  # start at a different class each week, so a pass that is cut short does not always miss the same ones
        start = (date.today().toordinal() // 7 * 11) % len(classes_todo)
        classes_todo = classes_todo[start:] + classes_todo[:start]
    for i, cls in enumerate(classes_todo):
        if time.monotonic() >= deadline:
            print(f"  [swmath] time budget spent, {len(classes_todo) - i} MSC classes left for the carry-over", flush=True)
            break
        for page in range(max_pages):
            if time.monotonic() >= deadline:
                break
            url = (
                "https://api.zbmath.org/v1/software/_search?search_string="
                + urllib.parse.quote(f"cc:{cls}") + f"&results_per_page=100&page={page}"
            )
            try:
                d = http_get_json(url, min_interval=0.4, **({"timeout": 25, "retries": 1} if weekly else {}))
            except Exception:
                break
            res = d.get("result") or []
            if not res:
                break
            for r in res:
                sid = str(r.get("id"))
                if sid in out:
                    continue
                classes = [str(c) for c in (r.get("classification") or [])]
                maths = [c for c in classes if c in MSC_MATH]
                # Mathematics must be a substantial share of the classification, not one of 20 incidental codes
                if not maths or len(classes) > 12 or len(maths) / max(1, len(classes)) < 0.34:
                    continue
                name = str(r.get("name") or "").strip()
                articles = int(r.get("articles_count") or 0)
                src_code = str(r.get("source_code") or "")
                homepage = str(r.get("homepage") or "")
                gh = extract_github_url(src_code, homepage)
                if not name or (articles < SWMATH_MIN_ARTICLES and not gh and not src_code):
                    continue
                desc = str(r.get("description") or "")
                if "contents unavailable" in desc.lower():
                    desc = ""
                kws = [k for k in (r.get("keywords") or []) if isinstance(k, str)]
                if not desc:
                    areas = ", ".join(f"{MSC_MATH[c]} (MSC {c})" for c in sorted(set(maths))[:4])
                    desc = f"{name}: mathematical software indexed by zbMATH Open in {areas}; cited by {articles} articles."
                    if kws:
                        desc += " Keywords: " + ", ".join(kws[:6]) + "."
                langs = r.get("programming_languages") or []
                out[sid] = make_record(
                    rec_id=f"swmath:{sid}",
                    full_name=f"swmath:{name}",
                    platform="swmath",
                    source="swmath",
                    url=str(r.get("zbmath_url") or f"https://zbmath.org/software/{sid}"),
                    github_url=gh,
                    description=desc,
                    downloads=articles,
                    language=(langs[0] if isinstance(langs, list) and langs else str(r.get("dependencies") or "")),
                    license_str=str(r.get("license_terms") or ""),
                    topics=[msc_topic(c) for c in sorted(set(maths))][:4] + kws[:5],
                    homepage=homepage if "arxiv.org" not in homepage and "doi.org" not in homepage else "",
                    is_peer_reviewed=articles >= 3,
                )
            if len(res) < 100:
                break
    return list(out.values())


# ---------------------------------------------------------------------------
# 2. Isabelle Archive of Formal Proofs (refereed)
# ---------------------------------------------------------------------------

AFP_REPO = "isabelle-prover/mirror-afp-devel"


def _afp_topic_tags(topics: list[str]) -> list[str]:
    tags: list[str] = []
    for t in topics:
        for part in t.split("/")[1:]:
            slug = re.sub(r"[^a-z0-9]+", "-", part.lower()).strip("-")
            if slug and slug not in tags:
                tags.append(slug)
    return tags


def crawl_afp(mode: str) -> list[dict[str, Any]]:
    entries = [e for e in gh_subtree(AFP_REPO, "master", "metadata/entries") if str(e.get("path", "")).endswith(".toml")]
    maintained = gh_pushed_at(AFP_REPO)
    out = []
    for e in entries:
        name = e["path"][:-5]
        try:
            meta = tomllib.loads(gh_raw(AFP_REPO, "master", f"metadata/entries/{e['path']}"))
        except Exception:
            continue
        topics = [str(t) for t in (meta.get("topics") or [])]
        if not any(t.startswith(("Mathematics", "Logic")) for t in topics):
            continue
        title = str(meta.get("title") or name)
        abstract = clean_html(str(meta.get("abstract") or "").replace("$", ""), 420)
        lic = str(meta.get("license") or "bsd")
        out.append(make_record(
            rec_id=f"afp:{name.lower()}",
            full_name=f"afp:{title}",
            platform="formal-libs",
            source="afp",
            url=f"https://www.isa-afp.org/entries/{name}.html",
            description=f"Isabelle/HOL formalization: {abstract}" if abstract else f"Isabelle/HOL formalization of {title}.",
            language="Isabelle",
            license_str={"bsd": "BSD-3-Clause", "lgpl": "LGPL-2.1"}.get(lic.lower(), lic),
            topics=["isabelle", "formal-mathematics", "afp"] + _afp_topic_tags(topics),
            created_at=str(meta.get("date") or ""),
            pushed_at=maintained or str(meta.get("date") or ""),
            install_cmd=f"isabelle build -d '$AFP' {name}",
            is_peer_reviewed=True,
        ))
    return out


# ---------------------------------------------------------------------------
# 3. Lean Reservoir
# ---------------------------------------------------------------------------

def crawl_lean_reservoir(mode: str) -> list[dict[str, Any]]:
    tree = gh_tree("leanprover/reservoir-index", "master", recursive=True)
    metas = [t["path"] for t in tree if str(t.get("path", "")).endswith("/metadata.json")]
    out = []
    for path in metas:
        try:
            m = json.loads(gh_raw("leanprover/reservoir-index", "master", path))
        except Exception:
            continue
        full = str(m.get("fullName") or "")
        srcs = m.get("sources") or []
        repo_url = next((str(s.get("repoUrl") or "") for s in srcs if isinstance(s, dict) and s.get("repoUrl")), "")
        if not full:
            continue
        desc = str(m.get("description") or "") or f"Lean 4 package {full} indexed by Lean Reservoir."
        kws = [str(k) for k in (m.get("keywords") or [])]
        # Reservoir also lists general-purpose Lean programs (web servers, FFI bindings, CLIs)
        if not is_mathy_beyond_prover(full.replace("-", " "), desc, " ".join(kws)) and int(m.get("stars") or 0) < 25:
            continue
        out.append(make_record(
            rec_id=f"lean:{full.lower()}",
            full_name=f"lean:{full}",
            platform="formal-libs",
            source="lean",
            url=f"https://reservoir.lean-lang.org/@{full}",
            github_url=extract_github_url(repo_url),
            description=desc,
            stars=int(m.get("stars") or 0),
            language="Lean",
            license_str=str(m.get("license") or ""),
            topics=["lean4", "lean"] + kws[:8],
            homepage=str(m.get("homepage") or ""),
            created_at=str(m.get("createdAt") or ""),
            pushed_at=str(m.get("updatedAt") or ""),
            install_cmd=f'require "{full.split("/")[0]}" / "{full.split("/")[-1]}"',
        ))
    return out


# ---------------------------------------------------------------------------
# 4. Rocq (Coq) opam repository
# ---------------------------------------------------------------------------

_OPAM_FIELD_RE = re.compile(r'^(synopsis|homepage|dev-repo|license|bug-reports):\s*"([^"]*)"', re.M)
_OPAM_DESC_RE = re.compile(r'^description:\s*"""(.*?)"""', re.M | re.S)
_OPAM_TAGS_RE = re.compile(r"^tags:\s*\[(.*?)\]", re.M | re.S)
_OPAM_CORE = {"coq", "coq-core", "coq-stdlib", "coqide", "coqide-server", "rocq-core", "rocq-runtime", "rocq-stdlib", "rocq-prover", "rocqide"}


def _version_key(v: str) -> list[Any]:
    return [int(p) if p.isdigit() else p for p in re.split(r"[.+~-]", v)]


def crawl_rocq_opam(mode: str) -> list[dict[str, Any]]:
    tree = gh_tree("rocq-prover/opam", "master", recursive=True)
    latest: dict[str, tuple[list[Any], str]] = {}
    for t in tree:
        p = str(t.get("path", ""))
        m = re.match(r"released/packages/([^/]+)/\1\.([^/]+)/opam$", p)
        if not m:
            continue
        pkg, ver = m.group(1), m.group(2)
        key = _version_key(ver)
        try:
            if pkg not in latest or key > latest[pkg][0]:
                latest[pkg] = (key, p)
        except TypeError:
            latest[pkg] = (key, p)
    # Prefer rocq-* over its coq-* compatibility twin
    bases: dict[str, str] = {}
    for pkg in sorted(latest):
        base = re.sub(r"^(?:coq|rocq)-", "", pkg)
        if base not in bases or pkg.startswith("rocq-"):
            bases[base] = pkg
    out = []
    for base, pkg in sorted(bases.items()):
        if pkg in _OPAM_CORE:
            continue
        try:
            txt = gh_raw("rocq-prover/opam", "master", latest[pkg][1])
        except Exception:
            continue
        fields = dict(_OPAM_FIELD_RE.findall(txt))
        dm = _OPAM_DESC_RE.search(txt)
        tm = _OPAM_TAGS_RE.search(txt)
        tags = re.findall(r'"([^"]+)"', tm.group(1)) if tm else []
        cats = [t.split(":", 1)[1] for t in tags if t.startswith("category:")]
        kws = [t.split(":", 1)[1] for t in tags if t.startswith("keyword:")]
        synopsis = fields.get("synopsis", "")
        desc = (synopsis + ". " if synopsis else "") + clean_html((dm.group(1) if dm else ""), 360)
        if "compatibility package" in synopsis.lower():
            continue
        math_cat = any(c.lower().startswith(("mathematics", "math")) for c in cats)
        if not math_cat and (any(c.lower().startswith("computer science") for c in cats) or not is_mathy(desc, " ".join(kws))):
            continue
        dev = fields.get("dev-repo", "")
        out.append(make_record(
            rec_id=f"rocq:{pkg}",
            full_name=f"rocq:{pkg}",
            platform="formal-libs",
            source="rocq",
            url=f"https://rocq-prover.org/packages/{pkg}" if pkg.startswith("rocq-") else f"https://coq.inria.fr/opam/www/{pkg}/",
            github_url=extract_github_url(dev, fields.get("homepage", ""), fields.get("bug-reports", "")),
            description=desc.strip() or f"Rocq/Coq library {pkg}.",
            language="Coq",
            license_str=fields.get("license", ""),
            topics=["coq", "rocq", "formal-mathematics"] + [re.sub(r"[^a-z0-9]+", "-", k.lower()).strip("-") for k in kws][:7],
            homepage=fields.get("homepage", ""),
            release_tag=".".join(str(x) for x in latest[pkg][0])[:32],
            install_cmd=f"opam install {pkg}",
        ))
    return out


# ---------------------------------------------------------------------------
# 5. GAP packages
# ---------------------------------------------------------------------------

def crawl_gap(mode: str) -> list[dict[str, Any]]:
    dirs = [e["path"] for e in gh_subtree("gap-system/PackageDistro", "main", "packages") if e.get("type") == "tree"]
    out = []
    for d in dirs:
        try:
            m = json.loads(gh_raw("gap-system/PackageDistro", "main", f"packages/{d}/meta.json"))
        except Exception:
            continue
        name = str(m.get("PackageName") or d)
        repo = (m.get("SourceRepository") or {}).get("URL") if isinstance(m.get("SourceRepository"), dict) else ""
        subtitle = str(m.get("Subtitle") or "")
        abstract = clean_html(str(m.get("AbstractHTML") or ""), 360)
        desc = f"GAP package — {subtitle}" + (f". {abstract}" if abstract and abstract.lower() not in subtitle.lower() else "")
        out.append(make_record(
            rec_id=f"gap:{name.lower()}",
            full_name=f"gap:{name}",
            platform="cas-packages",
            source="cas",
            url=str(m.get("PackageWWWHome") or f"https://www.gap-system.org/Packages/{name.lower()}.html"),
            github_url=extract_github_url(str(repo or ""), str(m.get("PackageWWWHome") or "")),
            description=desc,
            language="GAP",
            license_str=str(m.get("License") or ""),
            topics=["gap-system", "computer-algebra", "group-theory"],
            homepage=str(m.get("PackageWWWHome") or ""),
            release_tag=str(m.get("Version") or ""),
            pushed_at=str(m.get("Date") or ""),
            install_cmd=f'PackageManager: InstallPackage("{name.lower()}");',
            is_peer_reviewed=str(m.get("Status") or "").lower() == "accepted",
        ))
    return out


# ---------------------------------------------------------------------------
# 6. Macaulay2 packages
# ---------------------------------------------------------------------------

_M2_STR = lambda key: re.compile(key + r'\s*=>\s*"((?:[^"\\]|\\.)*)"')  # noqa: E731
_M2_HEADLINE, _M2_VERSION, _M2_DATE = _M2_STR("Headline"), _M2_STR("Version"), _M2_STR("Date")
_M2_KEYWORDS = re.compile(r"Keywords\s*=>\s*\{([^}]*)\}")
_M2_AUTHORS = re.compile(r'Name\s*=>\s*"([^"]+)"')


def crawl_macaulay2(mode: str) -> list[dict[str, Any]]:
    files = [e["path"] for e in gh_subtree("Macaulay2/M2", "stable", "M2/Macaulay2/packages") if str(e.get("path", "")).endswith(".m2")]
    out = []
    for f in files:
        name = f[:-3]
        try:
            txt = gh_raw("Macaulay2/M2", "stable", f"M2/Macaulay2/packages/{f}")
        except Exception:
            continue
        i = txt.find("newPackage")
        if i < 0:
            continue
        head = txt[i:i + 6000]
        hm = _M2_HEADLINE.search(head)
        if not hm:
            continue
        kws = re.findall(r'"([^"]+)"', (_M2_KEYWORDS.search(head) or [None, ""])[1] if _M2_KEYWORDS.search(head) else "")
        authors = _M2_AUTHORS.findall(head)[:4]
        certified = "Certification" in head
        headline = hm.group(1)
        desc = f"Macaulay2 package — {headline}" + (f" (by {', '.join(authors)})" if authors else "") + "."
        if certified:
            desc += " Refereed and certified by the Journal of Software for Algebra and Geometry."
        dm = _M2_DATE.search(head)
        vm = _M2_VERSION.search(head)
        out.append(make_record(
            rec_id=f"m2:{name.lower()}",
            full_name=f"macaulay2:{name}",
            platform="cas-packages",
            source="cas",
            url=f"https://macaulay2.com/doc/Macaulay2/share/doc/Macaulay2/{name}/html/index.html",
            description=desc,
            language="Macaulay2",
            license_str="GPL-2.0-or-later",
            topics=["macaulay2", "computer-algebra"] + [re.sub(r"[^a-z0-9]+", "-", k.lower()).strip("-") for k in kws][:6],
            homepage="https://macaulay2.com/",
            release_tag=vm.group(1) if vm else "",
            pushed_at=dm.group(1) if dm else "",
            install_cmd=f'needsPackage "{name}"',
            is_peer_reviewed=certified,
        ))
    return out


# ---------------------------------------------------------------------------
# 7. ACM Collected Algorithms (CALGO / TOMS)
# ---------------------------------------------------------------------------

_MONTHS = {m: i for i, m in enumerate(["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], 1)}


_TEX_ACCENT_RE = re.compile(r"\\[`'^\"~=.uvHtcdbk]\s*")


def _detex(s: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[{}$\\]", "", _TEX_ACCENT_RE.sub("", s))).strip()


def _toms_date(ref: str) -> str:
    m = re.search(r"\((?:([A-Za-z]{3})\w*\s+)?(\d{4})\)", ref)
    if not m:
        return ""
    mon = _MONTHS.get((m.group(1) or "jan").lower()[:3], 1)
    return f"{m.group(2)}-{mon:02d}-01"


def crawl_toms(mode: str) -> list[dict[str, Any]]:
    txt = http_get_text("https://www.netlib.org/toms/index", accept="text/plain", timeout=90)
    out = []
    for block in re.split(r"\n\s*\n", txt):
        rec: dict[str, str] = {}
        for line in block.splitlines():
            if "\t" in line:
                k, v = line.split("\t", 1)
                rec[k.strip()] = (rec.get(k.strip(), "") + " " + v.strip()).strip()
        file_ = rec.get("file", "")
        m = re.match(r"toms/(\d+)", file_)
        if not m:
            continue
        num = m.group(1)
        purpose = rec.get("for", "")
        if "obsolete" in purpose.lower():
            continue
        title = _detex(rec.get("title", "")) or purpose.split(",")[0].strip().capitalize()
        purpose = _detex(purpose)
        by = _detex(rec.get("by", ""))
        if len(by) > 90:
            by = by[:90].rsplit(",", 1)[0] + " et al"
        ref = rec.get("ref", "")
        desc = f"ACM TOMS Algorithm {num}: {title}." + (f" Purpose: {purpose}." if purpose else "") + (f" By {by}." if by else "") + (f" {ref}." if ref else "")
        out.append(make_record(
            rec_id=f"toms:{num}",
            full_name=f"toms:Algorithm {num} — {title}"[:120],
            platform="netlib",
            source="netlib",
            url=f"https://www.netlib.org/toms/{num}",
            description=desc,
            language="Fortran",
            license_str="ACM-Software-License",
            topics=["acm-toms", "calgo", "numerical-methods"] + [re.sub(r"[^a-z0-9]+", "-", p.lower()).strip("-") for p in purpose.split(",")][:6],
            homepage="https://calgo.acm.org/",
            created_at=_toms_date(ref),
            install_cmd=f"curl -O https://www.netlib.org/toms/{num}",
            is_peer_reviewed=True,
        ))
    return out


# ---------------------------------------------------------------------------
# 8. Zenodo
# ---------------------------------------------------------------------------

ZENODO_QUERIES = [
    "mathematics", "numerical analysis", "computer algebra", "number theory", "graph theory", "combinatorics",
    "optimization solver", "linear algebra", "differential equations", "finite element method", "statistical software",
    "Bayesian inference", "theorem proving", "Lean formalization", "Coq proof", "Isabelle", "algebraic topology",
    "algebraic geometry", "computational geometry", "probability", "stochastic processes", "integer sequences",
    "mathematical model", "operations research", "symbolic computation", "interval arithmetic", "dynamical systems",
    "topological data analysis", "special functions", "mixed integer programming",
]


def crawl_zenodo(mode: str) -> list[dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    # Anonymous Zenodo requests are capped at 25 records/page (100 with ZENODO_TOKEN)
    token = os.environ.get("ZENODO_TOKEN", "").strip()
    size = 100 if token else 25
    pages = 1 if mode == "weekly" else (4 if token else 12)
    auth = {"Authorization": f"Bearer {token}"} if token else None
    for q in ZENODO_QUERIES:
        for page in range(1, pages + 1):
            url = (
                "https://zenodo.org/api/records?q=" + urllib.parse.quote(q)
                + f"&type=software&size={size}&page={page}&sort=mostviewed"
            )
            try:
                d = http_get_json(url, min_interval=1.1, headers=auth)
            except Exception:
                break
            hits = (d.get("hits") or {}).get("hits") or []
            for h in hits:
                md = h.get("metadata") or {}
                concept = str(h.get("conceptrecid") or h.get("id"))
                if concept in out:
                    continue
                title = clean_html(md.get("title"), 120)
                desc = clean_html(md.get("description"), 420)
                if not title or not is_mathy(title, desc, " ".join(md.get("keywords") or [])):
                    continue
                related = [ri.get("identifier") for ri in (md.get("related_identifiers") or []) if isinstance(ri, dict)]
                gh = extract_github_url(related, md.get("description") or "")
                stats = h.get("stats") or {}
                lic = md.get("license")
                concept_doi = h.get("conceptdoi") or ""
                out[concept] = make_record(
                    rec_id=f"zenodo:{concept}",
                    full_name=f"zenodo:{title}",
                    platform="zenodo",
                    source="zenodo",
                    url=f"https://doi.org/{concept_doi}" if concept_doi else str((h.get("links") or {}).get("self_html") or ""),
                    github_url=gh,
                    description=desc,
                    downloads=int(stats.get("unique_downloads") or stats.get("downloads") or 0),
                    license_str=(lic.get("id") if isinstance(lic, dict) else str(lic or "")),
                    topics=list(md.get("keywords") or [])[:10],
                    release_tag=str(md.get("version") or ""),
                    created_at=str(md.get("publication_date") or h.get("created") or ""),
                    pushed_at=str(h.get("modified") or ""),
                )
            if len(hits) < size:
                break
    return list(out.values())


# ---------------------------------------------------------------------------
# 9. Hugging Face Hub
# ---------------------------------------------------------------------------

HF_QUERIES = [
    "math", "mathematics", "theorem", "lean4", "lean", "prover", "proof", "gsm8k", "olympiad", "minif2f", "numina",
    "mathematical reasoning", "math word", "symbolic regression", "geometry", "formal", "algebra", "calculus",
    "aime", "putnam", "isabelle", "coq", "latex ocr", "math ocr",
]
HF_TAG_HINTS = re.compile(
    r"math|theorem|prover|\bproof|lean|gsm8k|olympiad|minif2f|numina|aime|putnam|isabelle|\bcoq|formal|geometry|"
    r"algebra|calculus|symbolic|latex|formula|equation|arithmetic",
    re.I,
)
HF_NOISE_RE = re.compile(
    r"(?:^|/)(?:mradermacher|bartowski|thebloke|quantfactory|lmstudio-community|unsloth|"
    r"open-llm-leaderboard|tensorblock|featherless-ai-quants|rich-?ai)/|-gguf\b|-awq\b|-gptq\b|-exl2\b|-mlx\b|-[2-8]bit\b",
    re.I,
)


def crawl_huggingface(mode: str) -> list[dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    for kind, base in (("model", "https://huggingface.co/api/models"), ("dataset", "https://huggingface.co/api/datasets")):
        for q in HF_QUERIES:
            url = f"{base}?search={urllib.parse.quote(q)}&limit=100&sort=downloads&direction=-1&full=true"
            try:
                items = http_get_json(url, min_interval=0.5)
            except Exception:
                continue
            for it in items or []:
                rid = str(it.get("id") or it.get("modelId") or "")
                key = f"hf:{kind}:{rid.lower()}"
                if not rid or key in out:
                    continue
                downloads = int(it.get("downloads") or 0)
                likes = int(it.get("likes") or 0)
                if downloads < 100 and likes < 5:
                    continue  # drop personal scratch uploads
                tags = [t for t in (it.get("tags") or []) if isinstance(t, str) and ":" not in t]
                card = it.get("cardData") or {}
                if not (HF_TAG_HINTS.search(rid) or HF_TAG_HINTS.search(" ".join(tags))):
                    continue
                if GENERIC_TRAP_RE.search(rid + " " + " ".join(tags)):
                    continue
                # Quantized re-uploads and leaderboard eval dumps are not distinct math tools
                if HF_NOISE_RE.search(rid) or {"gguf", "text-generation-inference"} & set(tags):
                    continue
                pipeline = it.get("pipeline_tag") or ""
                desc = str(card.get("pretty_name") or "")
                desc = (desc + " — " if desc else "") + f"Hugging Face {kind}" + (f" for {pipeline}" if pipeline else "") + (
                    " (tags: " + ", ".join(tags[:6]) + ")" if tags else ""
                )
                out[key] = make_record(
                    rec_id=key,
                    full_name=f"hf:{rid}",
                    platform="huggingface",
                    source="huggingface",
                    url=f"https://huggingface.co/{'datasets/' if kind == 'dataset' else ''}{rid}",
                    description=desc,
                    stars=likes,
                    downloads=downloads,
                    language="Python",
                    license_str=str(card.get("license") or "") if not isinstance(card.get("license"), list) else str(card["license"][0]),
                    topics=tags[:10],
                    created_at=str(it.get("createdAt") or ""),
                    pushed_at=str(it.get("lastModified") or ""),
                    install_cmd=f"hf download {rid}" + (" --repo-type dataset" if kind == "dataset" else ""),
                )
    return list(out.values())


# ---------------------------------------------------------------------------
# 10. OpenAlex — mathematical software journals
# ---------------------------------------------------------------------------

OPENALEX_SOURCES = [
    "ACM Transactions on Mathematical Software",
    "Mathematical Programming Computation",
    "Journal of Statistical Software",
    "Journal of Software for Algebra and Geometry",
    "Numerical Algorithms",
    "The R Journal",
]


def _reconstruct_abstract(inv: dict[str, list[int]] | None) -> str:
    if not inv:
        return ""
    pos: dict[int, str] = {}
    for word, idxs in inv.items():
        for i in idxs:
            pos[i] = word
    return " ".join(pos[i] for i in sorted(pos))


def crawl_openalex(mode: str) -> list[dict[str, Any]]:
    # OpenAlex requires a (free) API key for filtered /works queries. Without OPENALEX_API_KEY the
    # connector is skipped and the merge keeps the previous snapshot of journal records.
    key = os.environ.get("OPENALEX_API_KEY", "").strip()
    if not key:
        raise RuntimeError("OPENALEX_API_KEY not set; skipping OpenAlex journals connector")
    auth = {"Authorization": f"Bearer {key}"}
    out: dict[str, dict[str, Any]] = {}
    per_source_pages = 1 if mode == "weekly" else 4
    for sname in OPENALEX_SOURCES:
        srcs = http_get_json(
            "https://api.openalex.org/sources?search=" + urllib.parse.quote(sname) + "&select=id,display_name,works_count",
            headers=auth,
            min_interval=1.0,
        )
        cands = [s for s in (srcs.get("results") or []) if str(s.get("display_name", "")).lower() == sname.lower()]
        if not cands:
            continue
        sid = cands[0]["id"].rsplit("/", 1)[-1]
        cursor = "*"
        for _ in range(per_source_pages):
            url = (
                f"https://api.openalex.org/works?filter=primary_location.source.id:{sid},type:article"
                "&sort=cited_by_count:desc&per_page=200&cursor=" + urllib.parse.quote(cursor)
                + "&select=id,doi,title,publication_date,cited_by_count,abstract_inverted_index"
            )
            d = http_get_json(url, headers=auth, min_interval=1.0)
            for w in d.get("results") or []:
                title = clean_html(w.get("title"), 160)
                if not title:
                    continue
                abstract = _reconstruct_abstract(w.get("abstract_inverted_index"))
                gh = extract_github_url(abstract)
                if not gh and not re.search(
                    r"\b(code|program|package|library|software|toolbox|toolkit|solver|implementation|algorithm|routine\w*)\b",
                    title + " " + abstract[:600], re.I,
                ):
                    continue
                doi = str(w.get("doi") or "")
                key_ = doi or str(w.get("id"))
                out[key_] = make_record(
                    rec_id=f"openalex:{str(w.get('id')).rsplit('/', 1)[-1]}",
                    full_name=f"journal:{title}",
                    platform="journals",
                    source="openalex",
                    url=doi or str(w.get("id")),
                    github_url=gh,
                    description=(f"{sname}: {abstract}" if abstract else f"Software article in {sname}."),
                    stars=int(w.get("cited_by_count") or 0),
                    topics=["mathematical-software", "mathematics"],
                    created_at=str(w.get("publication_date") or ""),
                    is_peer_reviewed=True,
                )
            cursor = (d.get("meta") or {}).get("next_cursor")
            if not cursor:
                break
    return list(out.values())


CONNECTORS = [
    ("swmath", crawl_swmath),
    ("afp", crawl_afp),
    ("lean", crawl_lean_reservoir),
    ("rocq", crawl_rocq_opam),
    ("gap", crawl_gap),
    ("macaulay2", crawl_macaulay2),
    ("toms", crawl_toms),
    ("zenodo", crawl_zenodo),
    ("huggingface", crawl_huggingface),
    ("openalex", crawl_openalex),
]


def main() -> int:
    parser = argparse.ArgumentParser(description="Crawl mathematics registries, formal-proof archives, AI hubs and journals for OpenMathIndex.")
    parser.add_argument("--mode", choices=["full", "weekly"], default="full")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--sources", type=str, default="", help="Optional comma-separated subset of sources.")
    args = parser.parse_args()
    selected = {s.strip().lower() for s in args.sources.split(",") if s.strip()} or None
    return run_connectors("crawl_science_ai.py", CONNECTORS, args.mode, args.out, selected)


if __name__ == "__main__":
    sys.exit(main())
