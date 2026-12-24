"""One everyday keyword on a general registry is not mathematics, and swMATH must not eat the sync's 6 hours."""

import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import crawl_science_ai as csa  # noqa: E402
from taxonomy import keyword_only_product, score_math_relevance  # noqa: E402


def pkg(name, desc, *topics, **kw):
    return {"full_name": name, "description": desc, "topics": list(topics), "platform": "conda-pypi", "downloads": 10**6, **kw}


class KeywordOnlyTests(unittest.TestCase):
    def test_other_products_are_rejected(self):
        for repo, keyword in [
            (pkg("pypi:getweather", "Finding the Weather Information of a Place", "katex"), "katex"),
            (pkg("npm:pupa-like", "Simple micro templating", "string", "template", "interpolation"), "interpolation"),
            (pkg("npm:tween-state", "Animate React state", "react", "tween", "interpolation"), "interpolation"),
            (pkg("npm:decompose", "Prompt Decomposition Engine", "prompt-decomposition", "pde"), "pde"),
        ]:
            with self.subTest(repo=repo["full_name"]):
                self.assertEqual(keyword_only_product(repo, {"npm"}), keyword)
                self.assertEqual(score_math_relevance(repo, {"npm"})[::2], (False, f"keyword_only:{keyword}"))

    def test_mathematics_packages_stay(self):
        for repo in [
            pkg("cargo:sgrust", "A sparse grid library written in Rust.", "interpolation", "sparsegrid"),
            pkg("cargo:superlu", "The package provides an interface to SuperLU.", "linear-algebra"),
            pkg("hackage:erf", "", "bsd3", "library", "math"),
            pkg("npm:node-mfcc", "MFCC audio speech analysis algorithm.", "audio", "fft"),
            pkg("npm:math-omml", "Convert equations between LaTeX and Word", "docx", "mathml"),
            pkg("npm:katex", "Fast math typesetting for the web", "katex", "css"),
        ]:
            with self.subTest(repo=repo["full_name"]):
                self.assertIsNone(keyword_only_product(repo, {"npm"}))

    def test_curated_channels_and_other_platforms_are_not_judged(self):
        repo = pkg("pypi:getweather", "Weather client", "katex")
        self.assertIsNone(keyword_only_product(repo, {"pypi", "swmath"}))
        self.assertIsNone(keyword_only_product({**repo, "full_name": "someone/getweather"}, {"topic"}))
        self.assertTrue(score_math_relevance(repo, {"seed", "pypi"}, seed_entry=repo)[0])


class SwmathBudgetTests(unittest.TestCase):
    def crawl(self, mode, seconds_per_request):
        clock = [0.0]

        def fetch(url, **kw):
            clock[0] += seconds_per_request
            return {"result": []}

        with mock.patch.object(csa, "http_get_json", side_effect=fetch) as get, \
             mock.patch.object(csa.time, "monotonic", side_effect=lambda: clock[0]), mock.patch("builtins.print"):
            csa.crawl_swmath(mode)
        return get.call_count, clock[0]

    def test_weekly_pass_stops_at_the_budget(self):
        calls, spent = self.crawl("weekly", 100)
        self.assertLess(calls, len(csa.MSC_MATH))
        self.assertLessEqual(spent, csa.SWMATH_WEEKLY_BUDGET_S + 100)

    def test_healthy_weekly_and_slow_full_passes_visit_every_class(self):
        self.assertEqual(self.crawl("weekly", 1)[0], len(csa.MSC_MATH))
        self.assertEqual(self.crawl("full", 100)[0], len(csa.MSC_MATH))


if __name__ == "__main__":
    unittest.main()
