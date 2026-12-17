#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
همگام‌سازی قسمت‌های مجموعهٔ «ماجراجویی روبو و هوش مصنوعی» از کانال عمومی تلگرام
@ai_training_iran با فایل data/episodes.json و تصاویر assets/episodes/.

فقط پست‌هایی وارد اپ می‌شوند که:
  - مربوط به مجموعهٔ «ماجراجویی روبو» باشند (نام مجموعه یا روبو + چالش/هوش مصنوعی)
  - شمارهٔ قسمت (۱ تا ۲۰) در آن‌ها مشخص باشد
درس‌های اصلی و خبرهای کانال (بدون شمارهٔ قسمت روبو) نادیده گرفته می‌شوند.
"""
import argparse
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
    s = fragment or ""
    s = re.sub(r"(?i)<br\s*/?>", "\n", s)
    s = re.sub(r"(?i)</p\s*>", "\n\n", s)
    s = re.sub(r"(?i)</div\s*>", "\n", s)
    s = re.sub(r"<[^>]+>", "", s)
    s = html.unescape(s)
    s = s.replace("\u200b", "").replace("\xa0", " ")
    lines = [re.sub(r"[ \t]+", " ", line).strip() for line in s.splitlines()]
    # collapse more than one empty line
    out = []
    blank = False
    for line in lines:
        if line == "":
            if not blank and out:
                out.append("")
            blank = True
        else:
            out.append(line)
            blank = False
    return "\n".join(out).strip()


def parse_telegram_html(page):
    posts = []
    parts = re.split(r'data-post="' + CHANNEL + r'/', page)
    for chunk in parts[1:]:
        m = re.match(r"(\d+)", chunk)
        if not m:
            continue
        post_id = int(m.group(1))
        # متن پست
        text = ""
        tm = re.search(r'<div class="[^"]*tgme_widget_message_text[^"]*"[^>]*>(.*?)</div>', chunk, re.S)
        if tm:
            text = strip_html(tm.group(1))
        # اولین عکس پست
        image = None
        im = re.search(r"background-image\s*:\s*url\(['\"]?([^'\")]+)['\"]?\)", chunk)
        if im:
            image = html.unescape(im.group(1))
        else:
            im2 = re.search(r'<a class="[^"]*tgme_widget_message_photo_wrap[^"]*"[^>]*>.*?<img[^>]+src="([^"]+)"', chunk, re.S)
            if im2:
                image = html.unescape(im2.group(1))
        posts.append({"id": post_id, "text": text, "image": image})
    # حذف تکراری‌ها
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
        image = None
        im = re.search(r'<img[^>]+src="([^"]+)"', desc)
        if im:
            image = html.unescape(im.group(1))
        text = strip_html(desc)
        posts.append({"id": post_id, "text": text, "image": image})
    posts.sort(key=lambda p: p["id"])
    return posts


def fetch_posts():
    """اول از پیش‌نمایش عمومی t.me (چند صفحه)، در صورت خطا از خوراک RSS."""
    posts = {}
    try:
        before = None
        for _ in range(6):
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


def is_series_post(text):
    if not text or "روبو" not in text:
        return False
    number = find_episode_number(text)
    if not number:
        return False
    strong = ("ماجراجویی روبو" in text) or ("ماجراجوییِ روبو" in text) or ("#ماجراجویی_روبو" in text)
    if strong:
        return True
    # اگر عنوان مجموعه به شکل دیگری نوشته شده باشد: روبو + چالش/هوش مصنوعی + شمارهٔ قسمت
    return ("چالش" in text) and ("هوش مصنوعی" in text or "آموزش" in text)


def clean_heading(line):
    return re.sub(r"^[\W_]+", "", line, flags=re.UNICODE).strip()


def text_to_sections(lines):
    sections = []
    heading = ""
    buffer = []

    def flush():
        nonlocal heading, buffer
        text = " ".join(x.strip() for x in buffer if x.strip()).strip()
        if text or heading:
            sections.append({"heading": heading, "text": text})
        heading = ""
        buffer = []

    for raw in lines:
        line = raw.strip()
        if not line:
            if buffer or heading:
                flush()
            continue
        is_short = len(line) <= 72
        looks_heading = is_short and (line.endswith(":") or line.endswith("：") or re.match(r"^[^\w\s]{1,3}\s*\S", line))
        if looks_heading and (not buffer):
            heading = line
        elif looks_heading and buffer and len(buffer) > 0 and len(" ".join(buffer)) > 80:
            flush()
            heading = line
        else:
            buffer.append(line)
    flush()
    if not sections:
        sections = [{"heading": "", "text": " ".join(x.strip() for x in lines if x.strip())}]
    return [s for s in sections if s["text"] or s["heading"]]


def split_challenge(text):
    """جدا کردن بخش چالش و دو سطح از متن پست (در صورت وجود)."""
    lines = text.splitlines()
    challenge_idx = None
    for i, line in enumerate(lines):
        if "چالش" in line and (challenge_idx is None or i > challenge_idx):
            challenge_idx = i
    if challenge_idx is None:
        return text.splitlines(), None

    body_lines = lines[:challenge_idx]
    ch_lines = lines[challenge_idx:]
    l1_idx = None
    l2_idx = None
    for i, line in enumerate(ch_lines):
        n = normalize_digits(line)
        if l1_idx is None and (re.search(r"سطح\s*(?:اول|1)", n) or re.search(r"10\s*تا\s*12", n)):
            l1_idx = i
        if l2_idx is None and (re.search(r"سطح\s*(?:دوم|2)", n) or re.search(r"13\s*تا\s*15", n)):
            l2_idx = i
    if l1_idx is None and l2_idx is None:
        return body_lines, None
    if l1_idx is not None and l2_idx is not None and l1_idx > l2_idx:
        l1_idx, l2_idx = l2_idx, l1_idx

    def extract(start, end):
        block = ch_lines[start:end]
        if not block:
            return {"prompt": "", "steps": [], "hint": ""}
        # خط اول معمولاً عنوان سطح است
        first = normalize_digits(block[0])
        if re.search(r"سطح\s*(?:اول|دوم|1|2)", first) or re.search(r"10\s*تا\s*12|13\s*تا\s*15", first):
            block = block[1:]
        block = [re.sub(r"^[\s\-•*]+", "", b).strip() for b in block if b.strip()]
        if not block:
            return {"prompt": "", "steps": [], "hint": ""}
        return {"prompt": block[0], "steps": block[1:], "hint": ""}

    if l1_idx is not None:
        end1 = l2_idx if (l2_idx is not None and l2_idx > l1_idx) else len(ch_lines)
        level1 = extract(l1_idx, end1)
    else:
        level1 = {"prompt": " ".join(ch_lines[1:]).strip(), "steps": [], "hint": ""}
    if l2_idx is not None:
        level2 = extract(l2_idx, len(ch_lines))
    else:
        level2 = dict(level1)
    return body_lines, {"level1": level1, "level2": level2}


def download_image(url, number):
    if not url:
        return None
    try:
        data = fetch(url, timeout=45)
        if len(data) < 1000:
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
        os.makedirs(EP_DIR, exist_ok=True)
        filename = "ep%02d%s" % (number, ext)
        with open(os.path.join(EP_DIR, filename), "wb") as f:
            f.write(data)
        return "assets/episodes/" + filename
    except Exception as error:
        print("image download failed for ep", number, error, file=sys.stderr)
        return None


def build_episode(number, post, existing):
    text = post["text"]
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    raw_title = lines[0] if lines else ""
    title = clean_heading(raw_title) or ("قسمت %d — ماجراجویی روبو" % number)
    if len(title) > 95:
        title = title[:92].rstrip() + "…"
    summary = ""
    if len(lines) > 1:
        candidate = clean_heading(lines[1])
        if candidate and not candidate.endswith(":") and len(candidate) <= 180:
            summary = candidate
    if not summary:
        summary = existing.get("summary") or ("قسمت %d از مجموعهٔ ماجراجویی روبو و هوش مصنوعی" % number)

    # حذف عنوان و خط خلاصه از متن برای بدنه
    rest_lines = lines[1:]
    if rest_lines and clean_heading(rest_lines[0]) == summary:
        rest_lines = rest_lines[1:]
    body_lines, challenge = split_challenge("\n".join(rest_lines))
    sections = text_to_sections(body_lines)

    if not challenge:
        challenge = {
            "level1": {
                "prompt": "چالش امروز: یک کار خلاقانه با آموخته‌های این قسمت انجام بده و نتیجه‌اش را برای یک دوست یا بزرگ‌تر تعریف کن.",
                "steps": [],
                "hint": "",
            },
            "level2": {
                "prompt": "چالش امروز: با آموخته‌های این قسمت یک پروژهٔ کوچک بساز و مراحل انجامش را توضیح بده.",
                "steps": [],
                "hint": "",
            },
        }

    def make_level(level, data):
        prompt = (data.get("prompt") or "").strip()
        if not prompt:
            prompt = "چالش این قسمت را با کمک متن درس انجام بده."
        return {
            "level": level,
            "label": LEVEL_LABELS[level],
            "title": "چالش سطح ۱" if level == 1 else "چالش سطح ۲",
            "prompt": prompt,
            "steps": [s for s in data.get("steps", []) if s],
            "hint": data.get("hint", "") or "",
        }

    image = download_image(post.get("image"), number) if not DRY_RUN else (existing.get("image") or "assets/episodes/ep%02d.webp" % number)

    episode = {
        "id": "ep%02d" % number,
        "number": number,
        "title": title,
        "summary": summary,
        "minutes": existing.get("minutes") or max(3, min(8, round(len(text) / 450) + 2)),
        "image": image or existing.get("image") or "assets/episodes/ep%02d.webp" % number,
        "imageAlt": existing.get("imageAlt") or ("تصویر قسمت %d ماجراجویی روبو" % number),
        "intro": existing.get("intro") or summary,
        "sections": sections,
        "didYouKnow": existing.get("didYouKnow") or "",
        "challenge": {
            "level1": make_level(1, challenge["level1"]),
            "level2": make_level(2, challenge["level2"]),
        },
        "source": "telegram",
        "telegramMessageId": post["id"],
    }
    return episode


def main():
    global DRY_RUN
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true", help="فقط تشخیص پست‌ها بدون تغییر فایل‌ها")
    parser.add_argument("--source-file", help="استفاده از یک فایل HTML/RSS محلی به‌جای شبکه (برای تست)")
    args = parser.parse_args()
    DRY_RUN = args.dry_run

    with open(DATA_FILE, encoding="utf-8") as f:
        data = json.load(f)
    episodes = {ep["id"]: ep for ep in data.get("episodes", [])}

    if args.source_file:
        content = open(args.source_file, encoding="utf-8", errors="replace").read()
        posts = parse_rss(content) if content.lstrip().startswith("<?xml") or "<rss" in content[:500] else parse_telegram_html(content)
        print("loaded local source:", len(posts), "posts")
    else:
        posts = fetch_posts()

    changed = False
    found = []
    for post in posts:
        text = post.get("text") or ""
        if not is_series_post(text):
            continue
        number = find_episode_number(text)
        if not number:
            continue
        ep_id = "ep%02d" % number
        existing = episodes.get(ep_id, {})
        old_id = existing.get("telegramMessageId")
        if old_id == post["id"] and not args.source_file:
            continue
        episode = build_episode(number, post, existing)
        found.append((number, post["id"], episode["title"]))
        if args.dry_run:
            continue
        episodes[ep_id] = episode
        changed = True

    print("matched series posts:", len(found))
    for number, post_id, title in found:
        print("  ep%02d <- message %s | %s" % (number, post_id, title))

    if args.dry_run:
        return

    if not changed:
        print("no episode changes")
        return

    data["episodes"] = [episodes[key] for key in sorted(episodes.keys())]
    data["updatedAt"] = __import__("datetime").datetime.now(__import__("datetime").timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    data["source"] = "telegram-sync"
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print("updated", DATA_FILE)


if __name__ == "__main__":
    main()
