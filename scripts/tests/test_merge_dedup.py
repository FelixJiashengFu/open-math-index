import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

SCRIPTS_DIR = Path(__file__).resolve().parents[1]
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import merge_all_platforms as map_mod  # noqa: E402
import taxonomy  # noqa: E402


class MergeDedupTests(unittest.TestCase):
    def test_reclassify_purges_leaks_and_deduplicates_across_doi_homepage_slug(self) -> None:
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            data_dir = root / "data"
            state_dir = data_dir / "state"
            public_dir = root / "public" / "data"
            cache_dir = root / ".cache"
            for d in (data_dir, state_dir, public_dir, cache_dir):
                d.mkdir(parents=True, exist_ok=True)

            # Minimal sources_config, seeds, non_github_seeds
            (data_dir / "sources_config.json").write_text(
                json.dumps({"math_orgs": ["sympy", "networkx"]}),
                encoding="utf-8",
            )
            (data_dir / "seeds.json").write_text(
                json.dumps([
                    {
                        "repo": "sympy/sympy",
                        "domains": ["computer-algebra"],
                        "subcategories": ["cas-systems"],
                        "note": "A computer algebra system written in pure Python",
                    }
                ]),
                encoding="utf-8",
            )
            (data_dir / "non_github_seeds.json").write_text(
                json.dumps([
                    {
                        "id": "academic:gmp",
                        "full_name": "academic:GMP",
                        "platform": "academic-web",
                        "source": "academic",
                        "url": "https://gmplib.org/",
                        "github_url": "",
                        "description": "GNU Multiple Precision Arithmetic Library for arbitrary-precision integers, rationals and floats.",
                        "language": "C",
                        "license": "",
                        "topics": ["arbitrary-precision", "bignum"],
                        "domains": ["computer-algebra"],
                        "subcategories": ["exact-arithmetic"],
                    }
                ]),
                encoding="utf-8",
            )

            # Seed an initial catalog containing 2 valid math repos + 4 injected non-math leaks
            langs = [{"name": "Python", "count": 4}, {"name": "Go", "count": 1}, {"name": "C++", "count": 1}]
            lics = [
                {"name": "Unspecified", "count": 1},
                {"name": "Apache-2.0", "count": 3},
                {"name": "MIT", "count": 1},
                {"name": "mit", "count": 1},
            ]
            qc_idx = taxonomy.DOMAIN_INDEX["computer-algebra"]
            sub_idx = taxonomy.SUBCATEGORY_INDEX["cas-systems"]
            topic_mask = taxonomy.SOURCE_BIT["topic"]
            awesome_mask = taxonomy.SOURCE_BIT["awesome"]

            def mk_row(slug: str, desc: str, stars: int, lang_idx: int, lic_idx: int, mask: int, topics: list[str], hp: str = ""):
                return [
                    slug, desc, stars, 10, lang_idx, lic_idx, 5, "2024-01-01", 0,
                    qc_idx, 1 << qc_idx, [sub_idx], mask, topics, hp, "v1.0", 0, 75.0, 0, "", "",
                ]

            rows = [
                mk_row("sympy/sympy", "A computer algebra system written in pure Python", 14000, 0, 1, topic_mask, ["computer-algebra", "math"]),
                mk_row("networkx/nx-guides", "Tutorials and guides for graph theory algorithms with NetworkX", 20, 0, 3, taxonomy.SOURCE_BIT["org"], []),
                mk_row("sindresorhus/awesome", "Awesome lists about all kinds of interesting topics", 350000, 0, 0, awesome_mask, ["lists"]),
                mk_row("ollama/ollama", "Get up and running with Llama, DeepSeek, Qwen", 180000, 1, 2, awesome_mask, ["llm"]),
                mk_row("electron/electron", "Build cross-platform desktop apps with JavaScript, HTML, and CSS", 115000, 2, 1, topic_mask, ["electron", "desktop"]),
                mk_row("mesonbuild/meson", "The Meson Build System", 5800, 0, 1, topic_mask, ["meson", "build-system"]),
            ]
            (public_dir / "meta.json").write_text(
                json.dumps(
                    {
                        "v": 2,
                        "platforms": taxonomy.PLATFORMS,
                        "domains": taxonomy.DOMAINS,
                        "languages": langs,
                        "licenses": lics,
                        "sources": taxonomy.SOURCES,
                    }
                ),
                encoding="utf-8",
            )
            (public_dir / "repos.json").write_text(json.dumps({"v": 2, "fields": map_mod.V2_FIELDS, "rows": rows}), encoding="utf-8")

            # Add external connectors + install_cmd enrichment + cross-platform DOI & homepage duplicates
            (cache_dir / "ext_pkg_installs.json").write_text(
                json.dumps({"sympy/sympy": "pip install sympy"}),
                encoding="utf-8",
            )
            (cache_dir / "ext_ecosystems.json").write_text(
                json.dumps([
                    {
                        "id": "pypi:mpmath",
                        "full_name": "PyPI:mpmath",
                        "platform": "conda-pypi",
                        "source": "pypi",
                        "url": "https://pypi.org/project/mpmath/",
                        "github_url": "",
                        "description": "Python library for arbitrary-precision floating-point arithmetic and special functions.",
                        "language": "python",
                        "license": "bsd",
                        "topics": ["arbitrary-precision", "special-functions"],
                        "homepage": "https://mpmath.org",
                        "install_cmd": "pip install mpmath",
                        "downloads": 9000000,
                        "is_peer_reviewed": True,
                    },
                    {
                        "id": "pypi:sympy",
                        "full_name": "PyPI:sympy",
                        "platform": "conda-pypi",
                        "source": "pypi",
                        "url": "https://pypi.org/project/sympy/",
                        "github_url": "https://github.com/sympy/sympy",
                        "description": "Computer algebra system written in pure Python",
                        "install_cmd": "pip install sympy",
                        "topics": ["computer-algebra"],
                    },
                ]),
                encoding="utf-8",
            )
            # Duplicate tool across Zenodo DOI + Academic Homepage
            (cache_dir / "ext_forges_pkgs.json").write_text(
                json.dumps([
                    {
                        "id": "gitlab:custom/polysolver",
                        "full_name": "gitlab:custom/polysolver",
                        "platform": "gitlab",
                        "source": "gitlab",
                        "url": "https://gitlab.com/custom/polysolver",
                        "description": "Homotopy continuation solver for polynomial systems with DOI 10.1145/3000000.0000001",
                        "language": "FORTRAN",
                        "license": "BSD-3-Clause",
                        "homepage": "https://polysolver-math.org/docs",
                        "topics": ["polynomial-systems", "algebraic-geometry"],
                    },
                    # One license in two spellings that no alias table covers
                    *(
                        {
                            "id": f"gitlab:custom/linsolver{i}",
                            "full_name": f"gitlab:custom/linsolver{i}",
                            "platform": "gitlab",
                            "source": "gitlab",
                            "url": f"https://gitlab.com/custom/linsolver{i}",
                            "description": "Sparse linear algebra solver for partial differential equations",
                            "language": "C++",
                            "license": lic,
                            "topics": ["linear-algebra"],
                        }
                        for i, lic in enumerate(("ecl-2.0", "ECL-2.0", "ECL-2.0"))
                    ),
                ]),
                encoding="utf-8",
            )
            (cache_dir / "ext_science_ai.json").write_text(
                json.dumps([
                    {
                        "id": "zenodo:999999",
                        "full_name": "zenodo:polysolver-archive",
                        "platform": "zenodo",
                        "source": "zenodo",
                        "url": "https://doi.org/10.1145/3000000.0000001",
                        "description": "Archived artifact for PolySolver homotopy continuation polynomial system solver",
                        "topics": ["polynomial-systems"],
                        "homepage": "http://invalid space url",
                        "license": "CC-BY",
                    }
                ]),
                encoding="utf-8",
            )

            with (
                mock.patch.object(map_mod, "DATA_DIR", data_dir),
                mock.patch.object(map_mod, "STATE_DIR", state_dir),
                mock.patch.object(map_mod, "PUBLIC_DATA_DIR", public_dir),
                mock.patch.object(map_mod, "CACHE_DIR", cache_dir),
            ):
                map_mod.merge_all_platforms(mode="weekly", reclassify=True)

            out_meta = json.loads((public_dir / "meta.json").read_text(encoding="utf-8"))
            out_repos = json.loads((public_dir / "repos.json").read_text(encoding="utf-8"))
            qreport = json.loads((state_dir / "quality_report.json").read_text(encoding="utf-8"))

            names = {r[0] for r in out_repos["rows"]}
            self.assertIn("sympy/sympy", names)
            self.assertIn("networkx/nx-guides", names)
            self.assertIn("academic:GMP", names)
            self.assertIn("PyPI:mpmath", names)

            # All 4 injected leaks purged!
            for leak in ("sindresorhus/awesome", "ollama/ollama", "electron/electron", "mesonbuild/meson"):
                self.assertNotIn(leak, names)

            # DOI dedup merged gitlab:custom/polysolver and zenodo:polysolver-archive into 1 row with both sources
            mole_rows = [r for r in out_repos["rows"] if "polysolver" in r[0].lower()]
            self.assertEqual(len(mole_rows), 1)
            src_mask = int(mole_rows[0][12])
            self.assertTrue(bool(src_mask & taxonomy.SOURCE_BIT["gitlab"]))
            self.assertTrue(bool(src_mask & taxonomy.SOURCE_BIT["zenodo"]))

            # Canonical license & language checks + sympy enriched with pypi install_cmd
            lic_names = [x["name"] for x in out_meta["licenses"]]
            self.assertEqual(len(lic_names), len({x.lower() for x in lic_names}), f"Duplicate license case: {lic_names}")
            self.assertEqual({x["name"]: x["count"] for x in out_meta["licenses"]}.get("ECL-2.0"), 3)
            lang_names = [x["name"] for x in out_meta["languages"]]
            self.assertNotIn("FORTRAN", lang_names)
            self.assertIn("Fortran", lang_names)

            sympy_row = next(r for r in out_repos["rows"] if r[0] == "sympy/sympy")
            self.assertEqual(sympy_row[20], "pip install sympy")

            self.assertEqual(qreport["github_purged_count"], 4)
            self.assertEqual(qreport["hygiene"]["malformed_homepage_count"], 0)




