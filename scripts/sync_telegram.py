#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
همگام‌سازی قسمت‌های واقعی مجموعهٔ «ماجراجویی روبو و هوش مصنوعی» از کانال عمومی
تلگرام @ai_training_iran با فایل data/episodes.json و تصاویر assets/episodes/.

قواعد مهم:
  - فقط پست‌هایی وارد می‌شوند که مربوط به مجموعهٔ روبو باشند و شمارهٔ قسمت ۱ تا ۲۰ داشته باشند.
  - درس‌های اصلی، خبرهای کانال و هر پست بدون نشانه‌های مجموعهٔ روبو نادیده گرفته می‌شوند.
  - متن پست عیناً (با خطوط و ایموجی‌ها) ذخیره و در اپ نمایش داده می‌شود؛ هیچ متنی ساخته نمی‌شود.
  - همهٔ عکس‌های همان پست دانلود و در assets/episodes/ ذخیره می‌شوند.
  - اگر عکس‌ها دانلود نشوند یا پست معتبر نباشد، قسمت تغییر نمی‌کند تا محتوای ناقص وارد اپ نشود.
  - دادهٔ آزمایشی در data/episodes.test.json است و این اسکریپت هرگز آن را نمی‌خواند.
"""
import argparse
import datetime
import hashlib
import html
import json
import os
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET

CHANNEL = "ai_training_iran"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_FILE = os.path.join(ROOT, "data", "episodes.json")
EP_DIR = os.path.join(ROOT, "assets", "episodes")
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36"

WORD_NUMS = {
    "اول": 1, "نخست": 1, "یکم": 1, "دوم": 2, "سوم": 3, "چهارم": 4, "پنجم": 5,
    "ششم": 6, "هفتم": 7, "هشتم": 8, "نهم": 9, "دهم": 10, "یازدهم": 11,
    "دوازدهم": 12, "سیزدهم": 13, "چهاردهم": 14, "پانزدهم": 15, "شانزدهم": 16,
    "هفدهم": 17, "هجدهم": 18, "نوزدهم": 19, "بیستم": 20,
}
LEVEL_LABELS = {1: "۱۰ تا ۱۲ سال", 2: "۱۳ تا ۱۵ سال"}
STRONG_MARKERS = ("ماجراجویی روبو", "ماجراجوییِ روبو", "#ماجراجویی_روبو", "#ماجراجویی_روبُو")
ADULT_BLOCK = re.compile(r"درس شماره|کاربرد فارسی امروز|ترفند امروز|آنتروپیک|رپلیت|کلاد|مینی‌مکس|دیپ‌سیک|مدل\s+DeepSeek")

DRY_RUN = False
DATA_PATH = DATA_FILE
EPISODES_DIR = EP_DIR


def fetch(url, timeout=30):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def normalize_digits(text):
    return (
        text.replace("۰", "0").replace("۱", "1").replace("۲", "2").replace("۳", "3").replace("۴", "4")
        .replace("۵", "5").replace("۶", "6").replace("۷", "7").replace("۸", "8").replace("۹", "9")
        .replace("٠", "0").replace("١", "1").replace("٢", "2").replace("٣", "3").replace("٤", "4")
        .replace("٥", "5").replace("٦", "6").replace("٧", "7").replace("٨", "8").replace("٩", "9")
    )


def strip_html(fragment):
    """تبدیل HTML تلگرام به متن ساده با حفظ خطوط و ایموجی‌ها (بدون بازنویسی متن)."""
    s = fragment or ""
    s = re.sub(r"(?i)<br\s*/?>", "\n", s)
    s = re.sub(r"(?i)</p\s*>", "\n", s)
    s = re.sub(r"(?i)</div\s*>", "\n", s)
    s = re.sub(r"<[^>]+>", "", s)
    s = html.unescape(s)
    s = s.replace("\xa0", " ").replace("\r\n", "\n").replace("\r", "\n")
    lines = [line.rstrip() for line in s.split("\n")]
    while lines and not lines[0].strip():
        lines.pop(0)
    while lines and not lines[-1].strip():
        lines.pop()
    return "\n".join(lines)


def parse_telegram_html(page):
    posts = []
    parts = re.split(r'data-post="' + CHANNEL + r'/', page)
    for chunk in parts[1:]:
        m = re.match(r"(\d+)", chunk)
        if not m:
            continue
        post_id = int(m.group(1))
        text = ""
        tm = re.search(r'<div class="[^"]*tgme_widget_message_text[^"]*"[^>]*>(.*?)</div>', chunk, re.S)
        if tm:
            text = strip_html(tm.group(1))
        images = []
        for im in re.finditer(r"background-image\s*:\s*url\(['\"]?([^'\")]+)['\"]?\)", chunk):
            url = html.unescape(im.group(1))
            if url not in images:
                images.append(url)
        for im in re.finditer(r'<a class="[^"]*tgme_widget_message_photo_wrap[^"]*"[^>]*>.*?<img[^>]+src="([^"]+)"', chunk, re.S):
            url = html.unescape(im.group(1))
            if url not in images:
                images.append(url)
        dm = re.search(r'<time[^>]+datetime="([^"]+)"', chunk)
        date = dm.group(1) if dm else ""
        posts.append({"id": post_id, "text": text, "images": images, "date": date})
    unique = {}
    for post in posts:
        unique[post["id"]] = post
    return [unique[key] for key in sorted(unique)]


def parse_rss(content):
    root = ET.fromstring(content)
    posts = []
    for item in root.findall(".//item"):
        link = (item.findtext("link") or "").strip()
        m = re.search(r"/(\d+)(?:\?|$)", link)
        if not m:
            continue
        post_id = int(m.group(1))
        desc = item.findtext("description") or ""
        images = []
        for im in re.finditer(r'<img[^>]+src="([^"]+)"', desc):
            url = html.unescape(im.group(1))
            if url not in images:
                images.append(url)
        text = strip_html(desc)
        posts.append({"id": post_id, "text": text, "images": images, "date": (item.findtext("pubDate") or "").strip()})
    posts.sort(key=lambda p: p["id"])
    return posts


def fetch_posts():
    """اول از پیش‌نمایش عمومی t.me (چند صفحه)، در صورت خطا از خوراک RSS."""
    posts = {}
    try:
        before = None
        for _ in range(8):
            url = "https://t.me/s/" + CHANNEL + ("?before=" + str(before) if before else "")
            page = fetch(url).decode("utf-8", "replace")
            batch = parse_telegram_html(page)
            if not batch:
                break
            new_count = 0
            for post in batch:
                if post["id"] not in posts:
                    posts[post["id"]] = post
                    new_count += 1
            oldest = min(p["id"] for p in batch)
            if new_count == 0 or oldest <= 1 or (before is not None and oldest >= before):
                break
            before = oldest
        if posts:
            print("fetched from t.me:", len(posts), "posts")
            return [posts[k] for k in sorted(posts)]
    except Exception as error:
        print("t.me fetch failed:", error, file=sys.stderr)

    for feed in (
        "https://rsshub.rssforever.com/telegram/channel/" + CHANNEL,
        "https://tg.i-c-a.su/rss/" + CHANNEL,
    ):
        try:
            content = fetch(feed).decode("utf-8", "replace")
            batch = parse_rss(content)
            if batch:
                print("fetched from RSS:", feed, len(batch), "posts")
                return batch
        except Exception as error:
            print("RSS fetch failed:", feed, error, file=sys.stderr)
    return []


def find_episode_number(text):
    t = normalize_digits(text)
    words = "|".join(WORD_NUMS.keys())
    patterns = [
        r"قسمت\s*(?:شمارهٔ?\s*|#\s*)?([0-9]{1,2}|" + words + r")\b",
        r"#قسمت[_\-]?([0-9]{1,2})\b",
        r"#ماجراجویی_روبو[_\-]?([0-9]{1,2})\b",
    ]
    for pattern in patterns:
        m = re.search(pattern, t)
        if not m:
            continue
        token = m.group(1)
        number = WORD_NUMS.get(token)
        if number is None:
            try:
                number = int(token)
            except ValueError:
                continue
        if 1 <= number <= 20:
            return number
    return None


def has_both_levels(text):
    n = normalize_digits(text)
    l1 = bool(re.search(r"سطح\s*(?:اول|1)\b", n) or re.search(r"10\s*تا\s*12", n))
    l2 = bool(re.search(r"سطح\s*(?:دوم|2)\b", n) or re.search(r"13\s*تا\s*15", n))
    return l1 and l2


def is_series_post(text):
    """فقط پست‌های واقعی مجموعهٔ روبو؛ درس‌ها و خبرها رد می‌شوند."""
    if not text or "روبو" not in text:
        return False
    number = find_episode_number(text)
    if not number:
        return False
    strong = any(marker in text for marker in STRONG_MARKERS)
    if strong:
        return True
    # اگر عنوان مجموعه به شکل دیگری نوشته شده باشد:
    if ADULT_BLOCK.search(text):
        return False
    return has_both_levels(text) and "چالش" in text and ("هوش مصنوعی" in text or "آموزش" in text)


def strip_level_header(line):
    """حذف فقط عنوان سطح از ابتدای خط (مثل «سطح اول — ۱۰ تا ۱۲ سال:») و نگه‌داشتن متن اصلی."""
    t = line.strip()
    if not t:
        return ""
    m = re.match(r"^(.{0,60}?)[:：]\s*(.*)$", t)
    if m and re.search(r"سطح|تا\s*(?:۱۲|۱۵|12|15)", normalize_digits(m.group(1))):
        return m.group(2).strip()
    if len(t) <= 55 and re.search(
        r"سطح\s*(?:اول|دوم|۱|۲|1|2)|(?:۱۰|10)\s*تا\s*(?:۱۲|12)|(?:۱۳|13)\s*تا\s*(?:۱۵|15)",
        normalize_digits(t),
    ) and not re.search(r"[.!؟?]", t):
        return ""
    t2 = re.sub(
        r"^[\s\W_]*(?:سطح\s*(?:اول|دوم|۱|۲|1|2))\s*(?:[\(\[]?\s*(?:برای\s*)?(?:۱۰|10)\s*تا\s*(?:۱۲|12)\s*سال\s*[\)\]]?)?\s*[:\-–—|]*\s*",
        "",
        t,
    )
    return t2.strip()


def parse_challenge(lines):
    """جدا کردن دو سطح چالش از خطوط پست. اگر هر دو سطح پیدا نشوند None برمی‌گردد."""
    challenge_idx = None
    for i, line in enumerate(lines):
        if "چالش امروز" in line:
            challenge_idx = i
            break
    if challenge_idx is None:
        for i, line in enumerate(lines):
            if "چالش" in line and i > len(lines) // 3:
                challenge_idx = i
                break
    if challenge_idx is None:
        return None, None

    ch_lines = lines[challenge_idx:]
    l1_idx = None
    l2_idx = None
    for i, line in enumerate(ch_lines):
        n = normalize_digits(line)
        if l1_idx is None and (re.search(r"سطح\s*(?:اول|1)\b", n) or re.search(r"10\s*تا\s*12", n)):
            l1_idx = i
        if l2_idx is None and (re.search(r"سطح\s*(?:دوم|2)\b", n) or re.search(r"13\s*تا\s*15", n)):
            l2_idx = i
    if l1_idx is None or l2_idx is None or l1_idx == l2_idx:
        return None, None
    if l1_idx > l2_idx:
        l1_idx, l2_idx = l2_idx, l1_idx

    def extract(start, end):
        block = ch_lines[start:end]
        cleaned = []
        for line in block:
            value = strip_level_header(line)
            if value:
                cleaned.append(value)
        # حذف خطوط خالی ابتدا و انتها
        while cleaned and not cleaned[0].strip():
            cleaned.pop(0)
        while cleaned and not cleaned[-1].strip():
            cleaned.pop()
        return "\n".join(cleaned).strip()

    text1 = extract(l1_idx, l2_idx)
    text2 = extract(l2_idx, len(ch_lines))
    if not text1 or not text2:
        return None, None
    challenge = {
        "level1": {
            "level": 1, "label": LEVEL_LABELS[1], "title": "چالش سطح ۱",
            "prompt": text1, "steps": [], "hint": "",
        },
        "level2": {
            "level": 2, "label": LEVEL_LABELS[2], "title": "چالش سطح ۲",
            "prompt": text2, "steps": [], "hint": "",
        },
    }
    return challenge, challenge_idx


def download_images(urls, number):
    """دانلود همهٔ عکس‌های پست؛ اگر هر کدام ناموفق باشد None (قسمت وارد نمی‌شود)."""
    if not urls:
        return None
    blobs = []
    for url in urls:
        try:
            data = fetch(url, timeout=45)
            if len(data) < 500:
                return None
            ext = ".jpg"
            low = url.lower()
            if ".png" in low:
                ext = ".png"
            elif ".webp" in low:
                ext = ".webp"
            if data[:8] == b"\x89PNG\r\n\x1a\n":
                ext = ".png"
            elif data[:4] == b"RIFF" and data[8:12] == b"WEBP":
                ext = ".webp"
            blobs.append((ext, data))
        except Exception as error:
            print("image download failed for ep", number, ":", error, file=sys.stderr)
            return None
    return blobs


def save_images(blobs, number):
    os.makedirs(EPISODES_DIR, exist_ok=True)
    # پاک کردن عکس‌های قبلی همین قسمت (فقط فایل‌های epNN)
    pattern = re.compile(r"^ep%02d(?:-\d+)?\.(?:jpg|jpeg|png|webp)$" % number, re.I)
    for name in os.listdir(EPISODES_DIR):
        if pattern.match(name):
            try:
                os.remove(os.path.join(EPISODES_DIR, name))
            except OSError:
                pass
    paths = []
    multi = len(blobs) > 1
    for index, (ext, data) in enumerate(blobs, start=1):
        filename = ("ep%02d-%d%s" % (number, index, ext)) if multi else ("ep%02d%s" % (number, ext))
        with open(os.path.join(EPISODES_DIR, filename), "wb") as f:
            f.write(data)
        paths.append("assets/episodes/" + filename)
    return paths


def build_episode(number, post, image_paths):
    text = post["text"].replace("\r\n", "\n").replace("\r", "\n").strip()
    lines = text.split("\n")
    first_idx = next((i for i, line in enumerate(lines) if line.strip()), None)
    if first_idx is None:
        return None
    title = lines[first_idx].strip()
    if len(title) > 140:
        title = title[:139].rstrip() + "…"
    rest = lines[first_idx + 1:]

    challenge, challenge_idx = parse_challenge(rest)
    if challenge_idx is not None:
        body_lines = rest[:challenge_idx]
    else:
        body_lines = rest
    while body_lines and not body_lines[0].strip():
        body_lines.pop(0)
    while body_lines and not body_lines[-1].strip():
        body_lines.pop()
    body_text = "\n".join(body_lines).strip()
    if not body_text:
        body_text = text

    summary = ""
    for line in body_lines:
        cleaned = line.strip()
        if cleaned:
            summary = cleaned if len(cleaned) <= 150 else cleaned[:149].rstrip() + "…"
            break

    raw_text = text
    source_hash = hashlib.sha256(
        (raw_text + "\n" + "\n".join(post.get("images") or [])).encode("utf-8")
    ).hexdigest()[:20]

    episode = {
        "id": "ep%02d" % number,
        "number": number,
        "title": title,
        "summary": summary,
        "minutes": max(3, min(10, round(len(text) / 450) + 2)),
        "image": image_paths[0],
        "images": image_paths,
        "imageAlt": "تصویر قسمت %d از کانال" % number,
        "rawText": raw_text,
        "bodyText": body_text,
        "challenge": challenge,
        "source": "telegram",
        "telegramMessageId": post["id"],
        "publishedAt": post.get("date") or "",
        "sourceHash": source_hash,
        "sample": False,
    }
    return episode


def main():
    global DRY_RUN, DATA_PATH, EPISODES_DIR
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true", help="فقط تشخیص پست‌ها بدون تغییر فایل‌ها")
    parser.add_argument("--source-file", help="استفاده از یک فایل HTML/RSS محلی به‌جای شبکه (برای تست)")
    parser.add_argument("--data-file", help="مسیر فایل داده (پیش‌فرض data/episodes.json)")
    parser.add_argument("--episodes-dir", help="مسیر پوشهٔ تصاویر (پیش‌فرض assets/episodes)")
    args = parser.parse_args()
    DRY_RUN = args.dry_run
    if args.data_file:
        DATA_PATH = args.data_file
    if args.episodes_dir:
        EPISODES_DIR = args.episodes_dir

    with open(DATA_PATH, encoding="utf-8") as f:
        data = json.load(f)
    episodes = {ep["id"]: ep for ep in data.get("episodes", [])}

    if args.source_file:
        content = open(args.source_file, encoding="utf-8", errors="replace").read()
        posts = parse_rss(content) if content.lstrip().startswith("<?xml") or "<rss" in content[:500] else parse_telegram_html(content)
        print("loaded local source:", len(posts), "posts")
    else:
        posts = fetch_posts()

    changed = False
    matched = []
    skipped = []
    for post in posts:
        text = post.get("text") or ""
        if not is_series_post(text):
            continue
        number = find_episode_number(text)
        if not number:
            continue
        ep_id = "ep%02d" % number
        existing = episodes.get(ep_id, {})
        raw_hash = hashlib.sha256(
            (text.replace("\r\n", "\n").replace("\r", "\n").strip() + "\n" + "\n".join(post.get("images") or [])).encode("utf-8")
        ).hexdigest()[:20]
        if existing.get("source") == "telegram" and existing.get("sourceHash") == raw_hash:
            continue
        matched.append((number, post["id"], post["text"].splitlines()[0].strip() if post["text"].splitlines() else ""))

        if DRY_RUN:
            continue
        blobs = download_images(post.get("images") or [], number)
        if not blobs:
            skipped.append((number, post["id"], "no/invalid image"))
            continue
        image_paths = save_images(blobs, number)
        episode = build_episode(number, post, image_paths)
        if not episode:
            skipped.append((number, post["id"], "empty text"))
            continue
        episodes[ep_id] = episode
        changed = True

    print("matched series posts:", len(matched))
    for number, post_id, title in matched:
        print("  ep%02d <- message %s | %s" % (number, post_id, title[:80]))
    for number, post_id, reason in skipped:
        print("  SKIPPED ep%02d <- message %s (%s)" % (number, post_id, reason))

    if DRY_RUN:
        return

    if not changed:
        print("no episode changes")
        return

    data["episodes"] = [episodes[key] for key in sorted(episodes.keys())]
    data["updatedAt"] = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    data["source"] = "telegram-sync"
    data["sample"] = False
    with open(DATA_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print("updated", DATA_PATH, "with", len(data["episodes"]), "episodes")


if __name__ == "__main__":
    main()
