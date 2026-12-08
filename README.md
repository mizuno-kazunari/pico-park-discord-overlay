# PICO PARK風 Discord話者オーバーレイ ジェネレーター

> **ファンメイドの非公式ツールです。** PICO PARK（TECOPARK）やDiscordの公式とは関係ありません。
>
> 立ち絵には **PICO PARK の公式プレス素材**（キャラクター画像 `picocat_*`）を使用しています。画像の著作権は © TECOPARK に帰属します。

Discordのボイスチャンネルで **話している人だけが、ぴょこっと明るく全身で飛び出す** OBS用オーバーレイの CSS を、ブラウザ上で作れるツールです（サーバー不要。入力内容は使う人のブラウザの localStorage にだけ保存されます）。

- 黙っている間：立ち（idle）の絵で、暗くなって、ブラウザソースの**下端から頭だけ**が出ている（胴体・脚は下に隠れる）
- 話し始め：ジャンプ（jump）の絵に切り替わり、明るくなって、**下からぴょこっと**全身が飛び出します（約0.26秒、少し行き過ぎてから落ち着く）。そのあと小さく跳ね続け、さらに約0.4秒ごとに左右を交互に向く（立ち絵だけが左右反転し、名前は反転しません）
- 話し終わり：少し（約0.12秒）待ってから、**しゅっと**沈んだ位置まで下がります（約0.18秒、だんだん速く）。同時に暗くなり、立ち（idle）の絵に戻ります。少し待つのは、Discord の「話している」判定が一瞬途切れたときに上下にちらつかないようにするためです。
- 名前はブラウザソースの下端のすぐ上に表示（白文字・黒フチ）。表示名はこちらで入力したものに置き換えられます
- 下の白い四角は廃止しました。Discord アイコンは初期状態では非表示ですが、「アイコンを表示する」で、下端に大きな四角いカードとして出せます（立ち絵はカードの後ろ。下記）
- 1人分の幅（スロット）は初期値 **180px**（立ち絵の幅 約156px）。OBS のブラウザソースは **幅1920px** を基準にしています（幅1920pxなら最大10人）

## 使う

**https://mizuno-kazunari.github.io/pico-park-discord-overlay/**

