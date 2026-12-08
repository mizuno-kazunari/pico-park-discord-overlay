#!/usr/bin/env python3
"""sprites/picocat_<色>_<idle|jump>.png から sprite-data.js（data: URI の一覧）を作り直す。
   使い方: リポジトリのルートで  python3 tools/build_sprite_data.py
   先に oxipng -o max --strip safe sprites/*.png などで可逆圧縮しておくとCSSが小さくなります。"""
import base64, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IDS = ["blue", "red", "yellow", "green", "orange", "pink", "purple", "gray", "beige"]
lines = ["/* 公式 PICO PARK プレス素材の立ち絵を data: URI（base64 PNG）で埋め込んだもの。",
         "   Discord StreamKit は Content-Security-Policy の img-src で github.io などの画像をブロックするため、",
         "   生成CSSにはこの data: URI を直接書き込みます。sprites/*.png を差し替えたら tools/build_sprite_data.py で作り直してください。 */",
         "window.PICO_SPRITE_DATA = {"]
items = []
for c in IDS:
    for k in ("idle", "jump"):
        with open(os.path.join(ROOT, "sprites", f"picocat_{c}_{k}.png"), "rb") as f:
            items.append(f'  "{c}_{k}": "data:image/png;base64,{base64.b64encode(f.read()).decode()}",')
items[-1] = items[-1].rstrip(",")
lines += items + ["};"]
with open(os.path.join(ROOT, "sprite-data.js"), "w") as f:
    f.write("\n".join(lines) + "\n")
print("wrote sprite-data.js")
