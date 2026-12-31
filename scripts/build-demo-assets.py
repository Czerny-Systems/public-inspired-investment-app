#!/usr/bin/env python3
# =============================================================================
# Purpose: build shareable demo assets from the REAL browser captures made by
# scripts/capture-screenshots.mjs. Nothing here generates app imagery: phone
# frames, headlines and captions are composited AROUND unaltered captures
# (resized/re-encoded only), and every asset labels the data as simulated.
#
# Outputs:
#   docs/screenshots/phone-*.svg / desktop-*.svg  base64-embedded wrappers so
#       screenshots survive text-only pushes and render on GitHub
#   docs/screenshots/hero-phones.svg + .png       3 captures in phone frames
#   docs/demo/demo.svg                            animated looping tour
#   docs/demo/demo.mp4                            same tour as video (ffmpeg)
# Usage: python3 scripts/build-demo-assets.py   (after capture-screenshots)
# =============================================================================

# -----------------------------------------------------------------------------
# Imports
# -----------------------------------------------------------------------------
import base64          # embed captures inside SVG text
import glob            # locate a Chromium binary for hero PNG rendering
import io              # in-memory JPEG encoding
import os              # paths / environment
import subprocess      # ffmpeg + chromium subprocesses
import sys             # exit codes
from PIL import Image, ImageDraw, ImageFilter, ImageFont  # compositing

# -----------------------------------------------------------------------------
# Constants
# -----------------------------------------------------------------------------
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # repo root
SHOTS = os.path.join(ROOT, "docs", "screenshots")   # capture input/output dir
DEMO = os.path.join(ROOT, "docs", "demo")           # demo output dir
PHONE_SCREENS = ["home", "portfolio", "asset", "discover", "watchlist",
                 "learn", "community", "profile"]  # captured phone routes
DESKTOP_SCREENS = ["home", "portfolio", "discover"]  # captured desktop routes
DEMO_FLOW = [  # animated tour order with on-screen captions
    ("home", "Home", "Simulated portfolio at a glance"),
    ("portfolio", "Portfolio", "Holdings, allocation and practice cash"),
    ("asset", "Asset detail", "NOVA candles, clearly fictional"),
    ("discover", "Discover", "Browse simulated companies and funds"),
    ("watchlist", "Watchlists", "Track practice ideas before trading"),
]
SIMULATED_LABEL = "Simulated data · no real money"  # honesty label everywhere
FONT_STACK = "-apple-system,'Segoe UI',Roboto,'DejaVu Sans',sans-serif"
FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REGULAR = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

# -----------------------------------------------------------------------------
# Core Logic: image encoding helpers
# -----------------------------------------------------------------------------
def embedded_jpeg(png_path, width, quality=78):
    """Resize a real capture and return (base64 JPEG, height) for SVG embedding."""
    image = Image.open(png_path).convert("RGB")            # captures are opaque
    height = round(image.height * width / image.width)     # keep aspect ratio
    image = image.resize((width, height), Image.LANCZOS)   # quality downscale
    buffer = io.BytesIO()                                  # encode in memory
    image.save(buffer, "JPEG", quality=quality, optimize=True)
    return base64.b64encode(buffer.getvalue()).decode(), height

def write_svg_wrappers():
    """One self-contained SVG per PNG capture (text-pushable, GitHub-safe)."""
    for prefix, screens, width in (("phone", PHONE_SCREENS, 780),
                                   ("desktop", DESKTOP_SCREENS, 1200)):
        for slug in screens:
            png = os.path.join(SHOTS, f"{prefix}-{slug}.png")
            data, height = embedded_jpeg(png, width)       # phone stays 780 wide
            svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
                   f'viewBox="0 0 {width} {height}" role="img">'
                   f"<title>Northstar Invest {prefix} {slug} — real app capture, {SIMULATED_LABEL}</title>"
                   f'<image width="{width}" height="{height}" href="data:image/jpeg;base64,{data}"/></svg>')
            out = os.path.join(SHOTS, f"{prefix}-{slug}.svg")
            open(out, "w").write(svg)                      # write wrapper
            print(f"{os.path.relpath(out, ROOT)}  {len(svg)//1024} KB")

