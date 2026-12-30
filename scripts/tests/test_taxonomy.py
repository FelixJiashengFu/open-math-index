import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from taxonomy import (  # noqa: E402
    ARXIV_SUBCATEGORY,
    DOMAIN_INDEX,
    DOMAINS,
    PLATFORMS,
    SOURCE_BIT,
    SOURCES,
    SUBCATEGORY_LIST,
    MSC_SUBCATEGORY,
    arxiv_topic,
    classify_repo,
    compute_quality_and_flags,
    days_since,
    msc_topic,
    normalize_platform,
    normalize_source,
    score_math_relevance,
)


def accepted(repo, signals=("topic",), **kw):
    return score_math_relevance(repo, set(signals), **kw)[0]


class TaxonomyContractTests(unittest.TestCase):
    def test_fourteen_domains_sixty_nine_subfields(self):
        self.assertEqual(len(DOMAINS), 14)
        self.assertEqual(len(SUBCATEGORY_LIST), 69)
        ids = [s["id"] for s in SUBCATEGORY_LIST]
        self.assertEqual(len(ids), len(set(ids)), "subcategory ids must be unique")
        for d in DOMAINS:
            self.assertTrue(d["name_zh"] and d["name_en"] and d["icon"])

    def test_platforms_and_sources_contract(self):
        self.assertEqual(len(PLATFORMS), 13)
        self.assertEqual(PLATFORMS[0]["id"], "github")
        self.assertEqual(len(SOURCES), 28)
        self.assertEqual(SOURCES[:8], ["topic", "readme", "org", "awesome", "joss", "crates", "npm", "seed"])
        for i, s in enumerate(SOURCES):
            self.assertEqual(SOURCE_BIT[s], 1 << i)
        self.assertEqual(normalize_source("zbmath"), "swmath")
        self.assertEqual(normalize_source("isabelle"), "afp")
        self.assertEqual(normalize_source("coq"), "rocq")
        self.assertEqual(normalize_source("macaulay2"), "cas")
        self.assertEqual(normalize_source("codeberg"), "gitlab")
        self.assertEqual(normalize_platform("github"), "github")
        self.assertEqual(normalize_platform("afp"), "formal-libs")
        self.assertEqual(normalize_platform("lean"), "formal-libs")
        self.assertEqual(normalize_platform("toms"), "netlib")
        self.assertEqual(normalize_platform("cran"), "conda-pypi")

    def test_arxiv_and_msc_categories_map_to_known_subfields(self):
        subs = {s["id"] for s in SUBCATEGORY_LIST}
        for cat, sub in ARXIV_SUBCATEGORY.items():
            self.assertIn(sub, subs, f"{cat} -> {sub}")
        for code, sub in MSC_SUBCATEGORY.items():
            self.assertIn(sub, subs, f"MSC {code} -> {sub}")
        self.assertEqual(arxiv_topic("math.AG"), "arxiv-math-ag")
        self.assertEqual(ARXIV_SUBCATEGORY["math.AG"], "algebraic-geometry")
        self.assertEqual(msc_topic("11"), "msc-11")


