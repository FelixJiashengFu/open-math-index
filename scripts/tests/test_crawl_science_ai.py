import io
import json
import sys
import unittest
import urllib.parse
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import crawl_science_ai as csa  # noqa: E402
import ext_common  # noqa: E402


class _FakeResponse(io.BytesIO):
    headers: dict[str, str] = {}

TOMS_INDEX = """ACM Collected Algorithms

file	toms/3
for	obsolete, Bairstow's method, polynomial zeros
title	Solution of Polynomial Equation by {Bairstow}-{Hitchcock} Method
by	A. A. Grau
ref	Comm ACM 3,2 (Feb 1960) 74

file	toms/644
for	Bessel functions of complex argument and nonnegative order
title	A Portable Package for {Bessel} Functions of a Complex Argument
by	D. E. Amos
ref	TOMS 12,3 (Sep 1986) 265-273

file	toms/972
for	JMarkov: an integrated framework for Markov chain modeling
by	Juan F. P{\\'e}rez, Julio C. G\\'{o}ez
ref	TOMS 43,3 (Jan 2017)
"""


class CrawlScienceTests(unittest.TestCase):
    def test_toms_index_parsed_obsolete_dropped_and_tex_cleaned(self):
        with mock.patch.object(csa, "http_get_text", return_value=TOMS_INDEX):
            recs = csa.crawl_toms("full")
        ids = {r["id"] for r in recs}
        self.assertEqual(ids, {"toms:644", "toms:972"})
        amos = next(r for r in recs if r["id"] == "toms:644")
        self.assertEqual(amos["platform"], "netlib")
        self.assertEqual(amos["source"], "netlib")
        self.assertTrue(amos["is_peer_reviewed"])
        self.assertEqual(amos["created_at"], "1986-09-01")
        self.assertIn("Bessel Functions of a Complex Argument", amos["full_name"])
        jm = next(r for r in recs if r["id"] == "toms:972")
        self.assertIn("Juan F. Perez", jm["description"])
        self.assertNotIn("\\", jm["description"])

    def test_gap_package_meta_mapped_to_cas_packages(self):
        meta = {
            "PackageName": "HAP", "Subtitle": "Homological Algebra Programming", "Version": "1.79", "Date": "2026-09-01",
            "License": "GPL-2.0-or-later", "Status": "accepted", "PackageWWWHome": "https://gap-packages.github.io/hap",
            "SourceRepository": {"Type": "git", "URL": "https://github.com/gap-packages/hap"},
            "AbstractHTML": "Functions for group cohomology and algebraic topology.",
        }
        with mock.patch.object(csa, "gh_subtree", return_value=[{"path": "hap", "type": "tree"}]), \
             mock.patch.object(csa, "gh_raw", return_value=json.dumps(meta)):
            recs = csa.crawl_gap("full")
        self.assertEqual(len(recs), 1)
        r = recs[0]
        self.assertEqual((r["id"], r["full_name"], r["platform"], r["source"]), ("gap:hap", "gap:HAP", "cas-packages", "cas"))
        self.assertEqual(r["github_url"], "https://github.com/gap-packages/hap")
        self.assertEqual(r["release_tag"], "1.79")
        self.assertTrue(r["is_peer_reviewed"])
        self.assertIn("group cohomology", r["description"])

    def test_macaulay2_header_parsed_with_certification(self):
        src = '''newPackage(
    "NormalToricVarieties",
    Version => "1.9",
    Date => "31 May 2020",
    Authors => {{ Name => "Gregory G. Smith", Email => "x@y" }},
    Headline => "routines for working with normal toric varieties",
    Keywords => {"Toric Geometry"},
    Certification => { "journal name" => "The Journal of Software for Algebra and Geometry" }
    )'''
        with mock.patch.object(csa, "gh_subtree", return_value=[{"path": "NormalToricVarieties.m2", "type": "blob"}, {"path": "README", "type": "blob"}]), \
             mock.patch.object(csa, "gh_raw", return_value=src):
            recs = csa.crawl_macaulay2("full")
        self.assertEqual(len(recs), 1)
        r = recs[0]
        self.assertEqual(r["full_name"], "macaulay2:NormalToricVarieties")
        self.assertEqual(r["platform"], "cas-packages")
        self.assertIn("toric-geometry", r["topics"])
        self.assertTrue(r["is_peer_reviewed"])
        self.assertEqual(r["release_tag"], "1.9")

    def test_afp_keeps_mathematics_and_logic_entries_only(self):
        entries = [{"path": "Prime_Number_Theorem.toml"}, {"path": "ABY3_Protocols.toml"}, {"path": "README.md"}]
        tomls = {
            "metadata/entries/Prime_Number_Theorem.toml": 'title = "The Prime Number Theorem"\ndate = 2018-09-19\n'
            'topics = ["Mathematics/Number theory"]\nabstract = "We formalise the Prime Number Theorem."\nlicense = "bsd"\n',
            "metadata/entries/ABY3_Protocols.toml": 'title = "ABY3"\ndate = 2023-01-27\ntopics = ["Computer science/Security"]\n'
            'abstract = "Protocols."\nlicense = "bsd"\n',
        }
        with mock.patch.object(csa, "gh_subtree", return_value=entries), \
             mock.patch.object(csa, "gh_pushed_at", return_value="2026-12-01T00:00:00Z"), \
             mock.patch.object(csa, "gh_raw", side_effect=lambda repo, ref, path: tomls[path]):
            recs = csa.crawl_afp("full")
        self.assertEqual([r["id"] for r in recs], ["afp:prime_number_theorem"])
        r = recs[0]
        self.assertEqual(r["platform"], "formal-libs")
        self.assertEqual(r["license"], "BSD-3-Clause")
        self.assertIn("number-theory", r["topics"])
        self.assertTrue(r["is_peer_reviewed"])
        self.assertEqual(r["url"], "https://www.isa-afp.org/entries/Prime_Number_Theorem.html")

    def test_lean_reservoir_skips_general_purpose_programs(self):
        tree = [{"path": "a/numbers/metadata.json"}, {"path": "b/webserver/metadata.json"}, {"path": "a/numbers/builds.json"}]
        metas = {
            "a/numbers/metadata.json": {"fullName": "a/numbers", "description": "Analytic number theory in Lean 4", "stars": 3,
                                        "sources": [{"repoUrl": "https://github.com/a/numbers"}]},
            "b/webserver/metadata.json": {"fullName": "b/webserver", "description": "An HTTP server written in Lean 4", "stars": 4,
                                          "sources": [{"repoUrl": "https://github.com/b/webserver"}]},
        }
        with mock.patch.object(csa, "gh_tree", return_value=tree), \
             mock.patch.object(csa, "gh_raw", side_effect=lambda repo, ref, path: json.dumps(metas[path])):
            recs = csa.crawl_lean_reservoir("full")
        self.assertEqual([r["full_name"] for r in recs], ["lean:a/numbers"])
        self.assertEqual(recs[0]["github_url"], "https://github.com/a/numbers")
        self.assertEqual(recs[0]["platform"], "formal-libs")

    def test_openalex_skips_cleanly_without_api_key(self):
        with mock.patch.dict("os.environ", {"OPENALEX_API_KEY": ""}):
            with self.assertRaises(RuntimeError):
                csa.crawl_openalex("weekly")

    def test_openalex_sends_api_key_in_authorization_header(self):
        secret = "INERT_TEST_KEY+1/="
        captured = []

        def fake_urlopen(req, **kwargs):
            captured.append(req)
            parsed = urllib.parse.urlparse(req.full_url)
            if parsed.path.endswith("/sources"):
                qs = urllib.parse.parse_qs(parsed.query)
                sname = qs.get("search", [""])[0]
                payload = {"results": [{"id": "https://openalex.org/S123", "display_name": sname, "works_count": 1}]}
            else:
                payload = {
                    "results": [
                        {
                            "id": "https://openalex.org/W1",
                            "doi": "https://doi.org/10.1145/0000001",
                            "title": "Test mathematical software package",
                            "publication_date": "2025-01-01",
                            "cited_by_count": 5,
                            "abstract_inverted_index": {"A": [0], "software": [1], "package.": [2]},
                        }
                    ],
                    "meta": {"next_cursor": None},
                }
            return _FakeResponse(json.dumps(payload).encode("utf-8"))

        with mock.patch.dict("os.environ", {"OPENALEX_API_KEY": secret}), mock.patch.object(
            ext_common, "safe_urlopen", side_effect=fake_urlopen
        ), mock.patch.object(ext_common, "_pace"):
            recs = csa.crawl_openalex("weekly")

        self.assertGreaterEqual(len(recs), 1)
        self.assertGreaterEqual(len(captured), 2 * len(csa.OPENALEX_SOURCES))
        for req in captured:
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(req.full_url).query)
            self.assertNotIn("api_key", qs)
            self.assertNotIn(secret, req.full_url)
            self.assertNotIn(urllib.parse.quote(secret), req.full_url)
            self.assertEqual(req.get_header("Authorization"), f"Bearer {secret}")

    def test_huggingface_drops_quantized_chat_reuploads(self):
        items = [
            {"id": "deepseek-ai/DeepSeek-Prover-V2-7B", "downloads": 9000, "likes": 120, "tags": ["lean4", "theorem-proving"]},
            {"id": "mradermacher/Math-Llama-GGUF", "downloads": 5000, "likes": 4, "tags": ["gguf", "math", "conversational"]},
        ]

        def fake_json(url, **kw):
            return items if "/models?" in url and "search=math&" in url else []

        with mock.patch.object(csa, "http_get_json", side_effect=fake_json):
            recs = csa.crawl_huggingface("weekly")
        ids = {r["id"] for r in recs}
        self.assertIn("hf:model:deepseek-ai/deepseek-prover-v2-7b", ids)
        self.assertFalse(any("gguf" in i.lower() for i in ids))

    def test_math_term_filter(self):
        self.assertTrue(csa.is_mathy("Gröbner bases for polynomial ideals over finite fields"))
        self.assertTrue(csa.is_mathy("Bayesian inference with Markov chain Monte Carlo"))
        self.assertFalse(csa.is_mathy("Accounting spreadsheet helper"))
        self.assertFalse(csa.is_mathy_beyond_prover("A web framework written in Lean 4"))
        self.assertTrue(csa.is_mathy_beyond_prover("Formalized topology in Lean 4"))

    def test_gh_subtree_validates_tree_url_scheme_and_host(self):
        for bad_url in (
            "http://api.github.com/repos/a/b/git/trees/123",
            "https://evil.example.org/repos/a/b/git/trees/123",
            "file:///etc/passwd",
        ):
            with mock.patch.object(
                csa, "gh_tree", return_value=[{"path": "sub", "type": "tree", "url": bad_url}]
            ), mock.patch.object(csa, "http_get_json") as m_get:
                with self.assertRaises(ValueError, msg=f"Should reject {bad_url!r}"):
                    csa.gh_subtree("a/b", "main", "sub")
                m_get.assert_not_called()

        good_url = "https://api.github.com/repos/a/b/git/trees/123"
        with mock.patch.object(
            csa, "gh_tree", return_value=[{"path": "sub", "type": "tree", "url": good_url}]
        ), mock.patch.object(
            csa, "http_get_json", return_value={"tree": [{"path": "leaf.txt", "type": "blob"}]}
        ) as m_get, mock.patch("socket.getaddrinfo", return_value=[(2, 1, 6, "", ("140.82.121.6", 443))]):
            entries = csa.gh_subtree("a/b", "main", "sub")
        self.assertEqual(entries, [{"path": "leaf.txt", "type": "blob"}])
        m_get.assert_called_once()


if __name__ == "__main__":
    unittest.main()