class OwnerFloodCapTests(unittest.TestCase):
    def test_caps_prolific_low_star_owner_but_spares_orgs_seeds_and_starred_repos(self) -> None:
        recs: dict = {}
        for i in range(40):
            recs[f"farm/repo{i:02d}"] = {"stars": 0, "pushed_days": i}
        recs["farm/popular"] = {"stars": 50, "pushed_days": 900}
        recs["farm/seeded"] = {"stars": 0, "pushed_days": 900}
        for i in range(40):
            recs[f"cern/pkg{i:02d}"] = {"stars": 0, "pushed_days": i}

        kept, dropped = map_mod.cap_owner_floods(recs, {"cern"}, {"farm/seeded"})

        farm_low = [k for k in kept if k.startswith("farm/repo")]
        self.assertEqual(len(farm_low), map_mod.OWNER_FLOOD_CAP)
        self.assertIn("farm/repo00", kept)  # most recently pushed survive
        self.assertNotIn("farm/repo39", kept)
        self.assertIn("farm/popular", kept)
        self.assertIn("farm/seeded", kept)
        self.assertEqual(sum(k.startswith("cern/") for k in kept), 40)
        self.assertEqual(len(dropped), 40 - map_mod.OWNER_FLOOD_CAP)


class SpuriousGoModuleTests(unittest.TestCase):
    def test_go_proxy_entries_kept_only_for_go_repos(self) -> None:
        from merge_all_platforms import is_spurious_go_module

        self.assertTrue(is_spurious_go_module({"id": "go:github.com/scikit-hep/uproot", "language": "Python"}))
        self.assertFalse(is_spurious_go_module({"id": "go:github.com/foo/bar", "language": "Go"}))
        self.assertFalse(is_spurious_go_module({"id": "go:github.com/foo/bar", "language": ""}))
        self.assertFalse(is_spurious_go_module({"id": "pypi:uproot", "language": "Python"}))


