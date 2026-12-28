import re
import json
from pathlib import Path

source = Path.home() / "Novel_UTF8.txt"
output = Path("chapters.json")

text = source.read_text(encoding="utf-8-sig")

pattern = re.compile(
    r'(?m)^[ \t]*第[零〇一二三四五六七八九十百千0-9]+章[^\r\n]*'
)

matches = list(pattern.finditer(text))
chapters = []

for i, match in enumerate(matches):
    start = match.start()
    end = matches[i + 1].start() if i + 1 < len(matches) else len(text)

    chapters.append({
        "id": i + 1,
        "title": match.group().strip(),
        "start": start,
        "end": end
    })

data = {
    "totalChapters": len(chapters),
    "source": "Novel_UTF8.txt",
    "chapters": chapters
}

output.write_text(
    json.dumps(data, ensure_ascii=False, indent=2),
    encoding="utf-8"
)

print("Chapter Index তৈরি হয়েছে!")
print("মোট অধ্যায়:", len(chapters))
print("Output:", output.resolve())