# -----------------------------------------------------------------------------
# Core Logic: SVG phone frame around a real capture
# -----------------------------------------------------------------------------
def phone_frame(x, y, width, slug, uid, rotate=0, embed_width=520):
    """SVG group: bezel, side buttons, dynamic island, status bar, capture."""
    bezel = width * 0.035                                  # frame thickness
    screen_w = width - 2 * bezel                           # visible screen width
    status_h = screen_w * 0.095                            # status-bar strip
    image_h = screen_w * 844 / 390                         # capture aspect 390x844
    bottom_h = screen_w * 0.045                            # home-indicator strip
    screen_h = status_h + image_h + bottom_h               # total screen height
    height = screen_h + 2 * bezel                          # total frame height
    data, _ = embedded_jpeg(os.path.join(SHOTS, f"phone-{slug}.png"), embed_width, 75)
    sx, sy = x + bezel, y + bezel                          # screen origin
    island_w, island_h = screen_w * 0.30, status_h * 0.62  # dynamic island size
    cx, cy = x + width / 2, y + height / 2                 # rotation centre
    parts = [f'<g transform="rotate({rotate} {cx} {cy})">']
    # Soft drop shadow + side buttons (volume left, power right).
    parts.append(f'<rect x="{x+6}" y="{y+18}" width="{width}" height="{height}" rx="{width*0.14}" fill="#000" opacity="0.65" filter="url(#blur)"/>')
    for by, bh in ((0.20, 0.055), (0.275, 0.085), (0.375, 0.085)):
        parts.append(f'<rect x="{x-3}" y="{y+height*by}" width="4" height="{height*bh}" rx="2" fill="#2a2f3a"/>')
    parts.append(f'<rect x="{x+width-1}" y="{y+height*0.26}" width="4" height="{height*0.11}" rx="2" fill="#2a2f3a"/>')
    # Bezel with a subtle metal edge, then the clipped screen.
    parts.append(f'<rect x="{x}" y="{y}" width="{width}" height="{height}" rx="{width*0.14}" fill="#0b0d12" stroke="#3a4152" stroke-width="2"/>')
    parts.append(f'<clipPath id="clip{uid}"><rect x="{sx}" y="{sy}" width="{screen_w}" height="{screen_h}" rx="{width*0.115}"/></clipPath>')
    parts.append(f'<g clip-path="url(#clip{uid})"><rect x="{sx}" y="{sy}" width="{screen_w}" height="{screen_h}" fill="#000"/>')
    parts.append(f'<image x="{sx}" y="{sy+status_h}" width="{screen_w}" height="{image_h}" href="data:image/jpeg;base64,{data}"/>')
    # Liquid-glass reflection sweep across the screen.
    parts.append(f'<polygon points="{sx},{sy+screen_h} {sx+screen_w*0.55},{sy} {sx+screen_w*0.85},{sy} {sx+screen_w*0.30},{sy+screen_h}" fill="#fff" opacity="0.05"/>')
    parts.append("</g>")
    # Status bar: time, dynamic island, signal bars, battery.
    fs = status_h * 0.52
    parts.append(f'<text x="{sx+screen_w*0.09}" y="{sy+status_h*0.68}" font-family="{FONT_STACK}" font-size="{fs}" font-weight="600" fill="#fff">9:41</text>')
    parts.append(f'<rect x="{cx-island_w/2}" y="{sy+(status_h-island_h)/2}" width="{island_w}" height="{island_h}" rx="{island_h/2}" fill="#000" stroke="#39415a"/>')
    bx = sx + screen_w * 0.86                              # battery x position
    for i in range(4):                                     # signal bars
        bh = status_h * (0.18 + i * 0.11)
        parts.append(f'<rect x="{sx+screen_w*0.72+i*screen_w*0.028}" y="{sy+status_h*0.72-bh}" width="{screen_w*0.016}" height="{bh}" rx="1" fill="#fff"/>')
    parts.append(f'<rect x="{bx}" y="{sy+status_h*0.30}" width="{screen_w*0.075}" height="{status_h*0.42}" rx="3" fill="none" stroke="#ffffff88"/>')
    parts.append(f'<rect x="{bx+2}" y="{sy+status_h*0.30+2}" width="{screen_w*0.075*0.75}" height="{status_h*0.42-4}" rx="2" fill="#fff"/>')
    # Home indicator.
    parts.append(f'<rect x="{cx-screen_w*0.16}" y="{sy+screen_h-bottom_h*0.62}" width="{screen_w*0.32}" height="{max(3,bottom_h*0.22)}" rx="3" fill="#ffffffcc"/>')
    parts.append("</g>")
    return "".join(parts), height

