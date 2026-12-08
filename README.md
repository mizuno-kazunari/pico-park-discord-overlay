# PICO PARK風 Discord話者オーバーレイ ジェネレーター

> **ファンメイドの非公式ツールです。** PICO PARK（TECOPARK）やDiscordの公式とは関係ありません。
>
> 立ち絵には **PICO PARK の公式プレス素材**（キャラクター画像 `picocat_*`）を使用しています。画像の著作権は © TECOPARK に帰属します。

Discordのボイスチャンネルで **話している人だけが、ぴょこっと明るく全身で飛び出す** OBS用オーバーレイの CSS を、ブラウザ上で作れるツールです（サーバー不要。入力内容は使う人のブラウザの localStorage にだけ保存されます）。

- 黙っている間：立ち（idle）の絵で、暗くなって、ブラウザソースの**下端から頭だけ**が出ている（胴体・脚は下に隠れる）
- 話し始め：ジャンプ（jump）の絵に切り替わり、明るくなって、**下からぴょこっと**全身が飛び出します（約0.26秒、少し行き過ぎてから落ち着く）。そのあと小さく跳ね続け、さらに約0.4秒ごとに左右を交互に向く（立ち絵だけが左右反転し、名前は反転しません）
- 話し終わり：少し（約0.12秒）待ってから、**しゅっと**沈んだ位置まで下がります（約0.18秒、だんだん速く）。同時に暗くなり、立ち（idle）の絵に戻ります。少し待つのは、Discord の「話している」判定が一瞬途切れたときに上下にちらつかないようにするためです。
- 名前はブラウザソースの下端のすぐ上に表示（白文字・黒フチ）。表示名はこちらで入力したものに置き換えられます
- 下の白い四角と Discord アイコンの表示は廃止しました（アイコン画像は ID の判定・発話の検出のためだけに、見えない状態で残っています）

## 使う

**https://mizuno-kazunari.github.io/pico-park-discord-overlay/**