class RelevanceTests(unittest.TestCase):
    def test_flagship_math_repos_accepted(self):
        cases = [
            {"full_name": "sympy/sympy", "description": "A computer algebra system written in pure Python",
             "topics": ["math", "computer-algebra", "symbolic-math"], "stars": 14000},
            {"full_name": "leanprover-community/mathlib4", "description": "The math library of Lean 4",
             "topics": ["lean4", "mathlib"], "stars": 2500},
            {"full_name": "cvxpy/cvxpy", "description": "A Python-embedded modeling language for convex optimization problems.",
             "topics": ["optimization", "convex-optimization"], "stars": 5900},
            {"full_name": "GUDHI/gudhi-devel", "description": "The GUDHI library for topological data analysis",
             "topics": ["topological-data-analysis", "persistent-homology"], "stars": 300},
            {"full_name": "networkx/networkx", "description": "Network Analysis in Python",
             "topics": ["graph-theory", "complex-networks"], "stars": 16000},
        ]
        for repo in cases:
            self.assertTrue(accepted(repo), repo["full_name"])

    def test_zero_topic_repo_with_strong_description_accepted(self):
        repo = {"full_name": "someone/hilbert-series", "description": "Compute Hilbert series and Groebner bases of polynomial ideals",
                "topics": [], "stars": 3}
        self.assertTrue(accepted(repo, ("readme",)))

    def test_homonym_traps_rejected(self):
        traps = [
            {"full_name": "matrix-org/synapse", "description": "Matrix homeserver written in Python/Twisted",
             "topics": ["matrix", "chat"], "stars": 12000},
            {"full_name": "primefaces/primereact", "description": "The Most Complete React UI Component Library",
             "topics": ["react", "ui"], "stars": 7000},
            {"full_name": "acme/react-calculator", "description": "Simple calculator app built with React", "topics": ["calculator", "react"], "stars": 40},
            {"full_name": "acme/leetcode", "description": "LeetCode solutions for coding interviews", "topics": ["leetcode", "interview"], "stars": 900},
            {"full_name": "acme/seo-optimizer", "description": "WordPress SEO optimization plugin", "topics": ["seo", "optimization"], "stars": 60},
            {"full_name": "acme/unity-vector-math", "description": "Vector math library for my Unity game", "topics": ["math", "unity", "game"], "stars": 40},
            {"full_name": "acme/readme-stats", "description": "Dynamically generated stats for your GitHub readmes", "topics": ["statistics", "github"], "stars": 30},
        ]
        for repo in traps:
            self.assertFalse(accepted(repo), repo["full_name"])

    def test_curated_registry_counts_as_math_evidence(self):
        rec = {"full_name": "gap:HAP", "platform": "cas-packages", "url": "https://gap-packages.github.io/hap",
               "description": "GAP package - Homological Algebra Programming", "topics": ["gap-system"]}
        self.assertTrue(accepted(rec, ("cas",)))

    def test_generic_forge_project_needs_math_evidence(self):
        rec = {"full_name": "gitlab:acme/website", "platform": "gitlab", "url": "https://gitlab.com/acme/website",
               "description": "Company website built with Hugo", "topics": []}
        self.assertFalse(accepted(rec, ("gitlab",)))

    def test_registry_placeholders_and_unused_packages_rejected(self):
        squat = {"full_name": "npm:ts-bign", "platform": "conda-pypi", "description": "security holding package",
                 "topics": ["arbitrary-precision"], "stars": 5158, "downloads": 23}
        self.assertEqual(score_math_relevance(squat, {"npm"})[2], "placeholder")
        tutorial = {"full_name": "npm:mjk_math_example", "platform": "conda-pypi", "description": "An example of creating a package",
                    "topics": ["math", "example"], "stars": 0, "downloads": 3}
        self.assertFalse(score_math_relevance(tutorial, {"npm"})[0])
        unused = {"full_name": "npm:operatormsy", "platform": "conda-pypi", "description": "math operator method add, multiply, divide",
                  "topics": ["maths", "algebra"], "stars": 0, "downloads": 12}
        self.assertEqual(score_math_relevance(unused, {"npm"})[2], "registry_low_usage")
        used = {"full_name": "cargo:microfft", "platform": "conda-pypi", "description": "Embedded-friendly Fast Fourier Transforms",
                "topics": ["fft"], "stars": 25, "downloads": 1334126}
        self.assertTrue(score_math_relevance(used, {"crates"})[0])
        maven = {"full_name": "maven:org.apache.commons:commons-math3", "platform": "conda-pypi", "stars": 659, "downloads": 0,
                 "description": "The Apache Commons Math project is a library of lightweight mathematics and statistics components",
                 "topics": ["math", "statistics"]}
        self.assertTrue(score_math_relevance(maven, {"pypi"})[0])
        templating = {"full_name": "go:gitlab.com/x/string-interpolation", "platform": "conda-pypi", "stars": 19,
                      "description": "Haskell string/text/bytestring interpolation that just works", "topics": ["interpolation"]}
        self.assertFalse(score_math_relevance(templating, {"pypi"})[0])

    def test_github_low_signal_needs_a_vouching_channel(self):
        repo = {"full_name": "someone/sieve-dynamics", "platform": "github", "stars": 0,
                "description": "Exact dynamics of the sieve of Eratosthenes and prime gaps",
                "topics": ["number-theory", "prime-numbers"]}
        self.assertEqual(score_math_relevance(repo, {"topic"})[2], "low_signal")
        self.assertEqual(score_math_relevance(repo, {"topic", "pypi"})[2], "low_signal")
        self.assertTrue(score_math_relevance(repo, {"topic", "swmath"})[0])
        self.assertTrue(score_math_relevance(repo, {"topic", "arxiv"})[0])
        self.assertTrue(score_math_relevance({**repo, "stars": 2}, {"topic"})[0])

    def test_swmath_does_not_vouch_for_popular_non_math_github_repos(self):
        # swMATH lists any package a mathematics paper cites, so its link alone cannot carry a big general repo
        compiler = {"full_name": "microsoft/TypeScript", "platform": "github", "stars": 100000,
                    "description": "TypeScript is a superset of JavaScript that compiles to clean JavaScript output.",
                    "topics": ["typescript", "javascript", "language"]}
        self.assertFalse(accepted(compiler, ("swmath",)))
        # A small research code it links still counts, and a big one with its own math evidence stays
        small = {"full_name": "someone/univsos", "platform": "github", "stars": 3,
                 "description": "Univariate polynomial certificates", "topics": []}
        self.assertTrue(accepted(small, ("swmath",)))
        solver = {"full_name": "acme/fast-ode", "platform": "github", "stars": 5000,
                  "description": "Numerical solvers for ordinary differential equations",
                  "topics": ["differential-equations", "numerical-methods"]}
        self.assertTrue(accepted(solver, ("swmath",)))

    def test_exercise_collections_rejected_but_project_euler_kept(self):
        dump = {"full_name": "someone/Competitive-Programming", "platform": "github", "stars": 40,
                "description": "My competitive programming solutions: number theory, combinatorics and graph theory",
                "topics": ["competitive-programming", "number-theory", "graph-theory", "combinatorics"]}
        self.assertEqual(score_math_relevance(dump, {"topic"})[2], "trap:cs_exercises")
        euler = {"full_name": "nayuki/Project-Euler-solutions", "platform": "github", "stars": 1960,
                 "description": "Runnable code for solving Project Euler problems in Java, Python and Mathematica",
                 "topics": ["project-euler", "number-theory", "competitive-programming"]}
        self.assertTrue(score_math_relevance(euler, {"topic"})[0])


