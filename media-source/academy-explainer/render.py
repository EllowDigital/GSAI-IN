"""Render the 30-second academy explainer from this folder.

Needs Python 3, Playwright with Chromium (pip install playwright &&
playwright install chromium) and ffmpeg on PATH.

    python3 render.py            # full video -> public/assets/videos/academy-explainer.mp4
    python3 render.py 0,450,899  # only these frames, into a temporary folder
"""
import subprocess
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

here = Path(__file__).resolve().parent
frames = Path(tempfile.mkdtemp(prefix="academy-explainer-"))
output = here.parents[1] / "public/assets/videos/academy-explainer.mp4"
wanted = [int(n) for n in sys.argv[1].split(",")] if len(sys.argv) > 1 else range(900)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=__import__("shutil").which("chromium") or None, args=["--allow-file-access-from-files"])
    page = browser.new_page(viewport={"width": 1920, "height": 1080})
    page.on("pageerror", lambda e: print("page error:", e))
    page.goto((here / "index.html").as_uri())
    page.evaluate("window.ready")
    for f in wanted:
        page.evaluate(f"draw({f})")
        page.screenshot(path=str(frames / f"{f:04d}.png"))
    browser.close()
print("Frames in", frames)

if len(sys.argv) == 1:
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-framerate", "30",
         "-i", str(frames / "%04d.png"), "-i", str(here / "narration.flac"),
         "-filter_complex", "[0:v]format=yuv420p[v];[1:a]apad,atrim=0:30[a]",
         "-map", "[v]", "-map", "[a]", "-frames:v", "900",
         "-c:v", "libx264", "-preset", "slow", "-crf", "25",
         "-c:a", "aac", "-b:a", "112k", "-t", "30", "-movflags", "+faststart",
         str(output)],
        check=True,
    )
    print("Saved", output)