1. 「メンバー」に、表示名・DiscordのユーザーID・キャラを入力（行の追加・削除は最大10人）
2. 「CSSをコピー」
3. [Discord StreamKit](https://streamkit.discord.com/overlay) の「Voice Widget」で、サーバーとボイスチャンネルを選んで URL を作る（`https://streamkit.discord.com/overlay/voice/…`）
4. OBS：ソース追加 → **ブラウザ**。URL に StreamKit の URL。幅・高さは画面の黄色い欄の推奨サイズ（既定で 幅＝306px×人数、高さ＝約340px）。立ち絵は下端から出てくるので、ブラウザソースの**下端**を画面の下に合わせて配置してください
5. 「カスタムCSS」欄を全部消して、コピーした CSS を貼る

テスト画面：https://mizuno-kazunari.github.io/pico-park-discord-overlay/test.html
（ジェネレーターの設定がそのまま反映されます。キャラをクリックで話す／黙るを切り替え。別のCSSを貼って試すこともできます）

テスト画面には、StreamKit と同じ画像の制限（CSP の `img-src`）を `<meta>` で入れてあるので、OBSと同じ条件で立ち絵が出るか確認できます。ただし、テスト画面は立ち絵と同じ github.io 上にあるため、`'self'` を入れると github.io の画像まで許可されてしまいます。そのため `'self'` だけ外しています。

### DiscordのユーザーIDの調べ方
Discord の「ユーザー設定 → 詳細設定」で **開発者モード** をオン → ボイスチャンネルなどでその人を **右クリック → 「ユーザーIDをコピー」**（数字17〜19桁ほど）。

### 注意
- **Discordの標準アイコンのまま（自分でアイコン画像を設定していない）人は判別できません。** アイコン画像URLにユーザーIDが入っていないためです。
- OBS は CSS の `:has()` が使える新しめのもの（Chromium 105 相当以上）が必要です。
- **名前が出ないとき**：「2. 設定」の **「名前を表示する」がオン** になっているか確認してください。
- **立ち絵が出ない（OBS）**：以前のバージョンで作ったCSSは、立ち絵を GitHub Pages（github.io）の画像URLで参照していました。Discord StreamKit はセキュリティ設定（Content-Security-Policy の `img-src`）で github.io などの画像をブロックするため、OBSでは立ち絵が表示されませんでした。現在のジェネレーターは、立ち絵の画像データを **CSSの中に直接埋め込む（data: URI）** ので、この制限を受けません。**以前のCSSを使っている場合は、ジェネレーターで作り直して貼り直してください。**
- **カスタムURLの画像が出ない**：カスタムURLで指定した画像も同じ制限を受けます。OBSで表示できるのは、StreamKit が許可している画像置き場（例：`i.imgur.com`、`cdn.discordapp.com` / `media.discordapp.net`）の画像だけです。確実にしたい場合は、ジェネレーターのカスタム欄にある **「ファイルを選ぶ」** でPCの画像を読み込んでください（CSSに埋め込まれます）。

## 立ち絵を差し替える（リポジトリの管理者向け）

立ち絵は `sprites/` の PNG（340×394、透過。公式素材 512×512 から透明な余白を切り落としたもの）です。キャラごとに **idle（黙っているとき）** と **jump（喋っているとき）** の2枚があります。

生成CSSに埋め込む画像データは `sprite-data.js` にあります。`sprites/` の PNG を差し替えたら、次の手順で作り直してください。

1. 可逆圧縮（任意）：`oxipng -o max --strip safe sprites/*.png`
2. `python3 tools/build_sprite_data.py` で `sprite-data.js` を作り直す
3. commit して push

すでに配ったCSSには古い画像が埋め込まれたままなので、**利用者はCSSを作り直して貼り直す必要があります。**

| ジェネレーターの選択肢 | 公式ファイル名 | リポジトリのファイル |
|---|---|---|
| 青 | `picocat_1_idle.png` / `picocat_1_jump.png` | `sprites/picocat_blue_idle.png` / `sprites/picocat_blue_jump.png` |
| 赤 | `picocat_2_idle.png` / `picocat_2_jump.png` | `sprites/picocat_red_idle.png` / `sprites/picocat_red_jump.png` |
| 黄 | `picocat_3_idle.png` / `picocat_3_jump.png` | `sprites/picocat_yellow_idle.png` / `sprites/picocat_yellow_jump.png` |
| 緑 | `picocat_4_idle.png` / `picocat_4_jump.png` | `sprites/picocat_green_idle.png` / `sprites/picocat_green_jump.png` |
| オレンジ | `picocat_5_idle.png` / `picocat_5_jump.png` | `sprites/picocat_orange_idle.png` / `sprites/picocat_orange_jump.png` |
| ピンク | `picocat_6_idle.png` / `picocat_6_jump.png` | `sprites/picocat_pink_idle.png` / `sprites/picocat_pink_jump.png` |
| 紫 | `picocat_7_idle.png` / `picocat_7_jump.png` | `sprites/picocat_purple_idle.png` / `sprites/picocat_purple_jump.png` |
| 白（グレー） | `picocat_8_idle.png` / `picocat_8_jump.png` | `sprites/picocat_gray_idle.png` / `sprites/picocat_gray_jump.png` |
| ベージュ | `picocat_9_idle.png` / `picocat_9_jump.png` | `sprites/picocat_beige_idle.png` / `sprites/picocat_beige_jump.png` |

以前のバージョンで保存した設定（旧8色の象の立ち絵、旧ファイル名 member1〜4）は、同じ色の公式キャラに自動で読み替えられます（ベージュだけは新しく追加された色です）。

画像のおすすめ：
- **透過PNG**。背景が透明であること。
- **下端＝足元**。下の透明な余白は切り落とす（足がブラウザソースの下端に乗ります）。左右の余白も切ると中央にきれいに乗ります。
- サイズは自由。高さ308px・幅266pxの枠に、縦横比を保って収まるよう自動で合わせます（「全体の大きさ」で倍率変更可）。ドット絵はニアレストネイバーで拡大されます。
- idle と jump は同じ大きさ・同じ位置に描かれている前提です（公式素材はそうなっています）。
- 黙っているときは「沈む量」の設定（初期32% ＝ 立ち絵の上から約68%が見える）の分だけ下がります。公式の立ち絵は、上から約67.5%が頭（目を含む）で、それより下は細い胴体なので、頭だけが出ます。
- 左右反転は画像を左右対称でなくても動きますが、正面を向いた絵が一番自然です。

### キャラを増やす
1. `sprites/picocat_xxx_idle.png` と `sprites/picocat_xxx_jump.png` のように画像を追加（同じ大きさにそろえる）
2. `overlay.js` 上部の `SPRITES` に `{ id: "xxx", label: "表示名" }` を1行追加

（利用者が自分の画像を使いたい場合は、ジェネレーターの「カスタムURL…」で、黙っているとき・喋っているときの画像URL（`https://`）を別々に指定できます。片方だけなら、その画像が両方に使われます。）


## ファイル構成
- `index.html` / `app.js` / `style.css` … ジェネレーター画面
- `overlay.js` … CSS 生成ロジック（ジェネレーターとテスト画面で共用）
- `test.html` … StreamKit と同じ DOM を模したテスト画面
- `sprites/` … 立ち絵 PNG（元画像）
- `sprite-data.js` … 立ち絵を data: URI（base64）にしたもの。生成CSSへの埋め込みに使う
- `tools/build_sprite_data.py` … `sprites/` から `sprite-data.js` を作り直すスクリプト

## フォークして使う場合
生成CSSの立ち絵は `sprite-data.js` の data: URI から埋め込まれるので、置き場所（GitHub Pages・フォーク・手元のファイル）に関係なく同じように動きます。フォークで立ち絵を変えた場合は `tools/build_sprite_data.py` で `sprite-data.js` を作り直してください。

## ライセンス・権利
PICO PARK・Discord はそれぞれの権利者の商標・著作物です。立ち絵に使用している画像は PICO PARK の公式プレス素材で、著作権は © TECOPARK に帰属します。