class ClassificationTests(unittest.TestCase):
    def test_classification_routes_to_expected_domains(self):
        cases = [
            ({"full_name": "sympy/sympy", "description": "A computer algebra system written in pure Python",
              "topics": ["computer-algebra", "symbolic-math"]}, "computer-algebra"),
            ({"full_name": "x/mcmc", "description": "Hamiltonian Monte Carlo sampler for Bayesian inference",
              "topics": ["mcmc", "bayesian"]}, "probability-statistics"),
            ({"full_name": "x/tda", "description": "Persistent homology for topological data analysis",
              "topics": ["tda", "persistent-homology"]}, "geometry-topology"),
            ({"full_name": "x/stiff", "description": "Stiff ODE solvers with adaptive step size",
              "topics": ["ode", "differential-equations"]}, "differential-equations"),
            ({"full_name": "x/real", "description": "Formalized real analysis in Lean 4 using Mathlib",
              "topics": ["lean4", "mathlib"]}, "logic-formal"),
        ]
        for repo, want in cases:
            primary, doms, subs, _ = classify_repo(repo, {"topic"})
            self.assertIn(want, doms, f"{repo['full_name']}: {primary} {doms} {subs}")
            for s in subs:
                self.assertIn(s, {x["id"] for x in SUBCATEGORY_LIST})

    def test_seed_entry_overrides_domains(self):
        seed = {"repo": "x/y", "domains": ["coding-crypto"], "subcategories": ["coding-theory"], "note": ""}
        primary, doms, subs, _ = classify_repo({"full_name": "x/y", "description": "tool"}, {"seed"}, seed_entry=seed)
        self.assertEqual(primary, "coding-crypto")
        self.assertIn("coding-theory", subs)

    def test_awesome_list_flag(self):
        _, doms, _, is_awesome = classify_repo(
            {"full_name": "x/awesome-math", "description": "A curated list of awesome mathematics resources", "topics": ["awesome-list", "mathematics"]},
            {"awesome"},
        )
        self.assertTrue(is_awesome)
        self.assertIn(DOMAINS[DOMAIN_INDEX["general-education"]]["id"], doms)


