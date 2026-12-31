"""Check kieu.json: all 3,254 lines, no gaps, and every note matches the verse in order."""

# Browsers cache cloud.js for ten minutes, so its address carries a version. Without it a new page can meet an old file.
import hashlib, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
v = hashlib.sha256((root / 'cloud.js').read_bytes()).hexdigest()[:8]
if f"import('./cloud.js?v={v}')" not in (root / 'index.html').read_text(encoding='utf-8'):
    raise SystemExit(f"index.html must import './cloud.js?v={v}' (cloud.js has changed)")
print('OK: cloud.js version')

import json
from pathlib import Path

secs = json.loads((Path(__file__).parent.parent / "kieu.json").read_text(encoding="utf-8"))
errors, line = [], 1
for s in secs:
    if s["s"] != line:
        errors.append(f"passage starts at line {s['s']}, expected {line}")
    if not (s["tv"] and s["sv"]):
        errors.append(f"passage {s['s']} lacks a title or summary")
    for c in s["c"]:
        if c["n"] != line:
            errors.append(f"line {c['n']}, expected {line}")
        if not (c["a"] and c["b"] and c["v"]):
            errors.append(f"line {c['n']} lacks verse or paraphrase")
        verse, last = [c["a"].lower(), c["b"].lower()], (-1, -1)
        for term, meaning in c["g"]:
            pos = next(((i, v.find(term.lower())) for i, v in enumerate(verse) if term.lower() in v), None)
            if pos is None or not meaning:
                errors.append(f"line {c['n']}: note '{term}' is empty or does not match the verse")
            elif pos < last:
                errors.append(f"line {c['n']}: note '{term}' is out of order")
            else:
                last = pos
        line += 2
    if s["e"] != line - 1:
        errors.append(f"passage {s['s']} ends at the wrong line")
if line != 3255:
    errors.append(f"{line - 1} lines, expected 3254")
print("\n".join(errors) or "OK: 3254 lines")
raise SystemExit(bool(errors))