1. 「メンバー」に、表示名・DiscordのユーザーID・キャラを入力（行の追加・削除は最大10人）
2. 「CSSをコピー」
3. [Discord StreamKit](https://streamkit.discord.com/overlay) の「Voice Widget」で、サーバーとボイスチャンネルを選んで URL を作る（`https://streamkit.discord.com/overlay/voice/…`）
4. OBS：ソース追加 → **ブラウザ**。URL に StreamKit の URL。幅・高さは画面の黄色い欄の推奨サイズ（既定で **幅 1920px**、高さ＝約210px、アイコンありのときは約390px）。立ち絵は下端から出てくるので、ブラウザソースの**下端**を画面の下に合わせて配置してください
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

## 追加の設定（アイコン・配置・フォント）

「2. 設定」の **アイコン・配置・フォント** で設定できます。設定はこのブラウザの localStorage（`pico-overlay-config-v4`）に保存されます。以前のバージョンの保存内容（v3以前）も読み込めますが、「全体の大きさ」は旧基準（1人分 約306px）から新しい基準（180px）に合わせて自動で縮めます。

### アイコン（Discordのアバター）を表示する
amonguscss のサンプル（アイコン表示あり）のように、Discordアイコンを **スロット幅いっぱいの大きな四角いカード**（既定 180×180px、上の角だけ丸い、黒フチ 4px）にして、ブラウザソースの下端に並べます。左詰めなどで隣り合うと、カード同士がぴったり並びます。

- 初期値は **オフ**（アイコンなし。オフのときの見た目は以前と同じです）。
- オンにすると、立ち絵はカードの **後ろ** に立ちます。立ち絵の足元はカードの上端にあり、ぴょこっ（上がる）・跳ね・左右反転・しゅっ（下がる）は、カードの上端を基準に動きます。
- 黙っているときは、カードの上端から **頭だけ** が出ます。喋ると、カードの上にぴょこっと全身が飛び出します。
- 「沈む量」を大きくしても、アイコンありのときは沈む量を立ち絵の高さの 32% までに抑えるので、**頭がカードに隠れることはありません**。
- 名前は、カードの上端のすぐ上（頭のあたり）に、大きめ（既定 32px）の白文字・黒フチで、スロットの中央に出ます。フォントは「名前のフォント」で選んだものになります。名前は固定で、立ち絵の上下には付いていきません。
- カードは固定です。明るさは立ち絵と同じタイミングで変わります（黙っているとき暗い、喋っているとき明るい。amonguscss のサンプルもアイコンを暗くしています）。
- **OBSのブラウザソースの高さ**：アイコンありのときは、カードの高さ（＝スロット幅）の分だけ高くします。既定（スロット 180px）では **幅 1920px／高さ 389px**（カード 180px ＋ 立ち絵 181px ＋ 跳ね・ぴょこっの余裕）。アイコンなしのときは今までどおり高さ 209px です。ジェネレーターの黄色い推奨サイズ欄に、アイコンのオン／オフに合わせた高さが出ます。

### 配置
OBS のブラウザソースの幅全体を基準に、キャラの並び方を選びます。

| 選択肢 | CSS | 動き |
|---|---|---|
| 左詰め（初期値） | `flex-start` | 左端から順に、1人分180pxずつ並べる |
| 右詰め | `flex-end` | 右端に寄せて並べる |
| 中央から等間隔 | `center` | 全員をひとかたまりにして中央に置く（キャラ同士の間隔は左詰めと同じ） |
| 横幅いっぱいに等間隔 | `space-evenly` | 両端の余白と、キャラとキャラの間の余白がすべて同じになるように、幅いっぱいに散らす |

### 名前のフォント
| 選択肢 | 種類 |
|---|---|
| 標準（ゴシック体） | 初期値。PCのゴシック体（Noto Sans CJK JP / 游ゴシック / メイリオ など） |
| M PLUS Rounded 1c | Google Fonts（丸ゴシック） |
| Zen Maru Gothic | Google Fonts（丸ゴシック） |
| Dela Gothic One | Google Fonts（極太ゴシック） |
| Reggae One | Google Fonts（ポップな太字） |
| Mochiy Pop One | Google Fonts（ポップ体） |
| RocknRoll One | Google Fonts（ロックンロール） |
| パンダベーカリー | PCにインストール済みのフォント（フォント名「パンダベーカリー」「panda bakery」） |
| 自分で入力… | PCにインストールされているフォント名を自由に入力 |

**フォントと StreamKit の CSP（セキュリティ設定）について**
- StreamKit（streamkit.discord.com）の CSP は `font-src 'self' https://fonts.gstatic.com` です。つまり **`data:` で埋め込んだフォントは使えません**。また `style-src` に `fonts.googleapis.com` が無いので、Google Fonts の CSS を `<link>` や `@import` で読み込む方法もブロックされます。
- そこで、Google Fonts のフォントを選んだ場合は、**フォントファイル（fonts.gstatic.com）を直接指定する `@font-face` を生成CSSの中に書き込みます**。fonts.gstatic.com は `font-src` で許可されているので OBS でも読み込めます。`@font-face` は文字の範囲ごとに分かれた一覧（約120個・約110KB）で、ブラウザは実際に使う文字の分だけダウンロードします。
- PCにインストールされているフォント（パンダベーカリー、自分で入力したフォント名）は、フォント名で指定するだけなので CSP の影響を受けません。ただし **そのPCにフォントが入っていないと別のフォントで表示されます**。OBS を動かすPCにインストールしてください。
- テスト画面（test.html）にも StreamKit と同じ `font-src` を入れてあるので、フォントが出るか同じ条件で確認できます。
- Google Fonts の `@font-face` 一覧は `font-faces.js` にあります。作り直すときは `python3 tools/build_font_faces.py`（インターネット接続が必要）。

**大きさ・サイズ変更後の注意**：1人分の幅を180pxに小さくしたので、以前に作ったCSSとはキャラの大きさが違います。新しい設定を使う場合は、ジェネレーターでCSSを作り直してOBSに貼り直してください。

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
- サイズは自由。高さ約181px・幅156pxの枠に、縦横比を保って収まるよう自動で合わせます（「全体の大きさ」で倍率変更可）。ドット絵はニアレストネイバーで拡大されます。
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
- `font-faces.js` … Google Fonts の `@font-face` 一覧（fonts.gstatic.com）。名前のフォントに使う
- `tools/build_sprite_data.py` … `sprites/` から `sprite-data.js` を作り直すスクリプト
- `tools/build_font_faces.py` … Google Fonts から `font-faces.js` を作り直すスクリプト

## フォークして使う場合
生成CSSの立ち絵は `sprite-data.js` の data: URI から埋め込まれるので、置き場所（GitHub Pages・フォーク・手元のファイル）に関係なく同じように動きます。フォークで立ち絵を変えた場合は `tools/build_sprite_data.py` で `sprite-data.js` を作り直してください。

## ライセンス・権利
PICO PARK・Discord はそれぞれの権利者の商標・著作物です。立ち絵に使用している画像は PICO PARK の公式プレス素材で、著作権は © TECOPARK に帰属します。
