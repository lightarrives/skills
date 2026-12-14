"""Offline regression tests for the HyperFrames package, without installing tools."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
RUNTIME = ROOT / "skills/talking-head/hyperframes/runtime"
COMPONENT = "marker-checklist-card"


class Preparation(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(prefix="中文 工程 ")
        self.addCleanup(tmp.cleanup)
        self.project = Path(tmp.name)
        self.out = self.project / "组件"
        key = hashlib.sha256((RUNTIME / "package-lock.json").read_bytes()).hexdigest()[:16]
        self.modules = self.project / ".readyagent-hf" / ("npm-" + key) / "node_modules"

    def extract(self, *args):
        return subprocess.run([sys.executable, RUNTIME / "prepare.py", self.out, COMPONENT, *args],
                              capture_output=True, text=True)

    def fixture(self, version):
        folder = self.modules / "gsap"
        (folder / "dist").mkdir(parents=True)
        (folder / "package.json").write_text(json.dumps({"name": "gsap", "version": version}))
        (folder / "dist/gsap.min.js").write_text("/* offline test fixture */")

    def test_missing_root_never_leaves_incomplete_output(self):
        result = self.extract()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("External resources", result.stderr)
        self.assertFalse(self.out.exists())

    def test_version_mismatch_fails_closed(self):
        self.fixture("3.14.1")
        self.assertNotEqual(self.extract("--npm-root", self.modules).returncode, 0)
        self.assertFalse(self.out.exists())

    def test_project_cache_and_no_overwrite(self):
        self.fixture("3.14.2")
        result = self.extract()
        self.assertEqual(result.returncode, 0, result.stderr)
        entry = next(self.out.rglob(COMPONENT + ".html"))
        html = entry.read_text(encoding="utf-8")
        self.assertNotIn("cdn.jsdelivr.net", html)
        self.assertIn("./_local/gsap/dist/gsap.min.js", html)
        self.assertTrue((entry.parent / "_local/gsap/dist/gsap.min.js").is_file())
        self.assertNotEqual(self.extract().returncode, 0)
        self.assertEqual(html, entry.read_text(encoding="utf-8"))

    def test_download_hosts_and_integrity(self):
        lock = json.loads((RUNTIME / "package-lock.json").read_text())
        for name, package in lock["packages"].items():
            if name:
                self.assertTrue(package["resolved"].startswith("https://registry.npmmirror.com/"), name)
                self.assertTrue(package["integrity"].startswith("sha512-"), name)
        for row in json.loads((RUNTIME / "asr.json").read_text()):
            self.assertTrue(row["url"].startswith("https://file.zbwork.cn/readyagent/skills/runtime/"))
            self.assertEqual(len(row["sha256"]), 64)


if __name__ == "__main__":
    unittest.main()
