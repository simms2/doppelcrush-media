"""Render an HTML page with CSS animations to an MP4, frame by frame.

usage: python3 render.py page.html out.mp4 seconds
Every CSS animation is paused and stepped to each frame's time, so the
result is exact whatever the machine speed.
"""
import asyncio, os, subprocess, sys
from playwright.async_api import async_playwright

FPS = 30


async def main(html, out, seconds):
    frames = int(round(seconds * FPS))
    tmp = out[:-4] + ".part.mp4"
    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-",
         "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-r", str(FPS),
         "-movflags", "+faststart", tmp],
        stdin=subprocess.PIPE,
    )
    async with async_playwright() as p:
        b = await p.chromium.launch(channel="chrome", args=["--no-sandbox"])
        pg = await b.new_page(viewport={"width": 1080, "height": 1920})
        await pg.goto("file://" + os.path.abspath(html))
        await pg.evaluate("document.fonts.ready")
        await pg.wait_for_timeout(300)
        await pg.evaluate("document.getAnimations().forEach(a => a.pause())")
        for i in range(frames):
            t = i * 1000 / FPS
            await pg.evaluate(f"document.getAnimations().forEach(a => a.currentTime = {t})")
            ff.stdin.write(await pg.screenshot(type="jpeg", quality=92))
        await b.close()
    ff.stdin.close()
    if ff.wait() != 0:
        sys.exit("ffmpeg failed")
    os.replace(tmp, out)


asyncio.run(main(sys.argv[1], sys.argv[2], float(sys.argv[3])))
