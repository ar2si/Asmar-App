import csv
import json
import os
import re

INPUT_CSV = "Arabic_Poetry_Dataset.csv"
OUTPUT_JSON = os.path.join("src", "data", "poems-dataset.json")

DIACRITICS_RE = re.compile(r"[\u064B-\u065F\u0670]")
PUNCT_RE = re.compile(r"[،؛:.!؟«»\"()\[\]ـ]+$")


def is_clean(val):
  if val is None:
    return False
  s = str(val).strip()
  return s != "" and s.upper() != "NULL"


def extract_count(val):
  if not is_clean(val):
    return None
  m = re.search(r"(\d+)", str(val))
  return int(m.group(1)) if m else None


def extract_rhyme(tags):
  name_map = {
      "الهمزة": "ء",
      "الألف": "ا",
      "الباء": "ب",
      "التاء": "ت",
      "الثاء": "ث",
      "الجيم": "ج",
      "الحاء": "ح",
      "الخاء": "خ",
      "الدال": "د",
      "الذال": "ذ",
      "الراء": "ر",
      "الزاي": "ز",
      "السين": "س",
      "الشين": "ش",
      "الصاد": "ص",
      "الضاد": "ض",
      "الطاء": "ط",
      "الظاء": "ظ",
      "العين": "ع",
      "الغين": "غ",
      "الفاء": "ف",
      "القاف": "ق",
      "الكاف": "ك",
      "اللام": "ل",
      "الميم": "م",
      "النون": "ن",
      "الهاء": "ه",
      "الواو": "و",
      "الياء": "ي",
  }
  for t in tags:
    m = re.search(r"قافية\s+[^\s(]+\s*\(([ا-ي])\)", t)
    if m:
      return m.group(1)
    m2 = re.search(r"قافية\s+([ا-ي]+)", t)
    if m2 and m2.group(1) in name_map:
      return name_map[m2.group(1)]
  return ""


def ends_with_rhyme(word, rhyme):
  clean = DIACRITICS_RE.sub("", PUNCT_RE.sub("", word)).strip()
  if not clean or not rhyme:
    return False
  if clean.endswith(rhyme):
    return True
  for suf in ("ا", "و", "ي", "ه", "ها", "هم", "نا", "ك", "كم"):
    if clean.endswith(rhyme + suf):
      return True
  return False


def split_line_to_sadr_ajuz(line):
  raw_line = str(line or "").strip()
  cleaned = re.sub(r"\s+", " ", raw_line)
  if not cleaned:
    return {"sadr": "", "ajuz": ""}

  parts = re.split(r"\t+|\s{2,}|\s+[-–—|]+\s+", raw_line, maxsplit=1)
  if len(parts) == 2 and parts[0].strip() and parts[1].strip():
    return {
        "sadr": re.sub(r"\s+", " ", parts[0].strip()),
        "ajuz": re.sub(r"\s+", " ", parts[1].strip()),
    }

  return {"sadr": cleaned, "ajuz": ""}


def parse_poem_to_bayts(poem_text, expected_count=None, rhyme=""):
  if not is_clean(poem_text):
    return []

  raw = str(poem_text).strip()
  lines = [l.strip() for l in raw.splitlines() if l.strip()]

  if len(lines) >= 2:
    if not expected_count or abs(len(lines) - expected_count * 2) <= max(
        4, expected_count
    ):
      return [
          {
              "sadr": re.sub(r"\s+", " ", lines[i]),
              "ajuz": (
                  re.sub(r"\s+", " ", lines[i + 1])
                  if i + 1 < len(lines)
                  else ""
              ),
          }
          for i in range(0, len(lines), 2)
      ]
    return [split_line_to_sadr_ajuz(l) for l in lines]

  words = re.sub(r"\s+", " ", raw).split()
  if not words:
    return []

  bayt_lines = []
  if rhyme:
    last_idx = -1
    start = 0
    for i, w in enumerate(words):
      if (
          ends_with_rhyme(w, rhyme)
          and i >= 4
          and (last_idx == -1 or i - last_idx >= 5)
      ):
        bayt_lines.append(" ".join(words[start : i + 1]))
        start = i + 1
        last_idx = i
    if start < len(words) and bayt_lines:
      bayt_lines[-1] += " " + " ".join(words[start:])
    elif start < len(words):
      bayt_lines.append(" ".join(words[start:]))

  if len(bayt_lines) <= 1 and expected_count and expected_count > 1:
    step = max(4, round(len(words) / expected_count))
    bayt_lines = [
        " ".join(words[i : i + step]) for i in range(0, len(words), step)
    ]

  if not bayt_lines:
    bayt_lines = [" ".join(words)]

  return [split_line_to_sadr_ajuz(l) for l in bayt_lines]


def parse_tags(tags_str):
  if not is_clean(tags_str):
    return []
  return [t.strip() for t in re.split(r"[،,]+", str(tags_str)) if t.strip()]


def main():
  os.makedirs(os.path.dirname(OUTPUT_JSON), exist_ok=True)
  poems_out = []

  with open(INPUT_CSV, mode="r", encoding="utf-8-sig", newline="") as f:
    reader = csv.DictReader(f)
    for idx, row in enumerate(reader, start=1):
      poet_name = (
          row.get("poet_name", "").strip()
          if is_clean(row.get("poet_name"))
          else ""
      )
      poet_era = (
          row.get("poet_era", "").strip()
          if is_clean(row.get("poet_era"))
          else ""
      )
      poem_title = (
          row.get("poem_title", "").strip()
          if is_clean(row.get("poem_title"))
          else ""
      )
      poem_text = row.get("poem_text", "")
      tags = parse_tags(row.get("poet_tags"))
      rhyme = extract_rhyme(tags)
      expected_count = extract_count(row.get("poem_count"))

      bayts = parse_poem_to_bayts(
          poem_text, expected_count=expected_count, rhyme=rhyme
      )
      if not bayts:
        continue

      poems_out.append({
          "id": f"ds-{idx}",
          "title": poem_title or bayts[0]["sadr"][:50],
          "poet_name": poet_name,
          "poet_era": poet_era,
          "tags": tags,
          "bayts": bayts,
      })

  with open(OUTPUT_JSON, mode="w", encoding="utf-8") as out:
    json.dump(poems_out, out, ensure_ascii=False, indent=2)

  print(f"تم تحويل {len(poems_out)} قصيدة بنجاح إلى {OUTPUT_JSON}")


if __name__ == "__main__":
  main()