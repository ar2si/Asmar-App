import json
import re
from pathlib import Path

DATASET_PATH = Path("src/data/poems-dataset.json")
CONTENT_PATH = Path("src/data/content.js")
OUTPUT_PATH = Path("src/data/poems-dataset.json")

# قلّلي أو زيدي الرقم حسب الحجم المطلوب (مثلاً 15000 أو 20000)
TARGET_COUNT = 15000


def normalize_ar(text: str) -> str:
    text = str(text or "")
    text = re.sub(r"[\u064B-\u065F\u0670]", "", text)
    text = re.sub(r"[إأآا]", "ا", text)
    text = text.replace("ى", "ي").replace("ة", "ه")
    return re.sub(r"\s+", " ", text).strip()


def extract_referenced_titles(content_js_text: str) -> set[str]:
    titles = set()
    for match in re.findall(r'title\s*:\s*["\']([^"\']+)["\']', content_js_text):
        norm = normalize_ar(match)
        if norm:
            titles.add(norm)
    return titles


def main():
    if not DATASET_PATH.exists():
        print(f"لم يتم العثور على {DATASET_PATH}")
        return

    poems = json.loads(DATASET_PATH.read_text(encoding="utf-8"))
    if not isinstance(poems, list):
        print("تنسيق poems-dataset.json ليس قائمة (list).")
        return

    content_titles = (
        extract_referenced_titles(CONTENT_PATH.read_text(encoding="utf-8"))
        if CONTENT_PATH.exists()
        else set()
    )

    kept = []
    remaining = []

    for poem in poems:
        norm_title = normalize_ar(poem.get("title", ""))
        is_referenced = any(
            norm_title and (t == norm_title or (len(t) >= 4 and len(norm_title) >= 4 and (t in norm_title or norm_title in t)))
            for t in content_titles
        )
        if is_referenced:
            kept.append(poem)
        else:
            remaining.append(poem)

    limit = max(len(kept), min(TARGET_COUNT, len(poems)))
    needed_from_rest = max(0, limit - len(kept))
    final_poems = kept + remaining[:needed_from_rest]

    OUTPUT_PATH.write_text(
        json.dumps(final_poems, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )

    size_mb = OUTPUT_PATH.stat().st_size / (1024 * 1024)
    print(f"القصائد المحفوظة من content.js: {len(kept)}")
    print(f"إجمالي القصائد بعد التصغير: {len(final_poems)}")
    print(f"الحجم الجديد للملف: {size_mb:.2f} MB")


if __name__ == "__main__":
    main()