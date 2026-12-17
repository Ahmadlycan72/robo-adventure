# -*- coding: utf-8 -*-
"""Build Android launcher icons + splash images from the web assets."""
import os
import arabic_reshaper
from bidi.algorithm import get_display
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = r"C:\Users\Royan\robo-adventure"
RES = os.path.join(ROOT, "android", "app", "src", "main", "res")
ASSETS = os.path.join(ROOT, "assets")
TTF = os.path.join(os.environ["TEMP"], "opencode", "vazir-ttf")


def fa(text):
    return get_display(arabic_reshaper.reshape(text))


def font(name, size):
    return ImageFont.truetype(os.path.join(TTF, "Vazirmatn-" + name + ".ttf"), size)


def save_dirs():
    for d in [
        "drawable-nodpi",
        "mipmap-mdpi",
        "mipmap-hdpi",
        "mipmap-xhdpi",
        "mipmap-xxhdpi",
        "mipmap-xxxhdpi",
        "mipmap-anydpi-v26",
        "values",
        "drawable",
        "layout",
        "values-v31",
    ]:
        os.makedirs(os.path.join(RES, d), exist_ok=True)


save_dirs()

# ---------- launcher icons ----------
icon = Image.open(os.path.join(ASSETS, "icons", "icon-1024.png")).convert("RGBA")
sizes = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
for density, size in sizes.items():
    folder = os.path.join(RES, "mipmap-" + density)
    # square with rounded corners
    rounded = icon.resize((size, size), Image.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.22), fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(rounded, (0, 0), mask)
    out.save(os.path.join(folder, "ic_launcher.png"))
    # round
    mask_r = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask_r).ellipse([0, 0, size - 1, size - 1], fill=255)
    out_r = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out_r.paste(rounded, (0, 0), mask_r)
    out_r.save(os.path.join(folder, "ic_launcher_round.png"))
    # adaptive foreground (transparent, safe zone)
    fg_size = int(size * 108 / 48)
    fg = Image.new("RGBA", (fg_size, fg_size), (0, 0, 0, 0))
    mark = Image.open(os.path.join(ASSETS, "robo-mark.webp")).convert("RGBA")
    content = int(fg_size * 0.66)
    mark_r = mark.resize((content, content), Image.LANCZOS)
    fg.alpha_composite(mark_r, ((fg_size - content) // 2, int((fg_size - content) * 0.46)))
    fg.save(os.path.join(folder, "ic_launcher_foreground.png"))

# ---------- splash icon (Android 12+) ----------
mark = Image.open(os.path.join(ASSETS, "robo-mark.webp")).convert("RGBA")
splash_icon = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
m = mark.resize((420, 420), Image.LANCZOS)
splash_icon.alpha_composite(m, (46, 40))
splash_icon.save(os.path.join(RES, "drawable-nodpi", "splash_icon.png"))

# ---------- splash logo (dark background + Robo + Persian title) ----------
W, H = 900, 820
canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
# soft glow behind robot
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
gd.ellipse([W // 2 - 230, 40, W // 2 + 230, 500], fill=(39, 224, 208, 60))
gd.ellipse([W // 2 - 170, 100, W // 2 + 170, 440], fill=(123, 77, 255, 80))
glow = glow.filter(ImageFilter.GaussianBlur(45))
canvas.alpha_composite(glow)

robo = mark.resize((330, 330), Image.LANCZOS)
canvas.alpha_composite(robo, ((W - 330) // 2, 36))

draw = ImageDraw.Draw(canvas)
title = fa("ماجراجویی روبو")
sub = fa("هوش مصنوعی برای نوجوانان")
f_title = font("ExtraBold", 84)
f_sub = font("Bold", 38)

# glow + text for title
tb = draw.textbbox((0, 0), title, font=f_title)
tw = tb[2] - tb[0]
tx = (W - tw) // 2
ty = 410
shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
sd = ImageDraw.Draw(shadow)
sd.text((tx, ty + 4), title, font=f_title, fill=(255, 209, 92, 200))
shadow = shadow.filter(ImageFilter.GaussianBlur(10))
canvas.alpha_composite(shadow)
draw = ImageDraw.Draw(canvas)
draw.text((tx, ty), title, font=f_title, fill=(255, 236, 170, 255))
# thin gold line
draw.rounded_rectangle([W // 2 - 90, ty + 118, W // 2 + 90, ty + 124], radius=3, fill=(39, 224, 208, 230))
sb = draw.textbbox((0, 0), sub, font=f_sub)
sw = sb[2] - sb[0]
draw.text(((W - sw) // 2, ty + 146), sub, font=f_sub, fill=(159, 247, 239, 255))

canvas.save(os.path.join(RES, "drawable-nodpi", "splash_logo.png"))
print("android assets generated")
