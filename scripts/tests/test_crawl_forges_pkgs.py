import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import crawl_forges_pkgs as cfp  # noqa: E402


class CrawlForgesTests(unittest.TestCase):
    def test_gitlab_record_prefixes_host_and_skips_forks(self):
        proj = {"path_with_namespace": "cado-nfs/cado-nfs", "description": "Number Field Sieve for integer factorization",
                "web_url": "https://gitlab.inria.fr/cado-nfs/cado-nfs", "star_count": 12, "forks_count": 40,
                "topics": ["nfs"], "created_at": "2015-01-01T00:00:00Z", "last_activity_at": "2026-12-01T00:00:00Z",
                "http_url_to_repo": "https://gitlab.inria.fr/cado-nfs/cado-nfs.git"}
        rec = cfp._gitlab_record(proj, "gitlab.inria.fr", label="Inria")
        self.assertEqual(rec["id"], "gitlab.inria.fr:cado-nfs/cado-nfs")
        self.assertEqual(rec["full_name"], "gitlab.inria.fr:cado-nfs/cado-nfs")
        self.assertEqual(rec["platform"], "gitlab")
        self.assertIn("inria", rec["topics"])
        self.assertNotIn("mathematics", rec["topics"])
        self.assertEqual(rec["install_cmd"], "git clone https://gitlab.inria.fr/cado-nfs/cado-nfs.git")
        self.assertIsNone(cfp._gitlab_record({**proj, "forked_from_project": {"id": 1}}, "gitlab.inria.fr"))
        com = cfp._gitlab_record({**proj, "path_with_namespace": "libeigen/eigen", "web_url": "https://gitlab.com/libeigen/eigen"}, "gitlab.com")
        self.assertEqual(com["full_name"], "gitlab:libeigen/eigen")
        plm = cfp._gitlab_record({**proj, "path_with_namespace": "lab/solver"}, "plmlab.math.cnrs.fr", label="PLMlab")
        self.assertIn("mathematics", plm["topics"])

    def test_gitlab_com_filters_unstarred_and_traps(self):
        page = [
            {"path_with_namespace": "libeigen/eigen", "description": "C++ template library for linear algebra", "star_count": 1300, "forks_count": 600},
            {"path_with_namespace": "me/empty", "description": "scratch", "star_count": 0, "forks_count": 0},
            {"path_with_namespace": "x/the-quantum-ad-list", "description": "Quantum Ad-List ad blocking", "star_count": 5, "forks_count": 1},
        ]
        with mock.patch.object(cfp, "GITLAB_COM_TOPICS", ["linear-algebra"]), \
             mock.patch.object(cfp, "GITLAB_TOPIC_HOSTS", {"gitlab.com": 1}), \
             mock.patch.object(cfp, "http_get_json", return_value=page):
            recs = cfp.crawl_gitlab_com("weekly")
        self.assertEqual([r["full_name"] for r in recs], ["gitlab:libeigen/eigen"])

    def test_codeberg_search_maps_repos_and_skips_forks(self):
        payload = {"ok": True, "data": [
            {"full_name": "alice/knotlib", "description": "Knot invariants and braid computations", "stars_count": 7,
             "forks_count": 1, "language": "Rust", "topics": ["topology"], "html_url": "https://codeberg.org/alice/knotlib",
             "created_at": "2024-01-01T00:00:00Z", "updated_at": "2026-11-01T00:00:00Z"},
            {"full_name": "bob/knotlib", "description": "fork", "stars_count": 3, "forks_count": 0, "fork": True},
        ]}
        with mock.patch.object(cfp, "CODEBERG_TOPICS", ["topology"]), \
             mock.patch.object(cfp, "http_get_json", return_value=payload):
            recs = cfp.crawl_codeberg("weekly")
        self.assertEqual([r["full_name"] for r in recs], ["codeberg:alice/knotlib"])
        self.assertEqual(recs[0]["platform"], "gitlab")
        self.assertEqual(recs[0]["language"], "Rust")

    def test_sourceforge_directory_parsing(self):
        block = (
            '<li itemprop="itemListElement" class="project-oss  ">'
            '<a href="/projects/maxima/" class="result-heading-title"><h3>Maxima</h3></a>'
            '<p class="subtitle">A computer algebra system</p>'
            '<div class="description">Maxima is a system for the manipulation of symbolic and numerical expressions.</div>'
            '<span class="count">1,234 weekly downloads</span>'
            '</li>'
        )
        with mock.patch.object(cfp, "SOURCEFORGE_DIRS", {"mathematics": 1}), \
             mock.patch.object(cfp, "http_get_text", return_value=f"<ul>{block}</ul>"):
            recs = cfp.crawl_sourceforge("full")
        self.assertEqual(recs[0]["id"], "sf:maxima")
        self.assertEqual(recs[0]["platform"], "sourceforge")
        self.assertEqual(recs[0]["full_name"], "sf:Maxima")
        self.assertEqual(recs[0]["downloads"], 1234)
        self.assertIn("mathematics", recs[0]["topics"])
        self.assertIn("symbolic", recs[0]["description"])

    def test_institutional_gitlabs_concurrent_preserves_order_and_isolates_failures(self):
        fake_hosts = {
            "gitlab.alpha.example": ("Alpha", 4),
            "gitlab.broken.example": ("Broken", 4),
            "gitlab.beta.example": ("Beta", 4),
        }

        def fake_get_json(url, **kwargs):
            if "gitlab.broken.example" in url:
                raise RuntimeError("host timeout")
            if "gitlab.alpha.example" in url:
                return [{
                    "path_with_namespace": "grp/tool-a",
                    "description": "Numerical linear algebra solver for sparse matrices",
                    "web_url": "https://gitlab.alpha.example/grp/tool-a",
                    "star_count": 10,
                    "forks_count": 3,
                }]
            return [{
                "path_with_namespace": "grp/tool-b",
                "description": "Symbolic polynomial algebra and Groebner basis package",
                "web_url": "https://gitlab.beta.example/grp/tool-b",
                "star_count": 7,
                "forks_count": 2,
            }]

        with mock.patch.object(cfp, "INSTITUTIONAL_GITLABS", fake_hosts), \
             mock.patch.object(cfp, "http_get_json", side_effect=fake_get_json):
            recs = cfp.crawl_institutional_gitlabs("weekly")
        self.assertEqual(
            [r["id"] for r in recs],
            ["gitlab.alpha.example:grp/tool-a", "gitlab.beta.example:grp/tool-b"],
        )


if __name__ == "__main__":
    unittest.main()
