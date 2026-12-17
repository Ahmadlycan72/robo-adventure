# -*- coding: utf-8 -*-
"""Build Android launcher icons + splash images from assets/robo-mark.webp (new cinematic mark)."""
import os
import arabic_reshaper
from bidi.algorithm import get_display
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "android", "app", "src", "main", "res")
ASSETS = os.path.join(ROOT, "assets")
TTF = os.path.join(os.environ.get("TEMP", "/tmp"), "opencode", "vazir-ttf")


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


def rounded_tile(img, radius_ratio=0.23):
    size = img.size
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, size[0] - 1, size[1] - 1], radius=int(size[0] * radius_ratio), fill=255
    )
    out = Image.new("RGBA", size, (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


def circular(img):
    size = img.size
    mask = Image.new("L", size, 0)
    ImageDraw.Draw(mask).ellipse([0, 0, size[0] - 1, size[1] - 1], fill=255)
    out = Image.new("RGBA", size, (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


save_dirs()

# ---------- load new cinematic mark ----------
mark = Image.open(os.path.join(ASSETS, "robo-mark.webp")).convert("RGBA")
mw, mh = mark.size
# robo-mark has white outer corners; crop slightly inside them for adaptive foreground
inset = int(round(mw * 0.065))
cropped = mark.crop((inset, inset, mw - inset, mh - inset))

# ---------- launcher icons ----------
sizes = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
for density, size in sizes.items():
    folder = os.path.join(RES, "mipmap-" + density)
    # legacy rounded-square icon (mask removes the white corners of the source image)
    rounded = rounded_tile(mark.resize((size, size), Image.LANCZOS), 0.23)
    rounded.save(os.path.join(folder, "ic_launcher.png"))
    # round icon
    round_icon = circular(mark.resize((size, size), Image.LANCZOS))
    round_icon.save(os.path.join(folder, "ic_launcher_round.png"))
    # adaptive foreground: transparent canvas with cropped mark centered (background layer is dark navy)
    fg_size = int(round(size * 108 / 48))
    fg = Image.new("RGBA", (fg_size, fg_size), (0, 0, 0, 0))
    content = int(fg_size * 0.9)
    tile = cropped.resize((content, content), Image.LANCZOS)
    fg.alpha_composite(tile, ((fg_size - content) // 2, (fg_size - content) // 2))
    fg.save(os.path.join(folder, "ic_launcher_foreground.png"))

# ---------- splash icon (Android 12+) ----------
splash_icon = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
glow = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
gd.ellipse([46, 46, 466, 466], fill=(39, 224, 208, 90))
gd.ellipse([96, 96, 416, 416], fill=(123, 77, 255, 110))
glow = glow.filter(ImageFilter.GaussianBlur(30))
splash_icon.alpha_composite(glow)
tile_icon = rounded_tile(mark.resize((400, 400), Image.LANCZOS), 0.23)
splash_icon.alpha_composite(tile_icon, ((512 - 400) // 2, (512 - 400) // 2))
splash_icon.save(os.path.join(RES, "drawable-nodpi", "splash_icon.png"))

# ---------- splash logo (dark background + new Robo mark + Persian title) ----------
W, H = 900, 840
canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
gd.ellipse([W // 2 - 250, 10, W // 2 + 250, 470], fill=(39, 224, 208, 60))
gd.ellipse([W // 2 - 190, 70, W // 2 + 190, 430], fill=(123, 77, 255, 95))
glow = glow.filter(ImageFilter.GaussianBlur(45))
canvas.alpha_composite(glow)

tile_size = 340
tile = rounded_tile(mark.resize((tile_size, tile_size), Image.LANCZOS), 0.23)
canvas.alpha_composite(tile, ((W - tile_size) // 2, 26))

draw = ImageDraw.Draw(canvas)
title = fa("ماجراجویی روبو")
sub = fa("هوش مصنوعی برای نوجوانان")
f_title = font("ExtraBold", 84)
f_sub = font("Bold", 38)

tb = draw.textbbox((0, 0), title, font=f_title)
tw = tb[2] - tb[0]
tx = (W - tw) // 2
ty = 408
shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
sd = ImageDraw.Draw(shadow)
sd.text((tx, ty + 4), title, font=f_title, fill=(255, 209, 92, 200))
shadow = shadow.filter(ImageFilter.GaussianBlur(10))
canvas.alpha_composite(shadow)
draw = ImageDraw.Draw(canvas)
draw.text((tx, ty), title, font=f_title, fill=(255, 236, 170, 255))
draw.rounded_rectangle([W // 2 - 90, ty + 118, W // 2 + 90, ty + 124], radius=3, fill=(39, 224, 208, 230))
sb = draw.textbbox((0, 0), sub, font=f_sub)
sw = sb[2] - sb[0]
draw.text(((W - sw) // 2, ty + 146), sub, font=f_sub, fill=(159, 247, 239, 255))

canvas.save(os.path.join(RES, "drawable-nodpi", "splash_logo.png"))
print("android assets generated from assets/robo-mark.webp")