def backdrop(width, height):
    """Black liquid-glass backdrop with aurora glow (shared defs + shapes)."""
    return f'''<defs>
<radialGradient id="auroraA"><stop offset="0%" stop-color="#22d3ee" stop-opacity=".55"/><stop offset="100%" stop-color="#22d3ee" stop-opacity="0"/></radialGradient>
<radialGradient id="auroraB"><stop offset="0%" stop-color="#8b5cf6" stop-opacity=".55"/><stop offset="100%" stop-color="#8b5cf6" stop-opacity="0"/></radialGradient>
<radialGradient id="auroraC"><stop offset="0%" stop-color="#34d399" stop-opacity=".40"/><stop offset="100%" stop-color="#34d399" stop-opacity="0"/></radialGradient>
<linearGradient id="titleGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7dd3fc"/><stop offset=".55" stop-color="#c4b5fd"/><stop offset="1" stop-color="#6ee7b7"/></linearGradient>
<filter id="blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="18"/></filter>
</defs>
<rect width="{width}" height="{height}" fill="#030408"/>
<ellipse cx="{width*0.22}" cy="{height*0.30}" rx="{width*0.42}" ry="{height*0.42}" fill="url(#auroraA)"/>
<ellipse cx="{width*0.80}" cy="{height*0.24}" rx="{width*0.40}" ry="{height*0.40}" fill="url(#auroraB)"/>
<ellipse cx="{width*0.55}" cy="{height*0.95}" rx="{width*0.48}" ry="{height*0.38}" fill="url(#auroraC)"/>
<rect width="{width}" height="{height}" fill="#000" opacity="0.25"/>'''

def headline(width, title_y, title_size):
    """Product name, tagline and the simulated-data pill, centred."""
    pill_w, pill_h = 475, 44
    return f'''
<text x="{width/2}" y="{title_y}" text-anchor="middle" font-family="{FONT_STACK}" font-size="{title_size}" font-weight="800" fill="url(#titleGrad)">Northstar Invest</text>
<text x="{width/2}" y="{title_y+title_size*0.62}" text-anchor="middle" font-family="{FONT_STACK}" font-size="{title_size*0.34}" fill="#cbd5e1">Practice investing in black liquid glass</text>
<g><rect x="{width/2-pill_w/2}" y="{title_y+title_size*0.85}" width="{pill_w}" height="{pill_h}" rx="{pill_h/2}" fill="#f59e0b22" stroke="#f59e0b"/>
<text x="{width/2}" y="{title_y+title_size*0.85+pill_h*0.66}" text-anchor="middle" font-family="{FONT_STACK}" font-size="24" font-weight="700" fill="#fbbf24">{SIMULATED_LABEL}</text></g>'''

