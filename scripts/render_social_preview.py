#!/usr/bin/env python3
"""Render docs/assets/social-preview.svg to public/social-preview.png (1280x640).

gen_visuals.py rewrites the SVG on every sync, but link previews (og:image) need a
PNG. This rasterizes the SVG with headless Chrome and writes the PNG only after
checking that Chrome produced a 1280x640 image, so a failed render never replaces
the previous file.

usage: python3 scripts/render_social_preview.py [--chrome PATH]
Chrome is found from --chrome, $CHROME_BIN, PATH, or the usual install locations.
"""
from __future__ import annotations

import argparse
import os
import shutil
import struct
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SVG = ROOT / "docs" / "assets" / "social-preview.svg"
PNG = ROOT / "public" / "social-preview.png"
WIDTH, HEIGHT = 1280, 640

CHROME_NAMES = ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "chrome")
CHROME_PATHS = (
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
)


def find_chrome(explicit: str | None) -> str:
    for candidate in (explicit, os.environ.get("CHROME_BIN")):
        if candidate:
            return candidate
    for name in CHROME_NAMES:
        found = shutil.which(name)
        if found:
            return found
    for path in CHROME_PATHS:
        if Path(path).is_file():
            return path
    raise SystemExit("render_social_preview: Chrome not found; pass --chrome or set CHROME_BIN")


def png_size(path: Path) -> tuple[int, int]:
    head = path.read_bytes()[:24]
    if len(head) < 24 or head[:8] != b"\x89PNG\r\n\x1a\n" or head[12:16] != b"IHDR":
        raise ValueError(f"{path} is not a PNG")
    return struct.unpack(">II", head[16:24])


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--chrome", help="path to a Chrome or Chromium binary")
    args = parser.parse_args()

    if not SVG.is_file():
        raise SystemExit(f"render_social_preview: missing {SVG.relative_to(ROOT)}; run gen_visuals.py first")
    chrome = find_chrome(args.chrome)

    with tempfile.TemporaryDirectory(prefix="social-preview-") as tmp:
        out = Path(tmp) / "social-preview.png"
        cmd = [
            chrome,
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            "--force-device-scale-factor=1",
            f"--user-data-dir={Path(tmp) / 'profile'}",
            f"--window-size={WIDTH},{HEIGHT}",
            f"--screenshot={out}",
        ]
        if sys.platform.startswith("linux"):
            # Ubuntu 24.04 runners block the unprivileged user namespaces Chrome's sandbox needs.
            # The input is our own generated SVG, never fetched content.
            cmd.append("--no-sandbox")
        cmd.append(SVG.as_uri())
        try:
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
        except (OSError, subprocess.TimeoutExpired) as exc:
            raise SystemExit(f"render_social_preview: could not run {chrome}: {exc}") from None
        if result.returncode != 0 or not out.is_file():
            sys.stderr.write(result.stderr[-2000:])
            raise SystemExit(f"render_social_preview: Chrome exited {result.returncode} without a screenshot")

        size = png_size(out)
        if size != (WIDTH, HEIGHT):
            raise SystemExit(f"render_social_preview: expected {WIDTH}x{HEIGHT}, got {size[0]}x{size[1]}")
        shutil.copyfile(out, PNG)

    print(f"rendered {PNG.relative_to(ROOT).as_posix()} ({WIDTH}x{HEIGHT}, {PNG.stat().st_size:,} bytes) with {chrome}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