def _rec(full_name, platform_idx, desc, stars, src, url=""):
    return {"full_name": full_name, "platform_idx": platform_idx, "desc": desc, "stars": stars, "forks": 0,
            "src_mask": src, "flags": 0, "quality": 50.0, "install_cmd": "", "url": url}


class ForgeMirrorFoldTests(unittest.TestCase):
    def test_forge_mirror_slug(self) -> None:
        self.assertEqual(map_mod.forge_mirror_slug("https://gitlab.com/PETSc/petsc.git"), "petsc/petsc")
        self.assertEqual(map_mod.forge_mirror_slug("https://codeberg.org/a/b/"), "a/b")
        self.assertIsNone(map_mod.forge_mirror_slug("https://gitlab.com/group/sub/repo"))
        self.assertIsNone(map_mod.forge_mirror_slug("https://gitlab.inria.fr/why3/why3"))
        self.assertIsNone(map_mod.forge_mirror_slug(""))

    def test_github_mirror_folds_into_forge_card(self) -> None:
        gh = _rec("petsc/petsc", 0, "Mirror of https://gitlab.com/petsc/petsc", 557, taxonomy.SOURCE_BIT["topic"])
        gl = _rec("gitlab:petsc/petsc", 1, "PETSc", 190, taxonomy.SOURCE_BIT["gitlab"], "https://gitlab.com/petsc/petsc")
        out, n = map_mod.fold_forge_mirrors([gh, gl])
        self.assertEqual(n, 1)
        self.assertEqual([r["full_name"] for r in out], ["gitlab:petsc/petsc"])
        self.assertEqual(out[0]["stars"], 557)
        self.assertTrue(out[0]["src_mask"] & taxonomy.SOURCE_BIT["topic"])

    def test_forge_copy_folds_into_github_card(self) -> None:
        gh = _rec("chakravala/Grassmann.jl", 0, "Differential geometric algebra", 521, taxonomy.SOURCE_BIT["topic"])
        gl = _rec("gitlab:chakravala/Grassmann.jl", 1, "same", 2, taxonomy.SOURCE_BIT["gitlab"],
                  "https://gitlab.com/chakravala/Grassmann.jl")
        other = _rec("gitlab:acme/other", 1, "x", 1, taxonomy.SOURCE_BIT["gitlab"], "https://gitlab.com/acme/other")
        out, n = map_mod.fold_forge_mirrors([gh, gl, other])
        self.assertEqual(n, 1)
        self.assertEqual([r["full_name"] for r in out], ["chakravala/Grassmann.jl", "gitlab:acme/other"])
        self.assertEqual(out[0]["stars"], 521)
        self.assertTrue(out[0]["src_mask"] & taxonomy.SOURCE_BIT["gitlab"])


if __name__ == "__main__":
    unittest.main()