# -----------------------------------------------------------------------------
# Core Logic: hero composite (SVG + PNG rendered from that SVG)
# -----------------------------------------------------------------------------
def build_hero():
    width, height = 1680, 1060
    left, _ = phone_frame(320, 310, 300, "portfolio", "L", rotate=-5)
    right, _ = phone_frame(1060, 310, 300, "asset", "R", rotate=5)
    centre, _ = phone_frame(670, 262, 340, "home", "C", rotate=0)
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img">'
           f"<title>Northstar Invest — real app captures composited into phone frames. {SIMULATED_LABEL}.</title>"
           + backdrop(width, height) + headline(width, 96, 84)
           + left + right + centre
           + f'<text x="{width/2}" y="{height-22}" text-anchor="middle" font-family="{FONT_STACK}" font-size="20" fill="#94a3b8">Real captures of the running app, composited into phone frames · {SIMULATED_LABEL}</text></svg>')
    out = os.path.join(SHOTS, "hero-phones.svg")
    open(out, "w").write(svg)
    print(f"{os.path.relpath(out, ROOT)}  {len(svg)//1024} KB")
    render_svg_png(out, os.path.join(SHOTS, "hero-phones.png"), width, height)

def find_chrome():
    """Chromium for SVG->PNG: env override, Playwright cache, then PATH names."""
    env = os.environ.get("CHROME_PATH")
    if env and os.path.exists(env):
        return env
    home = os.path.expanduser("~")
    candidates = (glob.glob(f"{home}/.cache/ms-playwright/chromium-*/chrome-linux64/chrome")
                  + ["/usr/bin/chromium", "/usr/bin/google-chrome", "/opt/meta-chromium/chrome"])
    return next((c for c in candidates if os.path.exists(c)), None)

def render_svg_png(svg_path, png_path, width, height):
    """Render an SVG to PNG with headless Chromium (exact-size screenshot)."""
    chrome = find_chrome()
    if not chrome:
        print("WARNING: no Chromium found; hero PNG skipped", file=sys.stderr)
        return
    subprocess.run([chrome, "--headless=new", "--disable-gpu", "--no-sandbox",
                    "--hide-scrollbars", f"--window-size={width},{height}",
                    f"--screenshot={png_path}", f"file://{svg_path}"],
                   check=True, capture_output=True)
    print(f"{os.path.relpath(png_path, ROOT)}  {os.path.getsize(png_path)//1024} KB")

# -----------------------------------------------------------------------------
# Core Logic: animated demo.svg (CSS crossfade/slide, loops, no JavaScript)
# -----------------------------------------------------------------------------
def build_demo_svg():
    width, height = 960, 1180
    step_seconds, total = 3, 3 * len(DEMO_FLOW)            # 3s per screen, 15s loop
    css = [f".screen{{opacity:0;animation:cycle {total}s ease-in-out infinite}}",
           ".d0{opacity:1}",  # static fallback: first screen shows if animation is unsupported
           "@keyframes cycle{0%{opacity:0;transform:translateX(46px)}"
           "4%{opacity:1;transform:translateX(0)}20%{opacity:1;transform:translateX(0)}"
           "24%{opacity:0;transform:translateX(-46px)}100%{opacity:0;transform:translateX(-46px)}}"]
    groups = []
    for index, (slug, title, caption) in enumerate(DEMO_FLOW):
        css.append(f".d{index}{{animation-delay:{index*step_seconds}s}}")
        frame, _ = phone_frame(290, 168, 380, slug, f"D{index}", embed_width=500)
        dots = "".join(  # progress dots, current one lit via the same cycle
            f'<circle cx="{width/2+(i-2)*34}" cy="1120" r="7" fill="{"#7dd3fc" if i==index else "#334155"}"/>'
            for i in range(len(DEMO_FLOW)))
        groups.append(
            f'<g class="screen d{index}">{frame}'
            f'<text x="{width/2}" y="1048" text-anchor="middle" font-family="{FONT_STACK}" font-size="38" font-weight="800" fill="#f8fafc">{title}</text>'
            f'<text x="{width/2}" y="1086" text-anchor="middle" font-family="{FONT_STACK}" font-size="23" fill="#cbd5e1">{caption}</text>'
            f"{dots}</g>")
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img">'
           f"<title>Northstar Invest animated demo — real app captures in a phone frame. {SIMULATED_LABEL}.</title>"
           f"<style>{''.join(css)}</style>"
           + backdrop(width, height) + headline(width, 78, 58)
           + "".join(groups)
           + f'<text x="{width/2}" y="{height-26}" text-anchor="middle" font-family="{FONT_STACK}" font-size="19" fill="#94a3b8">Real captures of the running app · {SIMULATED_LABEL}</text></svg>')
    out = os.path.join(DEMO, "demo.svg")
    open(out, "w").write(svg)
    print(f"{os.path.relpath(out, ROOT)}  {len(svg)//1024} KB")

