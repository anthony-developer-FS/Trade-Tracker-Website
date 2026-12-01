#!/usr/bin/env python3
"""Rebuild the checklist report: python3 build.py [out.html]
Reads features.json + template.html (same folder), writes one self-contained HTML page."""
import json, sys, pathlib
d = pathlib.Path(__file__).parent
data = json.loads((d / "features.json").read_text())
raw = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
out = (d / "template.html").read_text().replace("/*DATA*/", raw)
dest = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else d / "feature-checklists.html"
dest.write_text(out)
print("wrote", dest, len(out), "bytes")