class QualityTests(unittest.TestCase):
    def test_quality_bounds_archive_penalty_and_release_bonus(self):
        base = {"full_name": "x/y", "platform": "github", "description": "Sparse linear solver", "stars": 100,
                "license": "MIT", "release_tag": "v1.0.0", "is_archived": False}
        q0, f0 = compute_quality_and_flags(base, 60, 10, 200, {"topic"}, False)
        q_arch, f_arch = compute_quality_and_flags({**base, "is_archived": True}, 60, 10, 200, {"topic"}, False)
        q_norel, _ = compute_quality_and_flags({**base, "release_tag": ""}, 60, 10, 200, {"topic"}, False)
        self.assertTrue(1.0 <= q0 <= 100.0)
        self.assertAlmostEqual(q0 - q_arch, 18.0)
        self.assertAlmostEqual(q0 - q_norel, 8.0)
        self.assertTrue(f_arch & 1)
        self.assertFalse(f0 & 1)

    def test_days_since_accepts_date_only(self):
        self.assertGreater(days_since("2020-01-01"), 365)
        self.assertGreaterEqual(days_since(""), 0)


class _ForbiddenSubcategoryPatterns:
    def items(self):
        raise AssertionError("classify_repo must use the inverted index, not SUBCATEGORY_PATTERNS")

    def __iter__(self):
        raise AssertionError("classify_repo must use the inverted index, not SUBCATEGORY_PATTERNS")

    def __getitem__(self, key):
        raise AssertionError("classify_repo must use the inverted index, not SUBCATEGORY_PATTERNS")


