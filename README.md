# PICO PARK風 Discord話者オーバーレイ ジェネレーター

> **ファンメイドの非公式ツールです。** PICO PARK（TECOPARK）やDiscordの公式とは関係ありません。
>
> 立ち絵には **PICO PARK の公式プレス素材**（キャラクター画像 `picocat_*`）を使用しています。画像の著作権は © TECOPARK に帰属します。

Discordのボイスチャンネルで **話している人だけが、ぴょこっと明るく全身で飛び出す** OBS用オーバーレイの CSS を、ブラウザ上で作れるツールです（サーバー不要。入力内容は使う人のブラウザの localStorage にだけ保存されます）。

- 黙っている間：立ち（idle）の絵で、暗くなって、ブラウザソースの**下端から頭だけ**が出ている（胴体・脚は下に隠れる）
- 話している間：ジャンプ（jump）の絵に切り替わり、明るくなって全身がぴょこっと飛び出し、小さく跳ね続ける。さらに約0.4秒ごとに左右を交互に向く（立ち絵だけが左右反転し、名前は反転しません）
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

### DiscordのユーザーIDの調べ方
Discord の「ユーザー設定 → 詳細設定」で **開発者モード** をオン → ボイスチャンネルなどでその人を **右クリック → 「ユーザーIDをコピー」**（数字17〜19桁ほど）。

### 注意
- **Discordの標準アイコンのまま（自分でアイコン画像を設定していない）人は判別できません。** アイコン画像URLにユーザーIDが入っていないためです。
- OBS は CSS の `:has()` が使える新しめのもの（Chromium 105 相当以上）が必要です。
- 立ち絵は生成CSSから、このサイト（GitHub Pages）上の画像を直接読み込みます。ネットにつながっていないと立ち絵は出ません。

## 立ち絵を差し替える（リポジトリの管理者向け）

立ち絵は `sprites/` の PNG（340×394、透過。公式素材 512×512 から透明な余白を切り落としたもの）です。キャラごとに **idle（黙っているとき）** と **jump（喋っているとき）** の2枚があります。**同じファイル名で上書きして push するだけ**で、すでに配ったCSSの立ち絵も自動で変わります（GitHub Pages のキャッシュで反映に数分、OBS側のキャッシュでさらに少し遅れることがあります）。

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
- `sprites/` … 立ち絵 PNG

## フォークして使う場合
GitHub Pages 上（`*.github.io`）で開けば、生成CSSの画像URLは自動でそのサイトのURLになります。

## ライセンス・権利
PICO PARK・Discord はそれぞれの権利者の商標・著作物です。立ち絵に使用している画像は PICO PARK の公式プレス素材で、著作権は © TECOPARK に帰属します。
