#!/usr/bin/env python3
"""Google Fonts（css2 API）から各フォントの @font-face（unicode-range 分割）を取得し、
font-faces.js（window.PICO_FONT_FACES）を作り直す。

使い方: python3 tools/build_font_faces.py
必要: インターネット接続。User-Agent を新しい Chrome にすると woff2 の指定が返る。
"""
import os
import re
import urllib.request

FONTS = {
    "rounded": "M+PLUS+Rounded+1c:wght@800",
    "zenmaru": "Zen+Maru+Gothic:wght@900",
    "dela": "Dela+Gothic+One",
    "reggae": "Reggae+One",
    "mochiy": "Mochiy+Pop+One",
    "rocknroll": "RocknRoll+One",
}
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "font-faces.js")


def fetch(family):
    url = "https://fonts.googleapis.com/css2?family=" + family
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    css = urllib.request.urlopen(req, timeout=30).read().decode("utf-8")
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)          # コメント除去
    blocks = []
    for b in re.findall(r"@font-face\s*\{(.*?)\}", css, flags=re.S):
        decls = [d.strip() for d in b.split(";") if d.strip() and not d.strip().startswith("font-display")]
        blocks.append("@font-face{" + "; ".join(re.sub(r"\s+", " ", d) for d in decls) + ";}")
    if not blocks:
        raise SystemExit("no @font-face for " + family)
    return "\n".join(blocks)


parts = ["""/* Google Fonts（fonts.gstatic.com）の @font-face 一覧。Discord StreamKit の CSP は font-src で fonts.gstatic.com を許可しているため、
   生成CSSにこの @font-face を書き込めば OBS でも Web フォントが使えます（data: のフォントは font-src に data: が無いので使えません）。
   tools/build_font_faces.py で作り直します。 */
window.PICO_FONT_FACES = {"""]
items = []
for key, fam in FONTS.items():
    css = fetch(fam)
    assert "`" not in css and "${" not in css
    items.append('  "%s": `%s`' % (key, css))
    print(key, css.count("@font-face"), "faces", len(css) // 1024, "KB")
parts.append(",\n".join(items))
parts.append("};\n")
with open(OUT, "w", encoding="utf-8") as f:
    f.write("\n".join(parts))
print("wrote", OUT)
