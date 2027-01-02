"""Writes clip-2.mp4 and clip-3.mp4: the real admission form, filled in time
with voice-2.flac and voice-3.flac.

Needs the app running (npm run dev), Playwright, Pillow and ffmpeg.
Nothing is ever submitted, and every write to the database is blocked.
"""
import asyncio, io, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.async_api import async_playwright, expect

HERE = Path(__file__).resolve().parent
URL = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080") + "/enroll"
W, H, FPS, CENTRE = 1280, 720, 24, 300  # CENTRE: where the active field sits
STUDENT, PARENT = "Sample Student", "Sample Parent"


async def capture():
    shots, pos = {}, {}
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(
            viewport={"width": 640, "height": 2200}, device_scale_factor=2)

        async def guard(route):
            if route.request.method in ("POST", "PUT", "PATCH", "DELETE"):
                await route.abort()
            else:
                await route.continue_()
        await ctx.route("**/*", guard)
        page = await ctx.new_page()
        await page.goto(URL)
        await page.get_by_role("button", name="Expand all sections").click()
        await expect(page.locator("#enroll-program")).to_be_enabled(timeout=20000)
        # Full-width form, without the page's own header or dev notices.
        await page.evaluate("""() => {
          const form = document.querySelector('#admission-form');
          for (let n = form; n !== document.body; n = n.parentElement)
            for (const s of n.parentElement.children)
              if (s !== n && !['SCRIPT','STYLE'].includes(s.tagName)) s.style.visibility = 'hidden';
        }""")
        await page.add_style_tag(content="*{transition:none!important;animation:none!important;caret-color:transparent!important}")
        card = page.locator("#admission-form .gs-card").first
        box = await card.bounding_box()

        async def snap(name):
            shots[name] = Image.open(io.BytesIO(await card.screenshot())).convert("RGB")

        async def choose(field, option):
            await page.locator(f"#enroll-{field}").click()
            await page.get_by_role("option", name=option, exact=True).click()
            await expect(page.locator(f"#enroll-{field}")).to_have_text(option)

        async def type_name(field, text):
            el = page.locator(f"#enroll-{field}")
            for i in range(len(text) + 1):
                await el.fill(text[:i])
                await el.focus()
                await snap(f"{field}{i}")

        for key in ("studentName", "aadharNumber", "parentName", "parentEmail", "parentPhone", "program"):
            b = await page.locator(f"#enroll-{key}").bounding_box()
            pos[key] = b["y"] - box["y"] + b["height"] / 2
        b = await page.get_by_role("button", name="Submit application").bounding_box()
        pos["submit"] = b["y"] - box["y"] + b["height"] / 2

        await snap("empty")
        await type_name("studentName", STUDENT)
        await choose("age", "10 yrs"); await snap("age")
        await choose("gender", "Female"); await snap("gender")
        await page.locator("#enroll-aadharNumber").focus(); await snap("aadhaar")
        await type_name("parentName", PARENT)
        await page.locator("#enroll-parentPhone").focus(); await snap("phone")
        await page.locator("#enroll-parentEmail").focus(); await snap("email")
        await page.locator("#enroll-program").focus(); await snap("program")
        await choose("program", "Karate"); await snap("karate")
        await page.get_by_role("button", name="Submit application").hover(); await snap("submit")
        await browser.close()
    return shots, pos


def ease(x):
    x = min(1, max(0, x))
    return x * x * (3 - 2 * x)


def film(n, length, states, camera, shots, tap=None):
    """states: (time, shot). camera: (start, end, y in form pixels)."""
    shade = Image.new("L", (1, H))
    for y in range(H):
        shade.putpixel((0, y), int(255 * ease((y - 450) / 140)))
    shade = shade.resize((W, H)); dark = Image.new("RGB", (W, H), (18, 18, 18))
    ff = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
         "-r", str(FPS), "-i", "-", "-i", str(HERE / f"voice-{n}.flac"), "-af", "apad", "-t", str(length),
         "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k",
         str(HERE / f"clip-{n}.mp4")], stdin=subprocess.PIPE)
    for f in range(round(length * FPS)):
        t = f / FPS
        shot = shots[[s for at, s in states if at <= t][-1]]
        y = camera[0][2]
        for a, b, to in camera[1:]:
            y += (to - y) * ease((t - a) / (b - a))
        top = y - CENTRE
        frame = Image.new("RGB", (W, H), (18, 18, 18))
        im = shot.transform((shot.width, H), Image.AFFINE, (1, 0, 0, 0, 1, top), Image.BICUBIC, fillcolor=(18, 18, 18))
        frame.paste(im, ((W - shot.width) // 2, 0))
        if tap and t >= tap:
            r = 20 + 50 * ease((t - tap) / 0.45); a = int(150 * (1 - ease((t - tap) / 0.45)))
            layer = Image.new("RGBA", (W, H)); ImageDraw.Draw(layer).ellipse((W/2-r, CENTRE-r, W/2+r, CENTRE+r), fill=(255, 255, 255, a))
            frame.paste(layer, (0, 0), layer)
        frame.paste(dark, (0, 0), shade)
        ff.stdin.write(frame.tobytes())
    ff.stdin.close()
    assert ff.wait() == 0
    print("Saved", HERE / f"clip-{n}.mp4")


shots, pos = asyncio.run(capture())
px = lambda key: pos[key] * 2
typed = lambda field, text, start, end: [
    (start + (end - start) * i / len(text), f"{field}{i}") for i in range(len(text) + 1)]
film(2, 7.2,
     [(0, "empty")] + typed("studentName", STUDENT, 0.6, 1.7) + [(1.9, "age"), (2.3, "gender"), (3.3, "aadhaar")]
     + typed("parentName", PARENT, 5.1, 6.2),
     [(0, 0, px("studentName") + 40), (2.6, 3.3, px("aadharNumber")), (4.6, 5.2, px("parentName"))], shots)
mid = (px("parentEmail") + px("parentPhone")) / 2
film(3, 5.8,
     [(0, f"parentName{len(PARENT)}"), (0.45, "phone"), (2.05, "email"), (3.15, "program"), (3.7, "karate"), (4.5, "submit")],
     [(0, 0, mid), (2.65, 3.2, px("program")), (4.1, 4.6, px("submit"))], shots, tap=4.75)