class InvertedIndexParityAndRegressionTests(unittest.TestCase):
    @staticmethod
    def _reference_score_subcategories(taxonomy_mod, topic_set, name_text, desc, query_hints, readme):
        sub_scores = {}
        for sub_id, pat_list in taxonomy_mod.SUBCATEGORY_PATTERNS.items():
            pts = 0.0
            for kw, pat in pat_list:
                if kw in topic_set:
                    pts += 5
                    continue
                if kw in taxonomy_mod.TOPIC_ONLY_KEYWORDS:
                    if pat.search(name_text):
                        pts += 2
                    continue
                if pat.search(name_text):
                    pts += 4
                elif pat.search(desc) or pat.search(query_hints):
                    pts += 3
                elif pat.search(readme):
                    pts += 1.5
            if pts > 0:
                if sub_id in taxonomy_mod.GENERIC_SUBCATEGORIES:
                    pts *= 0.4
                sub_scores[sub_id] = pts
        return sub_scores

    def test_inverted_index_parity_with_reference_loop_on_catalog_and_edge_cases(self):
        import json
        import re
        import taxonomy as taxonomy_mod

        repos_path = Path(__file__).resolve().parents[2] / "public" / "data" / "repos.json"
        with repos_path.open("r", encoding="utf-8") as f:
            payload = json.load(f)
        fields = payload["fields"]
        idx = {name: i for i, name in enumerate(fields)}
        topics_vocab = payload.get("topicsVocab")
        rows = payload["rows"][:500]
        self.assertGreaterEqual(len(rows), 500)

        cases = [
            (
                {
                    "full_name": row[idx["fullName"]],
                    "description": row[idx["desc"]],
                    "topics": (
                        [topics_vocab[t] for t in (row[idx["topics"]] or []) if isinstance(t, int) and 0 <= t < len(topics_vocab)]
                        if isinstance(topics_vocab, list)
                        else (row[idx["topics"]] or [])
                    ),
                    "url": row[idx["url"]],
                    "readme_snippet": "",
                },
                set(),
            )
            for row in rows
        ]
        # Edge cases: #sat leading punctuation, Chinese fallback keywords, non-ASCII, TOPIC_ONLY_KEYWORDS, trailing punctuation
        cases.extend([
            (
                {"full_name": "org/sharp-sat-solver", "description": "Fast #sat model counter and gröbner basis solver (not a#sat or #sat2)",
                 "topics": ["#sat", "algebra"], "readme_snippet": "supports freefem++ and gf(2) and itô calculus"},
                {"topic:sat-solver"},
            ),
            (
                {"full_name": "org/math-cn-建模", "description": "数学建模 国赛 美赛 高等数学 线性代数 概率论 数学分析 考研数学",
                 "topics": ["数学建模", "建模"], "readme_snippet": "gödel completeness theorem and f*"},
                {"readme:math"},
            ),
            (
                {"full_name": "org/lean-tool", "description": "lean algebra topology with 建模 in description",
                 "topics": [], "readme_snippet": "proof assistant and #sat solver"},
                {"query:theorem-proving"},
            ),
        ])

        for repo, signals in cases:
            full_name = (repo.get("full_name") or "").lower()
            desc = (repo.get("description") or "").lower()
            topic_set = {t.lower() for t in (repo.get("topics") or [])}
            readme = (repo.get("readme_snippet") or "").lower()
            query_hints = " ".join(s for s in signals if ":" in s).lower()
            name_text = re.sub(r"[/_.:-]", " ", full_name)

            got = taxonomy_mod._score_subcategories(topic_set, name_text, desc, query_hints, readme)
            want = self._reference_score_subcategories(taxonomy_mod, topic_set, name_text, desc, query_hints, readme)
            self.assertEqual(got, want, f"Subcategory score mismatch for {repo['full_name']}")

    def test_classify_repo_uses_inverted_index_not_linear_patterns_loop(self):
        from unittest import mock
        import taxonomy as taxonomy_mod

        self.assertTrue(taxonomy_mod._SUBCATEGORY_TOKEN_INDEX)
        self.assertTrue(taxonomy_mod._SUBCATEGORY_FALLBACK_ENTRIES)
        self.assertTrue(taxonomy_mod._TOPIC_TO_ENTRIES)
        self.assertEqual(set(taxonomy_mod.SUBCATEGORY_PATTERNS.keys()), set(taxonomy_mod.SUBCATEGORY_RULES.keys()))

        with mock.patch.object(taxonomy_mod, "SUBCATEGORY_PATTERNS", _ForbiddenSubcategoryPatterns()):
            primary, doms, subs, _ = classify_repo(
                {
                    "full_name": "org/sharpsat",
                    "description": "Projected #sat counter and 数学建模 toolkit",
                    "topics": ["sat-solver"],
                    "readme_snippet": "High-performance SAT solving",
                },
                {"topic:sat"},
            )
        self.assertTrue(primary)
        self.assertTrue(doms)
        self.assertTrue(subs)

    def test_non_ascii_fallback_regexes_skipped_on_pure_ascii_text(self):
        from unittest import mock
        import taxonomy as taxonomy_mod

        self.assertTrue(taxonomy_mod._SUBCATEGORY_NON_ASCII_FALLBACK_ENTRIES)
        self.assertEqual(
            taxonomy_mod._SUBCATEGORY_FALLBACK_ENTRIES,
            taxonomy_mod._SUBCATEGORY_ASCII_FALLBACK_ENTRIES
            + taxonomy_mod._SUBCATEGORY_NON_ASCII_FALLBACK_ENTRIES,
        )

        called = []

        class _ForbiddenNonAsciiPattern:
            def search(self, text):
                called.append(text)
                raise AssertionError(f"non-ASCII fallback regex must not run on pure-ASCII text: {text!r}")

        guarded = [
            (entry_id, sub_id, _ForbiddenNonAsciiPattern(), is_topic_only)
            for entry_id, sub_id, _, is_topic_only in taxonomy_mod._SUBCATEGORY_NON_ASCII_FALLBACK_ENTRIES
        ]
        with mock.patch.object(taxonomy_mod, "_SUBCATEGORY_NON_ASCII_FALLBACK_ENTRIES", guarded):
            primary, doms, subs, _ = classify_repo(
                {
                    "full_name": "org/sharpsat",
                    "description": "Pure ASCII projected #sat model counter and solver",
                    "topics": ["sat-solver"],
                    "readme_snippet": "High-performance SAT solving in C++",
                },
                {"topic:sat"},
            )
        self.assertEqual(called, [])
        self.assertTrue(primary)
        self.assertTrue(doms)
        self.assertTrue(subs)

        # Confirm the guard still runs non-ASCII fallback patterns when non-ASCII text is present.
        with mock.patch.object(taxonomy_mod, "_SUBCATEGORY_NON_ASCII_FALLBACK_ENTRIES", guarded):
            with self.assertRaises(AssertionError):
                taxonomy_mod._score_subcategories(set(), "org/repo", "数学建模 工具", "", "")

    def test_fallback_parity_on_pure_ascii_mixed_cjk_and_ascii_punctuation_keywords(self):
        import re
        from unittest import mock
        import taxonomy as taxonomy_mod

        synthetic_rules = {
            "sat-smt": ["#sat", ":::", "数学建模"],
            "linear-algebra": ["svd", "+++", "线性代数"],
        }
        synthetic_topic_only = {"+++"}
        token_idx, ascii_fb, non_ascii_fb, topic_map = taxonomy_mod._build_subcategory_index(
            synthetic_rules, synthetic_topic_only, lowercase_patterns=False
        )
        self.assertEqual(len(ascii_fb), 2)
        self.assertEqual(len(non_ascii_fb), 2)

        synthetic_patterns = {
            sub_id: [
                (kw, re.compile(rf"(?<![a-z0-9]){re.escape(kw)}(?![a-z0-9])"))
                for kw in kws
            ]
            for sub_id, kws in synthetic_rules.items()
        }

        test_cases = [
            # Pure ASCII with ASCII-punctuation fallback keywords (including topic-only in name vs desc)
            (set(), "org/tool +++", "uses ::: delimiter and #sat solver", "", ""),
            # Pure ASCII without matching fallback keywords
            (set(), "org/plain", "fast svd decomposition", "", "+++"),
            # Mixed ASCII and CJK
            (set(), "org/cjk-tool", "#sat and 数学建模 with ::: notation", "query:线性代数", "svd"),
            # CJK only in readme
            ({"svd"}, "org/readme-cjk", "pure ascii description", "", "数学建模 线性代数"),
        ]

        with (
            mock.patch.object(taxonomy_mod, "_SUBCATEGORY_TOKEN_INDEX", token_idx),
            mock.patch.object(taxonomy_mod, "_SUBCATEGORY_ASCII_FALLBACK_ENTRIES", ascii_fb),
            mock.patch.object(taxonomy_mod, "_SUBCATEGORY_NON_ASCII_FALLBACK_ENTRIES", non_ascii_fb),
            mock.patch.object(taxonomy_mod, "_TOPIC_TO_ENTRIES", topic_map),
            mock.patch.object(taxonomy_mod, "SUBCATEGORY_PATTERNS", synthetic_patterns),
            mock.patch.object(taxonomy_mod, "TOPIC_ONLY_KEYWORDS", synthetic_topic_only),
        ):
            for topic_set, name_text, desc, query_hints, readme in test_cases:
                got = taxonomy_mod._score_subcategories(topic_set, name_text, desc, query_hints, readme)
                want = self._reference_score_subcategories(taxonomy_mod, topic_set, name_text, desc, query_hints, readme)
                self.assertEqual(got, want)


if __name__ == "__main__":
    unittest.main()
