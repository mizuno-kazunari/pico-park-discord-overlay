/* PICO PARK風 Discord話者オーバーレイ — CSS生成ロジック（ファンメイドの非公式ツール）
   index.html（ジェネレーター）と test.html（テスト画面）の両方から読み込まれます。 */
(function (global) {
  "use strict";

  // ---- 立ち絵の一覧 ----------------------------------------------------------
  // 公式 PICO PARK プレス素材（picocat_<N>_idle / _jump）を sprites/ に置いています。
  // 立ち絵を増やすには、sprites/ に <file>_idle.png と <file>_jump.png を置いて、ここに1行足すだけです。
  // n は公式ファイル名の番号 picocat_<N>
  var SPRITES = [
    { id: "blue",   label: "青",           n: 1 },
    { id: "red",    label: "赤",           n: 2 },
    { id: "yellow", label: "黄",           n: 3 },
    { id: "green",  label: "緑",           n: 4 },
    { id: "orange", label: "オレンジ",     n: 5 },
    { id: "pink",   label: "ピンク",       n: 6 },
    { id: "purple", label: "紫",           n: 7 },
    { id: "gray",   label: "白（グレー）", n: 8 },
    { id: "beige",  label: "ベージュ",     n: 9 }
  ];
  // 旧ファイル名（member1〜4）を保存していた人のための読み替え
  var SPRITE_ALIAS = { member1: "pink", member2: "red", member3: "orange", member4: "blue" };
  // 素材の実寸（透明な余白を切り落とした後）
  var SRC_W = 340, SRC_H = 394;
  var MAX_MEMBERS = 10;
  var STORAGE_KEY = "pico-overlay-config-v4";
  var OLD_STORAGE_KEYS = ["pico-overlay-config-v3", "pico-overlay-config-v2", "pico-overlay-config-v1"];
  // ---- 配置 -------------------------------------------------------------------
  // left   左詰め：左端から順に、スロット幅ずつ並べる
  // right  右詰め：右端から順に並べる
  // center 中央から等間隔：かたまりを中央に置き、キャラ同士の間隔は左詰めと同じ（スロット幅）
  // spread 横幅いっぱいに等間隔：space-evenly。両端の余白と、キャラ同士の間隔がすべて同じになる
  var LAYOUTS = [
    { id: "left",   label: "左詰め",             justify: "flex-start" },
    { id: "right",  label: "右詰め",             justify: "flex-end" },
    { id: "center", label: "中央から等間隔",     justify: "center" },
    { id: "spread", label: "横幅いっぱいに等間隔", justify: "space-evenly" }
  ];

  // ---- 名前のフォント ----------------------------------------------------------
  // google: font-faces.js の @font-face（fonts.gstatic.com。StreamKit の CSP font-src で許可されている）
  var DEFAULT_STACK = '"Noto Sans CJK JP","Yu Gothic","Meiryo","Hiragino Sans",sans-serif';
  var FONTS = [
    { id: "default",  label: "標準（ゴシック体）",           stack: DEFAULT_STACK },
    { id: "rounded",  label: "M PLUS Rounded 1c（丸ゴシック）", stack: '"M PLUS Rounded 1c",' + DEFAULT_STACK, google: "rounded", weight: 800 },
    { id: "zenmaru",  label: "Zen Maru Gothic（丸ゴシック）",  stack: '"Zen Maru Gothic",' + DEFAULT_STACK, google: "zenmaru", weight: 900 },
    { id: "dela",     label: "Dela Gothic One（極太ゴシック）", stack: '"Dela Gothic One",' + DEFAULT_STACK, google: "dela", weight: 400 },
    { id: "reggae",   label: "Reggae One（ポップな太字）",     stack: '"Reggae One",' + DEFAULT_STACK, google: "reggae", weight: 400 },
    { id: "mochiy",   label: "Mochiy Pop One（ポップ体）",     stack: '"Mochiy Pop One",' + DEFAULT_STACK, google: "mochiy", weight: 400 },
    { id: "rocknroll",label: "RocknRoll One（ロックンロール）", stack: '"RocknRoll One",' + DEFAULT_STACK, google: "rocknroll", weight: 400 },
    { id: "panda",    label: "パンダベーカリー（PCにインストール済みの場合）", stack: '"パンダベーカリー","panda bakery",' + DEFAULT_STACK },
    { id: "custom",   label: "自分で入力…（PCのフォント名）",  stack: "" }
  ];
  function fontDef(cfg) {
    var f = FONTS.filter(function (x) { return x.id === cfg.font; })[0] || FONTS[0];
    if (f.id === "custom") {
      var name = String(cfg.fontCustom || "").replace(/[\u0000-\u001f;{}<>\\]/g, "").trim().replace(/^["']|["']$/g, "");
      if (!name) return FONTS[0];
      return { id: "custom", label: name, stack: '"' + name.replace(/"/g, "") + '",' + DEFAULT_STACK };
    }
    return f;
  }

  // 大きさ：1人ぶんの枠（スロット）の幅。既定 180px（1920px 幅なら 10人ぶん並ぶ）
  var BASE_SLOT = 180, MIN_SLOT = 90, MAX_SLOT = 300;
  var BASE_SPRITE_W = 156;   // スロット 180px のときの立ち絵の幅（残りはすき間）
  // ---- 縁（ふち）の色 ----------------------------------------------------------
  var OUTLINE_MODES = [
    { id: "none",   label: "なし" },
    { id: "white",  label: "白" },
    { id: "black",  label: "黒" },
    { id: "custom", label: "色指定" }
  ];
  var MAX_OUTLINE_W = 20;   // 縁の太さ（px、大きさ 1.00倍のとき）の上限
  function cleanColor(v) {
    var t = String(v == null ? "" : v).trim();
    return /^#[0-9a-fA-F]{6}$/.test(t) ? t.toLowerCase() : "";
  }
  function cleanWidth(v) {
    if (v === null || v === undefined || v === "") return null;
    var n = Number(v);
    return isFinite(n) ? Math.round(Math.min(MAX_OUTLINE_W, Math.max(0, n)) * 10) / 10 : null;
  }
  // mode: none/white/black/custom → CSS の色（none は null）
  function outlineColor(mode, custom) {
    if (mode === "none") return null;
    if (mode === "white") return "#fff";
    if (mode === "custom") return cleanColor(custom) || "#000";
    return "#000";
  }

  var MIN_GAP = 0, MAX_GAP = 200;   // キャラクター間のスペース（px）
  var DESIGN_W = 1920;       // OBS ブラウザソースの基準の幅
  // メンバーの位置を固定：PICO PARK の最大人数。抜けた人の「不在」表示に、ページ側の要素の ::before/::after を使う
  var FIXED_MAX = 8;
  // 不在表示に使う要素（StreamKit の実際のページ構造：html > head(meta charset, …, title) / body > div#root > div.Voice_voiceContainer > ul.Voice_voiceStates）。
  // 1要素につき ::before と ::after の2つ。カード用8つ＋名前用8つ＝16。
  var PH_HOSTS = [
    { sel: "", pe: "::before" }, { sel: "", pe: "::after" },                                   // html
    { sel: " > body", pe: "::before" }, { sel: " > body", pe: "::after" },
    { sel: " #root", pe: "::before" }, { sel: " #root", pe: "::after" },
    { sel: ' [class*="Voice_voiceContainer__"]', pe: "::before" }, { sel: ' [class*="Voice_voiceContainer__"]', pe: "::after" },
    { sel: ' [class*="Voice_voiceStates__"]', pe: "::before" }, { sel: ' [class*="Voice_voiceStates__"]', pe: "::after" },
    { sel: " > head", pe: "::before" }, { sel: " > head", pe: "::after" },
    { sel: " > head > title", pe: "::before" }, { sel: " > head > title", pe: "::after" },
    { sel: " > head > meta[charset]", pe: "::before" }, { sel: " > head > meta[charset]", pe: "::after" }
  ];

  var CARD_MAX_SINK = 0.32;  // アイコンあり：黙っているときの沈む量の上限（頭＝立ち絵の上から約67%が、カードの上に必ず出るように）
  var DEFAULT_SINK = 0.32;   // 公式立ち絵：頭の下端は画像の上から約67.5%。32%沈めると頭だけ（目を含む）が出る
  var FALLBACK_BASE = "https://mizuno-kazunari.github.io/pico-park-discord-overlay/";

  // 生成CSSが参照する立ち絵のURL（絶対URL）。github.io 上で開いていればそのURL、フォークや手元ではフォールバック。
  function baseUrl() {
    var l = global.location;
    if (l && /\.github\.io$/.test(l.hostname)) {
      return l.origin + l.pathname.replace(/[^\/]*$/, "");
    }
    return FALLBACK_BASE;
  }
  function spriteUrl(id, pose) { return baseUrl() + "sprites/picocat_" + id + "_" + (pose || "idle") + ".png"; }

  // 生成CSSに埋め込む立ち絵（data: URI）。sprite-data.js で定義。
  // Discord StreamKit は CSP（img-src）で github.io の画像をブロックするため、URL参照ではなく data: URI を使う。
  function spriteData(id, pose) {
    var d = global.PICO_SPRITE_DATA || {};
    return d[id + "_" + (pose || "idle")] || "";
  }
  // 画面表示（サムネイル・favicon）用：data: URI があればそれ、なければファイルURL
  function spriteSrc(id, pose) { return spriteData(id, pose) || spriteUrl(id, pose); }
  function spriteVarName(id, pose) { return "--pico-" + id + "-" + (pose || "idle"); }

  function defaultConfig() {
    return {
      members: [
        { name: "", id: "", sprite: "blue", customUrl: "", customJumpUrl: "", customData: "", customJumpData: "" },
        { name: "", id: "", sprite: "gray", customUrl: "", customJumpUrl: "", customData: "", customJumpData: "" }
      ],
      sinkRatio: DEFAULT_SINK,   // 黙っているとき沈む量（立ち絵の高さに対する割合）
      dark: 0.5,        // 黙っているときの明るさ
      scale: 1,         // 全体の大きさの倍率
      turn: true,               // 喋っている時に左右を向く（交互に反転）
      showName: true,
      replaceName: true,        // 入力した名前でStreamKitの表示名を置き換える
      hideUnregistered: false,
      showIcon: false,          // Discordアイコンを表示する
      layout: "left",           // 配置：left / right / center / spread
      font: "default",          // 名前のフォント（FONTS の id、または custom）
      fontCustom: "",           // 自分で入力するフォント名（PCにインストールされているフォント）
      gap: 0,                   // キャラクター間のスペース（px）。左詰め・右詰め・中央から等間隔で使う（横幅いっぱいに等間隔は自動）
      // 縁（ふち）：none なし / white 白 / black 黒（今までどおり） / custom 色指定
      cardBorder: "black",      // アイコンのカードの縁
      cardBorderColor: "#ff8800",
      cardBorderWidth: null,    // null = 標準（4px × 大きさ）
      nameOutline: "black",     // 名前の縁取り
      nameOutlineColor: "#ff8800",
      nameOutlineWidth: null,   // null = 標準（アイコンなし 5px / アイコンあり 6px × 大きさ）
      fixedSlots: false         // メンバーの位置を固定する（抜けた人の場所は「不在」表示で残る）
    };
  }

  function loadConfig() {
    var d = defaultConfig();
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      var fromOld = false;
      for (var i = 0; !raw && i < OLD_STORAGE_KEYS.length; i++) {
        raw = global.localStorage.getItem(OLD_STORAGE_KEYS[i]); fromOld = !!raw;
      }
      if (!raw) return d;
      var c = JSON.parse(raw);
      var out = Object.assign({}, d, c);
      if (fromOld) { out.sinkRatio = d.sinkRatio; }   // 旧バージョン（象の立ち絵）の沈む量は新しい立ち絵に合わないので初期値に戻す
      delete out.showSquares;
      delete out.iconPos;
      // 旧バージョン（v3以前）の「全体の大きさ」は、1人ぶん約306pxの基準だった。新しい基準（180px）に合わせて縮める
      if (fromOld && typeof c.scale === "number") out.scale = Math.round(c.scale * (BASE_SLOT / 306) * 100) / 100;
      out.showIcon = out.showIcon === true;
      out.fixedSlots = out.fixedSlots === true;
      out.scale = num(out.scale, MIN_SLOT / BASE_SLOT, MAX_SLOT / BASE_SLOT, 1);   // スロット 90〜300px の範囲に収める
      if (LAYOUTS.every(function (l) { return l.id !== out.layout; })) out.layout = d.layout;
      if (out.font !== "custom" && FONTS.every(function (f) { return f.id !== out.font; })) out.font = d.font;
      out.fontCustom = String(out.fontCustom || "");
      out.gap = Math.round(num(out.gap, MIN_GAP, MAX_GAP, 0));
      ["cardBorder", "nameOutline"].forEach(function (k) {
        if (!OUTLINE_MODES.some(function (o) { return o.id === out[k]; })) out[k] = d[k];
      });
      out.cardBorderColor = cleanColor(out.cardBorderColor) || d.cardBorderColor;
      out.nameOutlineColor = cleanColor(out.nameOutlineColor) || d.nameOutlineColor;
      out.cardBorderWidth = cleanWidth(out.cardBorderWidth);
      out.nameOutlineWidth = cleanWidth(out.nameOutlineWidth);   // 以前の保存内容には無いので 0（今までどおり）
      if (!Array.isArray(out.members) || !out.members.length) out.members = d.members;
      out.members = out.members.slice(0, MAX_MEMBERS).map(function (m) {
        var sp = String(m.sprite || "none");
        if (SPRITE_ALIAS[sp]) sp = SPRITE_ALIAS[sp];
        return { name: String(m.name || ""), id: String(m.id || ""), sprite: sp,
                 customUrl: String(m.customUrl || ""), customJumpUrl: String(m.customJumpUrl || ""),
                 customData: String(m.customData || ""), customJumpData: String(m.customJumpData || ""),
                 avatarUrl: String(m.avatarUrl || ""), avatarData: String(m.avatarData || "") };
      });
      return out;
    } catch (e) { return d; }
  }
  function saveConfig(c) {
    try { global.localStorage.setItem(STORAGE_KEY, JSON.stringify(c)); } catch (e) {}
  }

  // ---- サニタイズ（CSSに入る文字列は必ずここを通す） ----------------------------
  function cleanId(s) { return String(s || "").replace(/\D/g, ""); }
  function validId(s) { return /^\d{15,22}$/.test(s); }
  function cssStr(s) { return String(s || "").replace(/[\u0000-\u001f]/g, " ").replace(/\\/g, "\\\\").replace(/"/g, '\\"'); }
  function commentStr(s) { return String(s || "").replace(/\*\//g, "* /").replace(/[\r\n]+/g, " "); }
  function cleanUrl(s) {
    s = String(s || "").trim();
    if (/^https:\/\/[^\s"'()\\]+$/.test(s)) return s;
    // ジェネレーターで読み込んだローカル画像（data: URI）
    if (/^data:image\/(png|jpeg|gif|webp|svg\+xml);base64,[A-Za-z0-9+\/=]+$/.test(s)) return s;
    return "";
  }
  // カスタムURLが Discord StreamKit の CSP（img-src）で許可されているホストかどうか（推定）
  var CSP_ALLOWED = [
    /^https:\/\/([^\/]+\.)?discordapp\.net\//i, /^https:\/\/([^\/]+\.)?discordapp\.com\//i, /^https:\/\/([^\/]+\.)?discord\.com\//i,
    /^https:\/\/i\.scdn\.co\//i, /^https:\/\/i\.ytimg\.com\//i, /^https:\/\/i\.imgur\.com\//i,
    /^https:\/\/media\.tenor\.co(m)?\//i, /^https:\/\/c\.tenor\.com\//i, /^https:\/\/([^\/]+\.)?youtube\.com\//i,
    /^https:\/\/([^\/]+\.)?giphy\.com\//i, /^https:\/\/static-cdn\.jtvnw\.net\//i, /^https:\/\/pbs\.twimg\.com\//i
  ];
  function cspAllowedUrl(s) {
    s = cleanUrl(s);
    if (!s) return true;                       // 空・不正はここでは判定しない
    if (s.indexOf("data:") === 0) return true;  // data: は許可
    return CSP_ALLOWED.some(function (re) { return re.test(s); });
  }
  function num(v, lo, hi, def) { v = Number(v); return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def; }

  function metrics(cfg) {
    var s = num(cfg.scale, MIN_SLOT / BASE_SLOT, MAX_SLOT / BASE_SLOT, 1);
    var r = function (v) { return Math.max(1, Math.round(v * s)); };
    var pitch = r(BASE_SLOT);             // 1人ぶんの横幅（スロット）
    var spriteW = r(BASE_SPRITE_W);       // 立ち絵の表示幅
    var spriteH = Math.round(spriteW * SRC_H / SRC_W);
    return {
      s: s, spriteH: spriteH, spriteW: spriteW, pitch: pitch,
      sink: Math.round(spriteH * num(cfg.sinkRatio, 0, 1, DEFAULT_SINK)),
      nameFont: r(26), nameStroke: r(5), nameGap: r(6), hop: r(8),
      // アイコンあり：Discordアイコンを「カード」（スロット幅いっぱいの正方形、上の角だけ丸い）にして下端に置き、立ち絵はその後ろ
      card: pitch,                 // カードの一辺＝スロット幅
      cardStroke: r(4),            // カードの黒フチ
      cardRadius: r(22),           // カードの上の角の丸み
      cardNameFont: r(32), cardNameStroke: r(6),   // カードのすぐ上（頭のあたり）に出す名前
      cardNameGap: r(10)           // カードの上端と名前の下端のすき間
    };
  }

  // 登録できる（IDが正しい）メンバーだけを返す
  function activeMembers(cfg) {
    return cfg.members.map(function (m) {
      return { name: String(m.name || "").trim(), id: cleanId(m.id), sprite: m.sprite,
               customUrl: m.customUrl, customJumpUrl: m.customJumpUrl,
               customData: m.customData, customJumpData: m.customJumpData,
               avatarUrl: m.avatarUrl, avatarData: m.avatarData };
    }).filter(function (m) { return validId(m.id); });
  }

  // ---- メンバーの位置を固定 ---------------------------------------------------
  function r4(v) { return Math.round(v * 10000) / 10000; }
  function pxTerm(v) { v = r4(v); return v < 0 ? " - " + (-v) + "px" : " + " + v + "px"; }
  // i 番目（0始まり）のスロットの左端。ブラウザソースの幅（100vw）が基準
  function slotLeft(i, n, pitch, gap, layoutId) {
    var step = pitch + gap, W = n * pitch + (n - 1) * gap;
    if (layoutId === "right") return "calc(100vw" + pxTerm(i * step - W) + ")";
    if (layoutId === "center") return "calc(50vw" + pxTerm(i * step - W / 2) + ")";
    if (layoutId === "spread") {
      // space-evenly と同じ：余白 (100vw - n×幅) を n+1 等分
      var k = (i + 1) / (n + 1);
      return "calc((100vw - " + (n * pitch) + "px) * " + r4(k) + " + " + (i * pitch) + "px)";
    }
    return (i * step) + "px";
  }
  function fixedSlotsCss(L, cfg, m, act, layout, font, showIcon, dark) {
    var slots = act.slice(0, FIXED_MAX), n = slots.length;
    if (!n) return;
    var gap = layout.id === "spread" ? 0 : Math.round(num(cfg.gap, MIN_GAP, MAX_GAP, 0));
    var has = function (mm) { return 'img[src*="/avatars/' + mm.id + '/"]'; };
    var phDark = r4(Math.max(0.15, dark * 0.7));      // 不在のカード：黙っているときより少し暗く
    var phNameDark = r4(Math.max(0.45, dark * 0.8));  // 不在の名前：読める程度に暗く
    L.push("");
    L.push("/* ==== メンバーの位置を固定（登録順に " + n + " 人ぶんの場所を確保。抜けた人の場所は「不在」表示で残り、ほかの人は動かない） ==== */");
    L.push('[class*="Voice_voiceState__"] { position: fixed !important; top: auto !important; bottom: 0 !important; height: 100vh !important; }');
    slots.forEach(function (mm, i) {
      L.push('[class*="Voice_voiceState__"]:has(' + has(mm) + ") { left: " + slotLeft(i, n, m.pitch, gap, layout.id) + " !important; }   /* " + (i + 1) + "番目：" + commentStr(mm.name) + " */");
    });
    L.push("/* 場所のない人（未登録・" + FIXED_MAX + "人目より後）は非表示 */");
    L.push('[class*="Voice_voiceState__"]:not(:has(' + slots.map(has).join(", ") + ")) { display: none !important; }");
    L.push("/* 不在表示に使う head・title・meta の ::before/::after を出せるようにする（中身の文字は見えない） */");
    L.push("html > head, html > head > title, html > head > meta[charset] { display: block !important; height: 0 !important; margin: 0 !important; padding: 0 !important; overflow: visible !important; font-size: 0 !important; color: transparent !important; }");
    var cardCol = outlineColor(cfg.cardBorder, cfg.cardBorderColor);
    var cardW = cfg.cardBorderWidth === null || cfg.cardBorderWidth === undefined ? m.cardStroke : Math.round(cfg.cardBorderWidth * m.s * 10) / 10;
    var border = cardCol === null || cardW <= 0 ? "border: 0;" : "border: " + cardW + "px solid " + cardCol + ";";
    var showName = cfg.showName !== false;
    var nameCol = outlineColor(cfg.nameOutline, cfg.nameOutlineColor);
    var nameW = cfg.nameOutlineWidth === null || cfg.nameOutlineWidth === undefined ? (showIcon ? m.cardNameStroke : m.nameStroke) : Math.round(cfg.nameOutlineWidth * m.s * 10) / 10;
    var stroke = nameCol === null || nameW <= 0 ? "-webkit-text-stroke: 0;" : "-webkit-text-stroke: " + nameW + "px " + nameCol + ";";
    L.push("/* 不在（ボイスチャンネルにいない）：アイコンあり→保存したアイコンを暗くしたカード、アイコンなし→キャラは出さない。名前は暗く表示 */");
    slots.forEach(function (mm, i) {
      var absent = "html:not(:has(" + has(mm) + "))";
      var left = slotLeft(i, n, m.pitch, gap, layout.id);
      var c = PH_HOSTS[i], t = PH_HOSTS[FIXED_MAX + i];
      L.push("/* 不在：" + (i + 1) + "番目 " + commentStr(mm.name) + " */");
      if (showIcon) {
        var av = cleanUrl(mm.avatarData) || cleanUrl(mm.avatarUrl);
        L.push("html" + c.sel + c.pe + " {");
        L.push("  position: fixed; z-index: 5; left: " + left + "; bottom: 0; width: " + m.card + "px; height: " + m.card + "px; box-sizing: border-box;");
        L.push("  " + border + " border-radius: " + m.cardRadius + "px " + m.cardRadius + "px 0 0;");
        L.push("  background: #2b2d31" + (av ? ' url("' + av + '") center / cover no-repeat' : "") + ";" + (av ? "" : "   /* アイコン未保存：無地の暗いカード */"));
        L.push("  filter: brightness(" + phDark + "); pointer-events: none;");
        L.push("}");
        L.push(absent + c.sel + c.pe + ' { content: ""; }');
      }
      if (showName && mm.name) {
        L.push("html" + t.sel + t.pe + " {");
        L.push("  position: fixed; z-index: 6; left: " + left + "; bottom: " + (showIcon ? m.card + m.cardNameGap : m.nameGap) + "px; width: " + m.pitch + "px; text-align: center;");
        L.push("  color: #fff; font: " + (font.weight || 900) + " " + (showIcon ? m.cardNameFont : m.nameFont) + "px/1 " + font.stack + ";");
        L.push("  " + stroke + " paint-order: stroke fill; letter-spacing: 1px; white-space: nowrap; filter: brightness(" + phNameDark + "); pointer-events: none;");
        L.push("}");
        L.push(absent + t.sel + t.pe + ' { content: "' + cssStr(mm.name) + '"; }');
      }
    });
  }

  // ---- CSS生成 -------------------------------------------------------------
  function generateCss(cfg) {
    var m = metrics(cfg);
    var dark = num(cfg.dark, 0, 1, 0.5);
    var turn = cfg.turn !== false;
    var L = [];
    L.push("/* PICO PARK風 Discord話者オーバーレイ（ファンメイドの非公式ツール）");
    L.push("   ジェネレーター: " + baseUrl() + " */");
    var layout = LAYOUTS.filter(function (l) { return l.id === cfg.layout; })[0] || LAYOUTS[0];
    var font = fontDef(cfg);
    var showIcon = cfg.showIcon === true;
    var fixed = cfg.fixedSlots === true;
    L.push('html, body { background: transparent !important; overflow: hidden !important; margin: 0 !important; }');
    if (font.google && global.PICO_FONT_FACES && global.PICO_FONT_FACES[font.google]) {
      L.push("/* 名前のフォント：" + font.label + "（Google Fonts / fonts.gstatic.com。StreamKit の CSP font-src で許可されています） */");
      L.push(global.PICO_FONT_FACES[font.google]);
    }
    L.push('[class*="Voice_voiceStates__"] {');
    // キャラクター間のスペース：横幅いっぱいに等間隔（space-evenly）は間隔が自動で決まるので使わない
    var gapPx = layout.id === "spread" ? 0 : Math.round(num(cfg.gap, MIN_GAP, MAX_GAP, 0));
    L.push("  display: flex !important; flex-direction: row !important; gap: " + (gapPx ? gapPx + "px" : "0") + " !important; align-items: flex-end;" +
      (gapPx ? "   /* キャラクター間のスペース */" : ""));
    L.push("  justify-content: " + layout.justify + " !important;   /* 配置：" + layout.label + " */");
    L.push("  list-style: none; margin: 0 !important; padding: 0 !important; height: 100vh; box-sizing: border-box;");
    L.push("}");
    L.push("/* 1人ぶんの枠。下（ブラウザソースの下端）より下にはみ出した立ち絵を隠す。上・左右は開放 */");
    L.push('[class*="Voice_voiceState__"] {');
    L.push("  --sprite: none;       /* 黙っているとき（idle） */");
    L.push("  --sprite-jump: none;  /* 喋っているとき（jump） */");
    L.push("  position: relative !important; flex: 0 0 " + m.pitch + "px; width: " + m.pitch + "px !important; height: 100% !important;");
    L.push("  margin: 0 !important; padding: 0 !important; display: block !important;");
    L.push("  clip-path: inset(-2000px -2000px 0 -2000px);");
    L.push("}");
    // 動きのタイミング
    var RISE = ".26s", RISE_EASE = "cubic-bezier(.3,1.7,.55,1)";   // 話し始め：下からぴょこっ（少し行き過ぎて戻る）
    var FALL = ".18s", FALL_EASE = "ease-in", FALL_DELAY = ".12s"; // 話し終わり：少し待ってから しゅっ と下がる
    var HOP_DELAY = ".28s";                                        // ぴょこっの後に跳ね・左右反転を始める

    // アイコンあり：Discordアイコンを大きな四角いカードにして下端に置き、立ち絵はその後ろに立たせる（頭はカードの上に出る）。
    // カードは固定で、立ち絵の上下の動き（ぴょこっ／しゅっ）には付いていかない。明るさだけ立ち絵と同じタイミングで変わる。
    var showName = cfg.showName !== false;
    if (!showIcon) {
      L.push("/* Discordアイコンは非表示（IDの判定と発話の検出のため、画像要素そのものは残して中身だけ枠の外に追い出す） */");
      L.push('[class*="Voice_voiceState__"] img[class*="Voice_avatar__"] {');
      L.push("  position: absolute !important; left: 0; bottom: 0; z-index: 3;");
      L.push("  width: " + m.pitch + "px !important; height: 1px !important; box-sizing: border-box !important;");
      L.push("  border: 0 !important; border-radius: 0 !important; margin: 0 !important; padding: 0 !important;");
      L.push("  background: transparent !important; box-shadow: none !important; filter: none !important;");
      L.push("  object-fit: none !important; object-position: -9999px -9999px !important;");
      L.push("}");
    } else {
      L.push("/* Discordアイコンのカード：スロット幅いっぱいの正方形（上の角だけ丸い・黒フチ）。下端に固定。立ち絵はこのカードの後ろに立つ。");
      L.push("   黙っている間は立ち絵と同じように暗くなる */");
      L.push('[class*="Voice_voiceState__"] img[class*="Voice_avatar__"] {');
      L.push("  position: absolute !important; z-index: 5;");
      L.push("  left: 0 !important; right: auto !important; bottom: 0 !important; translate: none;");
      L.push("  width: " + m.card + "px !important; height: " + m.card + "px !important; box-sizing: border-box !important;");
      var cardCol = outlineColor(cfg.cardBorder, cfg.cardBorderColor);
      var cardW = cfg.cardBorderWidth === null || cfg.cardBorderWidth === undefined ? m.cardStroke : Math.round(cfg.cardBorderWidth * m.s * 10) / 10;
      if (cardCol === null || cardW <= 0) {
        L.push("  border: 0 !important; border-radius: " + m.cardRadius + "px " + m.cardRadius + "px 0 0 !important;");
      } else {
        L.push("  border: " + cardW + "px solid " + cardCol + " !important; border-radius: " + m.cardRadius + "px " + m.cardRadius + "px 0 0 !important;");
      }
      L.push("  margin: 0 !important; padding: 0 !important;");
      L.push("  object-fit: cover !important; object-position: center !important;");
      L.push("  background: #fff !important; box-shadow: none !important;");
      L.push("  filter: brightness(" + dark + ") !important;");
      L.push("  transition: filter .15s " + FALL_DELAY + ";");
      L.push("}");
      L.push('[class*="Voice_voiceState__"]:has(img[class*="Voice_avatarSpeaking__"]) img[class*="Voice_avatar__"] { filter: brightness(1) !important; transition: filter .1s 0s; }');
    }
    // アイコンあり：立ち絵の足元をカードの上端に置き、出入り（ぴょこっ／しゅっ）はカードの上端を基準にする。
    // 黙っているときの沈む量は、頭が隠れないように上限（立ち絵の高さの CARD_MAX_SINK）で止める。
    var sinkPx = showIcon ? Math.min(m.sink, Math.round(m.spriteH * CARD_MAX_SINK)) : m.sink;
    if (showIcon) {
      L.push("/* 立ち絵。足元＝アイコンのカードの上端。カードより後ろ（z-index 1 < 5）。黙っている間は暗く沈んで、カードの上端から頭だけ出る */");
    } else {
      L.push("/* 立ち絵。足元＝ブラウザソースの下端。黙っている間は暗く沈んで、下端から頭だけ出る */");
    }
    L.push('[class*="Voice_voiceState__"]::before {');
    L.push('  content: ""; position: absolute; z-index: 1; left: 0; width: 100%; height: ' + m.spriteH + "px; bottom: " + (showIcon ? m.card + "px" : "0") + ";");
    L.push("  background: center bottom / contain no-repeat; image-rendering: pixelated;");
    L.push("  /* 喋っているときの画像（--sprite-jump）も重ねて指定し、先に読み込んでおく（切り替わりのちらつき防止）。");
    L.push("     上のレイヤー＝--sprite なので、黙っているときは idle が見える */");
    L.push("  background-image: var(--sprite), var(--sprite-jump);");
    L.push("  filter: brightness(" + dark + ");");
    L.push("  translate: 0 " + sinkPx + "px;   /* 上下の出入り（translate プロパティ。scale と分けて指定） */");
    L.push("  scale: 1 1;                  /* 左右反転 */");
    L.push("  /* 話し終わりに戻るとき：少し待って（短い途切れでちらつかないように）しゅっ と下がる */");
    L.push("  transition: translate " + FALL + " " + FALL_EASE + " " + FALL_DELAY + ", filter .15s " + FALL_DELAY + ";");
    if (fixed) L.push("  animation: pico-join " + RISE + " " + RISE_EASE + ";   /* 入ってきた（戻ってきた）ときに下からぴょこっ */");
    L.push("}");
    L.push("/* 話している間：ジャンプの絵になり、明るく、下からぴょこっと全身が飛び出して、小さく跳ね続ける" + (turn ? "。0.8秒で左右を交互に向く" : "") + " */");
    L.push('[class*="Voice_voiceState__"]:has(img[class*="Voice_avatarSpeaking__"])::before {');
    L.push("  filter: brightness(1); translate: 0 0;");
    L.push("  transition: translate " + RISE + " " + RISE_EASE + " 0s, filter .1s 0s;");
    L.push("  background-image: var(--sprite-jump);");   // 喋っているときは jump の画像に差し替え（上がり始めと同時）
    L.push("  animation: " + (fixed ? "pico-join " + RISE + " " + RISE_EASE + ", " : "") + "pico-hop .8s ease-in-out " + HOP_DELAY + " infinite" + (turn ? ", pico-turn .8s " + HOP_DELAY + " infinite" : "") + ";");
    L.push("}");
    L.push("/* 跳ね：margin-bottom で上下させるので、出入り（translate）や反転（scale）とは干渉しない */");
    L.push("@keyframes pico-hop { 0%,50%,100% { margin-bottom: 0; } 25%,75% { margin-bottom: " + m.hop + "px; } }");
    if (fixed) {
      L.push("/* 入ってきた（戻ってきた）とき：カードの上端／下端の下から、今の位置（黙っていれば頭だけ・喋っていれば全身）までぴょこっ。");
      L.push("   to を書かないので、そのときの位置まで上がる。同じ名前のアニメーションは喋り始め・喋り終わりでやり直されない */");
      L.push("@keyframes pico-join { from { translate: 0 " + (m.spriteH + m.hop + 4) + "px; } }");
    }
    if (turn) {
      L.push("/* 左右反転（段階的。なめらかに潰れない）。scale プロパティだけを変えるので、上下の出入り（translate）は消えない。");
      L.push("   反転するのは立ち絵だけで、名前は反転しない */");
      L.push("@keyframes pico-turn {");
      L.push("  0%   { scale: 1 1;  animation-timing-function: steps(1, end); }");
      L.push("  50%  { scale: -1 1; animation-timing-function: steps(1, end); }");
      L.push("  100% { scale: 1 1; }");
      L.push("}");
    }

    if (!showName) {
      L.push('[class*="Voice_voiceState__"] [class*="Voice_user__"] { display: none !important; }');
    } else {
      L.push("/* 名前（白文字・黒フチ）。ブラウザソースの下端のすぐ上に固定 */");
      L.push('[class*="Voice_voiceState__"] [class*="Voice_user__"] {');
      L.push("  position: absolute !important; z-index: " + (showIcon ? 6 : 4) + "; left: 0; width: 100%; margin: 0 !important; padding: 0 !important;" + (showIcon ? "   /* アイコンより手前 */" : ""));
      L.push("  bottom: " + (showIcon ? m.card + m.cardNameGap : m.nameGap) + "px; text-align: center; background: none !important;" + (showIcon ? "   /* カードの上端のすぐ上 */" : ""));
      L.push("}");
      L.push('[class*="Voice_voiceState__"] [class*="Voice_name__"] {');
      L.push("  background: none !important; padding: 0 !important; margin: 0 !important; border-radius: 0 !important;");
      L.push('  color: #fff !important; font: ' + (font.weight || 900) + ' ' + (showIcon ? m.cardNameFont : m.nameFont) + 'px/1 ' + font.stack + ' !important;');
      var nameCol = outlineColor(cfg.nameOutline, cfg.nameOutlineColor);
      var nameW = cfg.nameOutlineWidth === null || cfg.nameOutlineWidth === undefined ? (showIcon ? m.cardNameStroke : m.nameStroke) : Math.round(cfg.nameOutlineWidth * m.s * 10) / 10;
      if (nameCol === null || nameW <= 0) {
        L.push("  -webkit-text-stroke: 0; paint-order: stroke fill; letter-spacing: 1px; white-space: nowrap;");
      } else {
        L.push("  -webkit-text-stroke: " + nameW + "px " + nameCol + "; paint-order: stroke fill; letter-spacing: 1px; white-space: nowrap;");
      }
      L.push("}");
    }

    var act = activeMembers(cfg);

    // 使われている公式立ち絵を洗い出し、:root に data: URI を1回ずつだけ定義する（同じ色を複数人が使っても1回）
    var usedSprites = [];
    act.forEach(function (mm) {
      var sp = SPRITE_ALIAS[mm.sprite] || mm.sprite;
      if (mm.sprite !== "custom" && SPRITES.some(function (s) { return s.id === sp; }) && usedSprites.indexOf(sp) < 0) usedSprites.push(sp);
    });
    var definedVars = {};
    if (usedSprites.length) {
      L.push("");
      L.push("/* 立ち絵の画像データ（data: URI）。StreamKit の CSP で外部サイトの画像はブロックされるため、CSS内に直接埋め込んでいます */");
      // html:root は詳細度が :root より高く、StreamKit 側のスタイルに変数を上書きされにくい
      L.push("html:root {");
      usedSprites.forEach(function (sp) {
        ["idle", "jump"].forEach(function (pose) {
          var d = spriteData(sp, pose);
          if (d) { L.push("  " + spriteVarName(sp, pose) + ': url("' + d + '");'); definedVars[spriteVarName(sp, pose)] = 1; }
        });
      });
      L.push("}");
    }

    act.forEach(function (mm) {
      var sel = '[class*="Voice_voiceState__"]:has(img[src*="/avatars/' + mm.id + '/"])';
      L.push("");
      L.push("/* member: " + commentStr(mm.name) + " | " + mm.id + " */");
      var idle = "", jump = "";
      var sp = SPRITE_ALIAS[mm.sprite] || mm.sprite;
      if (mm.sprite === "custom") {
        idle = cleanUrl(mm.customData) || cleanUrl(mm.customUrl);
        jump = cleanUrl(mm.customJumpData) || cleanUrl(mm.customJumpUrl);
        if (!idle) idle = jump;      // 片方だけの指定なら、その画像を両方に使う
        if (!jump) jump = idle;
        if (idle) L.push(sel + ' { --sprite: url("' + idle + '"); --sprite-jump: url("' + jump + '"); }');
      } else if (SPRITES.some(function (s) { return s.id === sp; })) {
        var vi = spriteVarName(sp, "idle"), vj = spriteVarName(sp, "jump");
        if (definedVars[vi] && definedVars[vj]) {
          L.push(sel + " { --sprite: var(" + vi + "); --sprite-jump: var(" + vj + "); }");
        } else {
          // sprite-data.js が読み込めていない場合の保険（github.io のURL。OBSでは表示されない可能性あり）
          L.push(sel + ' { --sprite: url("' + spriteUrl(sp, "idle") + '"); --sprite-jump: url("' + spriteUrl(sp, "jump") + '"); }');
        }
      }
      if (cfg.showName !== false && cfg.replaceName !== false && mm.name) {
        L.push(sel + ' [class*="Voice_name__"] { font-size: 0 !important; }');
        L.push(sel + ' [class*="Voice_name__"]::after { content: "' + cssStr(mm.name) + '"; font-size: ' + (showIcon ? m.cardNameFont : m.nameFont) + "px; }");
      }
    });

    if (fixed) {
      fixedSlotsCss(L, cfg, m, act, layout, font, showIcon, dark);
    } else if (cfg.hideUnregistered && act.length) {
      L.push("");
      L.push("/* 未登録の人は非表示 */");
      L.push('[class*="Voice_voiceState__"]:not(:has(' + act.map(function (mm) { return 'img[src*="/avatars/' + mm.id + '/"]'; }).join(", ") + ")) { display: none !important; }");
    }
    return L.join("\n") + "\n";
  }

  // 貼り付けられたCSSからメンバー(ID・名前)を読み取る（テスト画面用）
  function parseMembersFromCss(css) {
    var out = [], seen = {}, re = /\/\*\s*member:\s*(.*?)\s*\|\s*(\d+)\s*\*\//g, mt;
    while ((mt = re.exec(css))) { if (!seen[mt[2]]) { seen[mt[2]] = 1; out.push({ name: mt[1], id: mt[2] }); } }
    var re2 = /\/avatars\/(\d{15,22})\//g;
    while ((mt = re2.exec(css))) { if (!seen[mt[1]]) { seen[mt[1]] = 1; out.push({ name: "", id: mt[1] }); } }
    return out;
  }

  global.PicoOverlay = {
    SPRITES: SPRITES, MAX_MEMBERS: MAX_MEMBERS, STORAGE_KEY: STORAGE_KEY,
    FONTS: FONTS, LAYOUTS: LAYOUTS, DESIGN_W: DESIGN_W,
    baseUrl: baseUrl, spriteUrl: spriteUrl, spriteData: spriteData, spriteSrc: spriteSrc, cspAllowedUrl: cspAllowedUrl,
    defaultConfig: defaultConfig, loadConfig: loadConfig, saveConfig: saveConfig,
    cleanId: cleanId, validId: validId, cleanUrl: cleanUrl,
    metrics: metrics, activeMembers: activeMembers,
    MIN_GAP: MIN_GAP, MAX_GAP: MAX_GAP,
    OUTLINE_MODES: OUTLINE_MODES, MAX_OUTLINE_W: MAX_OUTLINE_W, FIXED_MAX: FIXED_MAX,
    generateCss: generateCss, parseMembersFromCss: parseMembersFromCss
  };
})(window);
