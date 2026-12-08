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
  var STORAGE_KEY = "pico-overlay-config-v3";
  var OLD_STORAGE_KEYS = ["pico-overlay-config-v2", "pico-overlay-config-v1"];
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
      hideUnregistered: false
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
      delete out.showIcon; delete out.showSquares;
      if (!Array.isArray(out.members) || !out.members.length) out.members = d.members;
      out.members = out.members.slice(0, MAX_MEMBERS).map(function (m) {
        var sp = String(m.sprite || "none");
        if (SPRITE_ALIAS[sp]) sp = SPRITE_ALIAS[sp];
        return { name: String(m.name || ""), id: String(m.id || ""), sprite: sp,
                 customUrl: String(m.customUrl || ""), customJumpUrl: String(m.customJumpUrl || ""),
                 customData: String(m.customData || ""), customJumpData: String(m.customJumpData || "") };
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
    var s = num(cfg.scale, 0.3, 2, 1);
    var r = function (v) { return Math.max(1, Math.round(v * s)); };
    var spriteH = r(308);                 // 立ち絵の表示高さ（素材 340x394 を縮小表示）
    var spriteW = Math.round(spriteH * SRC_W / SRC_H);
    return {
      s: s, spriteH: spriteH, spriteW: spriteW,
      pitch: spriteW + r(40),             // 1人ぶんの横幅（立ち絵＋すき間）
      sink: Math.round(spriteH * num(cfg.sinkRatio, 0, 1, DEFAULT_SINK)),
      nameFont: r(40), nameStroke: r(6), nameGap: r(10), hop: r(12)
    };
  }

  // 登録できる（IDが正しい）メンバーだけを返す
  function activeMembers(cfg) {
    return cfg.members.map(function (m) {
      return { name: String(m.name || "").trim(), id: cleanId(m.id), sprite: m.sprite,
               customUrl: m.customUrl, customJumpUrl: m.customJumpUrl,
               customData: m.customData, customJumpData: m.customJumpData };
    }).filter(function (m) { return validId(m.id); });
  }

  // ---- CSS生成 -------------------------------------------------------------
  function generateCss(cfg) {
    var m = metrics(cfg);
    var dark = num(cfg.dark, 0, 1, 0.5);
    var turn = cfg.turn !== false;
    var L = [];
    L.push("/* PICO PARK風 Discord話者オーバーレイ（ファンメイドの非公式ツール）");
    L.push("   ジェネレーター: " + baseUrl() + " */");
    L.push('html, body { background: transparent !important; overflow: hidden !important; margin: 0 !important; }');
    L.push('[class*="Voice_voiceStates__"] {');
    L.push("  display: flex !important; flex-direction: row !important; gap: 0 !important; align-items: flex-end;");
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
    L.push("/* Discordアイコンは非表示（IDの判定と発話の検出のため、画像要素そのものは残して中身だけ枠の外に追い出す） */");
    L.push('[class*="Voice_voiceState__"] img[class*="Voice_avatar__"] {');
    L.push("  position: absolute !important; left: 0; bottom: 0; z-index: 3;");
    L.push("  width: " + m.pitch + "px !important; height: 1px !important; box-sizing: border-box !important;");
    L.push("  border: 0 !important; border-radius: 0 !important; margin: 0 !important; padding: 0 !important;");
    L.push("  background: transparent !important; box-shadow: none !important; filter: none !important;");
    L.push("  object-fit: none !important; object-position: -9999px -9999px !important;");
    L.push("}");
    // 動きのタイミング
    var RISE = ".26s", RISE_EASE = "cubic-bezier(.3,1.7,.55,1)";   // 話し始め：下からぴょこっ（少し行き過ぎて戻る）
    var FALL = ".18s", FALL_EASE = "ease-in", FALL_DELAY = ".12s"; // 話し終わり：少し待ってから しゅっ と下がる
    var HOP_DELAY = ".28s";                                        // ぴょこっの後に跳ね・左右反転を始める

    L.push("/* 立ち絵。足元＝ブラウザソースの下端。黙っている間は暗く沈んで、下端から頭だけ出る */");
    L.push('[class*="Voice_voiceState__"]::before {');
    L.push('  content: ""; position: absolute; z-index: 1; left: 0; width: 100%; height: ' + m.spriteH + "px; bottom: 0;");
    L.push("  background: center bottom / contain no-repeat; image-rendering: pixelated;");
    L.push("  /* 喋っているときの画像（--sprite-jump）も重ねて指定し、先に読み込んでおく（切り替わりのちらつき防止）。");
    L.push("     上のレイヤー＝--sprite なので、黙っているときは idle が見える */");
    L.push("  background-image: var(--sprite), var(--sprite-jump);");
    L.push("  filter: brightness(" + dark + ");");
    L.push("  translate: 0 " + m.sink + "px;   /* 上下の出入り（translate プロパティ。scale と分けて指定） */");
    L.push("  scale: 1 1;                  /* 左右反転 */");
    L.push("  /* 話し終わりに戻るとき：少し待って（短い途切れでちらつかないように）しゅっ と下がる */");
    L.push("  transition: translate " + FALL + " " + FALL_EASE + " " + FALL_DELAY + ", filter .15s " + FALL_DELAY + ";");
    L.push("}");
    L.push("/* 話している間：ジャンプの絵になり、明るく、下からぴょこっと全身が飛び出して、小さく跳ね続ける" + (turn ? "。0.8秒で左右を交互に向く" : "") + " */");
    L.push('[class*="Voice_voiceState__"]:has(img[class*="Voice_avatarSpeaking__"])::before {');
    L.push("  filter: brightness(1); translate: 0 0;");
    L.push("  transition: translate " + RISE + " " + RISE_EASE + " 0s, filter .1s 0s;");
    L.push("  background-image: var(--sprite-jump);");   // 喋っているときは jump の画像に差し替え（上がり始めと同時）
    L.push("  animation: pico-hop .8s ease-in-out " + HOP_DELAY + " infinite" + (turn ? ", pico-turn .8s " + HOP_DELAY + " infinite" : "") + ";");
    L.push("}");
    L.push("/* 跳ね：margin-bottom で上下させるので、出入り（translate）や反転（scale）とは干渉しない */");
    L.push("@keyframes pico-hop { 0%,50%,100% { margin-bottom: 0; } 25%,75% { margin-bottom: " + m.hop + "px; } }");
    if (turn) {
      L.push("/* 左右反転（段階的。なめらかに潰れない）。scale プロパティだけを変えるので、上下の出入り（translate）は消えない。");
      L.push("   反転するのは立ち絵だけで、名前は反転しない */");
      L.push("@keyframes pico-turn {");
      L.push("  0%   { scale: 1 1;  animation-timing-function: steps(1, end); }");
      L.push("  50%  { scale: -1 1; animation-timing-function: steps(1, end); }");
      L.push("  100% { scale: 1 1; }");
      L.push("}");
    }

    if (cfg.showName === false) {
      L.push('[class*="Voice_voiceState__"] [class*="Voice_user__"] { display: none !important; }');
    } else {
      L.push("/* 名前（白文字・黒フチ）。ブラウザソースの下端のすぐ上に固定 */");
      L.push('[class*="Voice_voiceState__"] [class*="Voice_user__"] {');
      L.push("  position: absolute !important; z-index: 4; left: 0; width: 100%; margin: 0 !important; padding: 0 !important;");
      L.push("  bottom: " + m.nameGap + "px; text-align: center; background: none !important;");
      L.push("}");
      L.push('[class*="Voice_voiceState__"] [class*="Voice_name__"] {');
      L.push("  background: none !important; padding: 0 !important; margin: 0 !important; border-radius: 0 !important;");
      L.push('  color: #fff !important; font: 900 ' + m.nameFont + 'px/1 "Noto Sans CJK JP","Yu Gothic","Meiryo","Hiragino Sans",sans-serif !important;');
      L.push("  -webkit-text-stroke: " + m.nameStroke + "px #000; paint-order: stroke fill; letter-spacing: 1px; white-space: nowrap;");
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
        L.push(sel + ' [class*="Voice_name__"]::after { content: "' + cssStr(mm.name) + '"; font-size: ' + m.nameFont + "px; }");
      }
    });

    if (cfg.hideUnregistered && act.length) {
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
    baseUrl: baseUrl, spriteUrl: spriteUrl, spriteData: spriteData, spriteSrc: spriteSrc, cspAllowedUrl: cspAllowedUrl,
    defaultConfig: defaultConfig, loadConfig: loadConfig, saveConfig: saveConfig,
    cleanId: cleanId, validId: validId, cleanUrl: cleanUrl,
    metrics: metrics, activeMembers: activeMembers,
    generateCss: generateCss, parseMembersFromCss: parseMembersFromCss
  };
})(window);