# -----------------------------------------------------------------------------
# Core Logic: demo.mp4 (PIL scenes piped to ffmpeg, crossfades + captions)
# -----------------------------------------------------------------------------
def pil_scene(slug, title, caption, size=(720, 1280)):
    """One video scene: aurora backdrop, phone frame, capture, caption."""
    width, height = size
    scene = Image.new("RGB", size, (3, 4, 8))
    glow = Image.new("RGB", size, (0, 0, 0))
    glow_draw = ImageDraw.Draw(glow)
    for box, colour in (((-260, 60, 460, 700), (10, 70, 90)),      # cyan aurora
                        ((300, -80, 980, 560), (55, 35, 110)),     # violet aurora
                        ((60, 820, 760, 1420), (8, 70, 45))):      # green aurora
        glow_draw.ellipse(box, fill=colour)
    scene = Image.blend(scene, Image.blend(scene, glow.filter(ImageFilter.GaussianBlur(120)), 0.9), 0.85)
    draw = ImageDraw.Draw(scene, "RGBA")
    bold = lambda s: ImageFont.truetype(FONT_BOLD, s)
    regular = lambda s: ImageFont.truetype(FONT_REGULAR, s)
    draw.text((width/2, 56), "Northstar Invest", font=bold(52), fill=(226, 240, 255), anchor="ma")
    draw.rounded_rectangle((width/2-215, 128, width/2+215, 172), 22,
                           fill=(245, 158, 11, 34), outline=(245, 158, 11), width=2)
    draw.text((width/2, 138), SIMULATED_LABEL, font=bold(23), fill=(251, 191, 36), anchor="ma")
    # Phone frame: shadow, bezel, status strip with island, capture, indicator.
    phone_w, phone_x, phone_y = 388, (width-388)//2, 196
    bezel = 13
    screen_w = phone_w - 2 * bezel
    status_h, image_h, bottom_h = 38, round(screen_w * 844 / 390), 20
    phone_h = 2 * bezel + status_h + image_h + bottom_h
    shadow = Image.new("RGBA", size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle(
        (phone_x+4, phone_y+22, phone_x+phone_w+4, phone_y+phone_h+22), 58, fill=(0, 0, 0, 190))
    scene.paste(Image.alpha_composite(scene.convert("RGBA"),
                                      shadow.filter(ImageFilter.GaussianBlur(22))).convert("RGB"), (0, 0))
    draw = ImageDraw.Draw(scene, "RGBA")
    for by, bh in ((0.20, 46), (0.275, 72), (0.375, 72)):  # volume buttons
        draw.rounded_rectangle((phone_x-4, phone_y+phone_h*by, phone_x, phone_y+phone_h*by+bh), 2, fill=(42, 47, 58))
    draw.rounded_rectangle((phone_x+phone_w, phone_y+phone_h*0.26,
                            phone_x+phone_w+4, phone_y+phone_h*0.26+92), 2, fill=(42, 47, 58))
    draw.rounded_rectangle((phone_x, phone_y, phone_x+phone_w, phone_y+phone_h), 58,
                           fill=(11, 13, 18), outline=(58, 65, 82), width=2)
    capture = Image.open(os.path.join(SHOTS, f"phone-{slug}.png")).convert("RGB")
    capture = capture.resize((screen_w, image_h), Image.LANCZOS)
    mask = Image.new("L", (screen_w, status_h+image_h+bottom_h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, screen_w, status_h+image_h+bottom_h), 46, fill=255)
    screen = Image.new("RGB", (screen_w, status_h+image_h+bottom_h), (0, 0, 0))
    screen.paste(capture, (0, status_h))
    scene.paste(screen, (phone_x+bezel, phone_y+bezel), mask)
    draw = ImageDraw.Draw(scene, "RGBA")
    sx, sy = phone_x + bezel, phone_y + bezel
    draw.text((sx+34, sy+7), "9:41", font=bold(20), fill=(255, 255, 255))
    draw.rounded_rectangle((width/2-62, sy+7, width/2+62, sy+31), 12, fill=(0, 0, 0), outline=(28, 32, 41))
    for i in range(4):                                     # signal bars
        bh = 6 + i * 4
        draw.rectangle((sx+screen_w-96+i*11, sy+27-bh, sx+screen_w-90+i*11, sy+27), fill=(255, 255, 255))
    draw.rounded_rectangle((sx+screen_w-44, sy+11, sx+screen_w-14, sy+26), 4, outline=(255, 255, 255, 160), width=2)
    draw.rectangle((sx+screen_w-41, sy+14, sx+screen_w-24, sy+23), fill=(255, 255, 255))
    draw.rounded_rectangle((width/2-62, phone_y+phone_h-24, width/2+62, phone_y+phone_h-18), 3, fill=(255, 255, 255, 205))
    # Caption block under the phone.
    caption_y = phone_y + phone_h + 34
    draw.text((width/2, caption_y), title, font=bold(40), fill=(248, 250, 252), anchor="ma")
    draw.text((width/2, caption_y+52), caption, font=regular(23), fill=(203, 213, 225), anchor="ma")
    draw.text((width/2, height-44), f"Real captures of the running app · {SIMULATED_LABEL}",
              font=regular(18), fill=(148, 163, 184), anchor="ma")
    return scene

def build_demo_mp4():
    """12s tour: 5 scenes, 2.4s each, 0.5s crossfades, 30fps H.264."""
    fps, hold, fade = 30, 2.4, 0.5
    scenes = [pil_scene(slug, title, caption) for slug, title, caption in DEMO_FLOW]
    out = os.path.join(DEMO, "demo.mp4")
    ffmpeg = subprocess.Popen(
        ["ffmpeg", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "720x1280",
         "-r", str(fps), "-i", "-", "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p",
         "-crf", "20", "-movflags", "+faststart", out],
        stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    frames_per_scene = round(hold * fps)
    fade_frames = round(fade * fps)
    for index, scene in enumerate(scenes):
        following = scenes[(index + 1) % len(scenes)]      # loop back to home
        for frame in range(frames_per_scene):
            if frame >= frames_per_scene - fade_frames:    # crossfade tail
                alpha = (frame - (frames_per_scene - fade_frames) + 1) / fade_frames
                image = Image.blend(scene, following, alpha)
            else:
                image = scene
            ffmpeg.stdin.write(image.tobytes())            # pipe raw frame
    ffmpeg.stdin.close()
    if ffmpeg.wait() != 0:
        raise RuntimeError("ffmpeg failed building demo.mp4")
    print(f"{os.path.relpath(out, ROOT)}  {os.path.getsize(out)//1024} KB")

# -----------------------------------------------------------------------------
# Exports / entry point
# -----------------------------------------------------------------------------
def main():
    missing = [f"{p}-{s}.png" for p, ss in (("phone", PHONE_SCREENS), ("desktop", DESKTOP_SCREENS))
               for s in ss if not os.path.exists(os.path.join(SHOTS, f"{p}-{s}.png"))]
    if missing:
        sys.exit(f"Missing captures {missing}; run scripts/capture-screenshots.mjs first.")
    os.makedirs(DEMO, exist_ok=True)
    write_svg_wrappers()   # text-pushable screenshot wrappers
    build_hero()           # hero-phones.svg + .png
    build_demo_svg()       # animated demo.svg
    build_demo_mp4()       # demo.mp4

if __name__ == "__main__":
    main()
