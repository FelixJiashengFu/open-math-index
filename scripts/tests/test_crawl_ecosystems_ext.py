import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import crawl_ecosystems_ext as eco  # noqa: E402


def _pkg(name, ecosystem, **kw):
    base = {
        "name": name, "ecosystem": ecosystem, "description": "", "homepage": "", "repository_url": "",
        "keywords_array": [], "registry_url": f"https://{ecosystem}.example/{name}", "downloads": 0,
        "dependent_repos_count": 0, "latest_release_number": "1.0", "repo_metadata": {},
    }
    base.update(kw)
    return base


class CrawlEcosystemsTests(unittest.TestCase):
    def test_ecosystems_keyword_index_maps_registries_and_filters_noise(self):
        page = {"name": "linear-algebra", "packages": [
            _pkg("scipy", "pypi", description="Fundamental algorithms for scientific computing in Python",
                 repository_url="https://github.com/scipy/scipy", downloads=9000000, keywords_array=["linear-algebra"],
                 repo_metadata={"stargazers_count": 14000, "forks_count": 5000, "language": "Python"}),
            _pkg("LinearAlgebra", "julia", description="Linear algebra in Julia", repository_url="https://github.com/JuliaLang/LinearAlgebra.jl"),
            _pkg("pracma", "cran", description="Practical Numerical Math Functions", downloads=160000),
            _pkg("placeholder", "pypi"),
            _pkg("wp-math-theme", "npm", description="WordPress theme", downloads=500),
            _pkg("some-hf-model", "huggingface", description="model", downloads=999),
        ]}

        def fake_json(url, **kw):
            return page if "keywords/linear-algebra?" in url and "page=1" in url else {"packages": []}

        with mock.patch.object(eco, "ECOSYSTEM_KEYWORDS", ["linear-algebra"]), \
             mock.patch.object(eco, "http_get_json", side_effect=fake_json):
            recs = eco.crawl_ecosystems("weekly")
        by_id = {r["id"]: r for r in recs}
        self.assertIn("pypi:scipy", by_id)
        self.assertIn("julia:linearalgebra", by_id)
        self.assertNotIn("pypi:placeholder", by_id)
        self.assertNotIn("npm:wp-math-theme", by_id)
        self.assertFalse(any(r["id"].startswith("huggingface:") for r in recs))
        sp = by_id["pypi:scipy"]
        self.assertEqual(sp["platform"], "conda-pypi")
        self.assertEqual(sp["source"], "pypi")
        self.assertEqual(sp["github_url"], "https://github.com/scipy/scipy")
        self.assertEqual(sp["install_cmd"], "pip install scipy")
        self.assertEqual(by_id["julia:linearalgebra"]["platform"], "julia-matlab")
        self.assertEqual(by_id["cran:pracma"]["source"], "cran")
        self.assertEqual(by_id["cran:pracma"]["install_cmd"], 'install.packages("pracma")')

    def test_spack_filter_keeps_math_libraries_only(self):
        pkgs = [
            {"name": "hypre", "description": "Hypre is a library of high performance preconditioners for sparse linear systems."},
            {"name": "glpk", "description": "The GLPK package is intended for solving large-scale linear programming and mixed integer programming problems."},
            {"name": "zlib", "description": "A free, general-purpose, legally unencumbered lossless data-compression library."},
            {"name": "py-sympy", "description": "SymPy is a Python library for symbolic mathematics."},
        ]
        with mock.patch.object(eco, "http_get_json", return_value=pkgs):
            recs = eco.crawl_spack("full")
        names = {r["full_name"] for r in recs}
        self.assertEqual(names, {"spack:hypre", "spack:glpk"})
        self.assertTrue(all(r["install_cmd"].startswith("spack install ") for r in recs))

    def test_debian_blend_task_page_parsing(self):
        html = (
            '<table class="project" summary="pari-gp">'
            '<div class="pkgdesc"><div>PARI/GP Computer Algebra System</div></div>'
            '<span><a href="https://pari.math.u-bordeaux.fr/">Homepage</a></span>'
            '<td colspan="2" class="project-description"><span>Fast computations in number theory: factorizations, algebraic number theory.</span>'
            '<div class="published">Please cite</div></td></table></td>'
            '<table class="project" summary="4ti2">'
            '<div class="pkgdesc"><div>??? missing short description for package 4ti2 :-(</div></div>'
            '<span><a href="https://4ti2.github.io/">https://4ti2.github.io/</a></span></table>'
        )
        with mock.patch.object(eco, "DEBIAN_TASKS", [("science", "mathematics")]), \
             mock.patch.object(eco, "http_get_text", return_value=html):
            recs = eco.crawl_debian("full")
        by_id = {r["id"]: r for r in recs}
        self.assertEqual(set(by_id), {"debian:pari-gp", "debian:4ti2"})
        r = by_id["debian:pari-gp"]
        self.assertEqual(r["homepage"].rstrip("/"), "https://pari.math.u-bordeaux.fr")
        self.assertIn("number theory", r["description"])
        self.assertEqual(r["install_cmd"], "sudo apt install pari-gp")
        self.assertIn("mathematics", by_id["debian:4ti2"]["topics"])

    def test_cran_task_views_join_titles_and_membership(self):
        titles_html = (
            '<tr><td><a href="../../web/packages/pracma/index.html"><span class="CRAN">pracma</span></a></td>'
            '<td>Practical Numerical Math Functions</td></tr>'
            '<tr><td><a href="../../web/packages/shiny/index.html"><span class="CRAN">shiny</span></a></td>'
            '<td>Web Application Framework for R</td></tr>'
        )
        view_html = '<a href="../packages/pracma/index.html">pracma</a> <a href="../packages/ctv/index.html">ctv</a>'

        def fake_text(url, **kw):
            return titles_html if "available_packages_by_name" in url else view_html

        with mock.patch.object(eco, "CRAN_VIEWS", ["NumericalMathematics"]), \
             mock.patch.object(eco, "http_get_text", side_effect=fake_text):
            recs = eco.crawl_cran_views("weekly")
        self.assertEqual([r["full_name"] for r in recs], ["cran:pracma"])
        r = recs[0]
        self.assertEqual((r["platform"], r["source"], r["language"]), ("conda-pypi", "cran", "R"))
        self.assertIn("numerical-mathematics", r["topics"])
        self.assertEqual(r["url"], "https://cran.r-project.org/package=pracma")

    def test_octave_package_table_parsed(self):
        html = (
            '<tr><td><div class="icon"></div></td>\n<td><a href="/packages/control">control</a></td>\n'
            '<td><div class="description">Control package for GNU Octave including system analysis.</div></td>\n'
            '<td><a href="https://github.com/gnu-octave/pkg-control">42</a></td>\n<td>4.3.0</td>\n<td>2026-11-01</td></tr>'
        )
        with mock.patch.object(eco, "http_get_text", return_value=html):
            recs = eco.crawl_octave("full")
        self.assertEqual(len(recs), 1)
        r = recs[0]
        self.assertEqual((r["id"], r["platform"], r["stars"], r["release_tag"]), ("octave:control", "julia-matlab", 42, "4.3.0"))
        self.assertEqual(r["github_url"], "https://github.com/gnu-octave/pkg-control")

    def test_matlab_connector_fails_fast_when_api_is_down(self):
        with mock.patch.object(eco, "http_get_json", side_effect=RuntimeError("HTTP 500")):
            with self.assertRaises(RuntimeError):
                eco.crawl_matlab("full")


if __name__ == "__main__":
    unittest.main()
