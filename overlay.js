/* PICO PARK風 Discord話者オーバーレイ — CSS生成ロジック（ファンメイドの非公式ツール）
   index.html（ジェネレーター）と test.html（テスト画面）の両方から読み込まれます。 */
(function (global) {
  "use strict";

  // ---- 立ち絵の一覧 ----------------------------------------------------------
  // 立ち絵を増やすには、sprites/ に PNG を置いて、ここに1行足すだけです。
  var SPRITES = [
    { id: "member1", label: "キャラ1（仮：ピンク）" },
    { id: "member2", label: "キャラ2（仮：赤）" },
    { id: "member3", label: "キャラ3（仮：オレンジ）" },
    { id: "member4", label: "キャラ4（仮：青）" }
  ];
  var MAX_MEMBERS = 10;
  var STORAGE_KEY = "pico-overlay-config-v1";
  var FALLBACK_BASE = "https://mizuno-kazunari.github.io/pico-park-discord-overlay/";

  // 生成CSSが参照する立ち絵のURL（絶対URL）。github.io 上で開いていればそのURL、フォークや手元ではフォールバック。
  function baseUrl() {
    var l = global.location;
    if (l && /\.github\.io$/.test(l.hostname)) {
      return l.origin + l.pathname.replace(/[^\/]*$/, "");
    }
    return FALLBACK_BASE;
  }
  function spriteUrl(id) { return baseUrl() + "sprites/" + id + ".png"; }

  function defaultConfig() {
    return {
      members: [
        { name: "", id: "", sprite: "member1", customUrl: "" },
        { name: "", id: "", sprite: "member2", customUrl: "" }
      ],
      sinkRatio: 0.5,   // 黙っているとき沈む量（立ち絵の高さに対する割合）
      dark: 0.5,        // 黙っているときの明るさ
      scale: 1,         // 全体の大きさの倍率
      showIcon: false,          // Discordアイコンを四角の中に表示する（初期はOFF）
      showSquares: true,        // 立ち絵が沈む白い四角を表示する
      showName: true,
      replaceName: true,        // 入力した名前でStreamKitの表示名を置き換える
      hideUnregistered: false
    };
  }

  function loadConfig() {
    var d = defaultConfig();
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return d;
      var c = JSON.parse(raw);
      var out = Object.assign({}, d, c);
      if (!Array.isArray(out.members) || !out.members.length) out.members = d.members;
      out.members = out.members.slice(0, MAX_MEMBERS).map(function (m) {
        return { name: String(m.name || ""), id: String(m.id || ""), sprite: String(m.sprite || "none"), customUrl: String(m.customUrl || "") };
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
    return /^https:\/\/[^\s"'()\\]+$/.test(s) ? s : "";
  }
  function num(v, lo, hi, def) { v = Number(v); return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def; }

  function metrics(cfg) {
    var s = num(cfg.scale, 0.3, 2, 1);
    var r = function (v) { return Math.max(1, Math.round(v * s)); };
    var spriteH = r(275);
    return {
      s: s, pitch: r(371), sqH: r(354), vb: r(14), hb: r(6), spriteH: spriteH,
      sink: Math.round(spriteH * num(cfg.sinkRatio, 0, 1, 0.5)),
      nameFont: r(46), nameStroke: r(7), nameGap: r(17), hop: r(11)
    };
  }

  // 登録できる（IDが正しい）メンバーだけを返す
  function activeMembers(cfg) {
    return cfg.members.map(function (m) {
      return { name: String(m.name || "").trim(), id: cleanId(m.id), sprite: m.sprite, customUrl: m.customUrl };
    }).filter(function (m) { return validId(m.id); });
  }

  // ---- CSS生成 -------------------------------------------------------------
  function generateCss(cfg) {
    var m = metrics(cfg);
    var dark = num(cfg.dark, 0, 1, 0.5);
    var L = [];
    L.push("/* PICO PARK風 Discord話者オーバーレイ（ファンメイドの非公式ツール）");
    L.push("   ジェネレーター: " + baseUrl() + " */");
    L.push('html, body { background: transparent !important; overflow: hidden !important; margin: 0 !important; }');
    L.push('[class*="Voice_voiceStates__"] {');
    L.push("  display: flex !important; flex-direction: row !important; gap: 0 !important; align-items: flex-end;");
    L.push("  list-style: none; margin: 0 !important; padding: 0 !important; height: 100vh; box-sizing: border-box;");
    L.push("}");
    L.push("/* 1人ぶんの枠。下方向だけクリップ（四角の下にはみ出した立ち絵を隠す） */");
    L.push('[class*="Voice_voiceState__"] {');
    L.push("  --sprite: none;");
    L.push("  position: relative !important; flex: 0 0 " + m.pitch + "px; width: " + m.pitch + "px !important; height: 100% !important;");
    L.push("  margin: 0 !important; padding: 0 !important; display: block !important;");
    L.push("  clip-path: inset(-2000px -2000px 0 -2000px);");
    L.push("}");
    L.push("/* 白い四角（立ち絵が後ろに沈むステージ。Discordアイコンを出す設定のときは中に表示） */");
    L.push('[class*="Voice_voiceState__"] img[class*="Voice_avatar__"] {');
    L.push("  position: absolute !important; left: 0; bottom: 0; z-index: 3;");
    L.push("  width: " + (m.pitch + m.vb) + "px !important; height: " + m.sqH + "px !important; box-sizing: border-box !important;");
    L.push("  border: solid #000 !important; border-width: " + m.hb + "px " + m.vb + "px " + m.hb + "px " + m.vb + "px !important;");
    L.push("  border-radius: 0 !important; margin: 0 !important; padding: 0 !important;");
    L.push("  background: #fff !important; object-fit: contain; box-shadow: none !important; filter: none !important;");
    L.push("}");
    if (!cfg.showIcon) {
      L.push("/* アイコンは非表示（IDの判定と発話の検出のため、画像要素そのものは残して中身だけ枠の外に追い出す） */");
      L.push('[class*="Voice_voiceState__"] img[class*="Voice_avatar__"] { object-fit: none !important; object-position: -9999px -9999px !important; }');
    }
    if (cfg.showSquares === false) {
      L.push("/* 四角は非表示（枠と白地を透明に）。立ち絵は四角の上辺があった線の下に沈んで隠れる */");
      L.push('[class*="Voice_voiceState__"] img[class*="Voice_avatar__"] { border-color: transparent !important; background: transparent !important; }');
    }
    L.push("/* 立ち絵（四角の後ろ）。黙っている間は暗く沈んで頭だけ出る */");
    L.push('[class*="Voice_voiceState__"]::before {');
    L.push('  content: ""; position: absolute; z-index: 1; left: 0; width: 100%; height: ' + m.spriteH + "px; bottom: " + m.sqH + "px;");
    L.push("  background: var(--sprite) center bottom / contain no-repeat; image-rendering: pixelated;");
    L.push("  filter: brightness(" + dark + "); transform: translateY(" + m.sink + "px);");
    if (cfg.showSquares === false) L.push("  clip-path: inset(-2000px -2000px " + m.sink + "px -2000px);");
    L.push("  transition: transform .18s cubic-bezier(.3,1.6,.5,1), filter .12s;");
    L.push("}");
    L.push("/* 話している間：明るく、ぴょこっと全身が飛び出し、小さく跳ね続ける */");
    L.push('[class*="Voice_voiceState__"]:has(img[class*="Voice_avatarSpeaking__"])::before {');
    L.push("  filter: brightness(1); transform: translateY(0); animation: pico-hop .5s ease-in-out .18s infinite;");
    if (cfg.showSquares === false) L.push("  clip-path: inset(-2000px -2000px -2000px -2000px);");
    L.push("}");
    L.push("@keyframes pico-hop { 0%,100% { margin-bottom: 0; } 50% { margin-bottom: " + m.hop + "px; } }");

    if (cfg.showName === false) {
      L.push('[class*="Voice_voiceState__"] [class*="Voice_user__"] { display: none !important; }');
    } else {
      L.push("/* 名前（白文字・黒フチ）。四角のすぐ上に固定 */");
      L.push('[class*="Voice_voiceState__"] [class*="Voice_user__"] {');
      L.push("  position: absolute !important; z-index: 4; left: 0; width: 100%; margin: 0 !important; padding: 0 !important;");
      L.push("  bottom: " + (m.sqH + m.nameGap) + "px; text-align: center; background: none !important;");
      L.push("}");
      L.push('[class*="Voice_voiceState__"] [class*="Voice_name__"] {');
      L.push("  background: none !important; padding: 0 !important; margin: 0 !important; border-radius: 0 !important;");
      L.push('  color: #fff !important; font: 900 ' + m.nameFont + 'px/1 "Noto Sans CJK JP","Yu Gothic","Meiryo","Hiragino Sans",sans-serif !important;');
      L.push("  -webkit-text-stroke: " + m.nameStroke + "px #000; paint-order: stroke fill; letter-spacing: 1px; white-space: nowrap;");
      L.push("}");
    }

    var act = activeMembers(cfg);
    act.forEach(function (mm) {
      var sel = '[class*="Voice_voiceState__"]:has(img[src*="/avatars/' + mm.id + '/"])';
      L.push("");
      L.push("/* member: " + commentStr(mm.name) + " | " + mm.id + " */");
      var url = "";
      if (mm.sprite === "custom") url = cleanUrl(mm.customUrl);
      else if (SPRITES.some(function (s) { return s.id === mm.sprite; })) url = spriteUrl(mm.sprite);
      if (url) L.push(sel + ' { --sprite: url("' + url + '"); }');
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
    baseUrl: baseUrl, spriteUrl: spriteUrl,
    defaultConfig: defaultConfig, loadConfig: loadConfig, saveConfig: saveConfig,
    cleanId: cleanId, validId: validId, cleanUrl: cleanUrl,
    metrics: metrics, activeMembers: activeMembers,
    generateCss: generateCss, parseMembersFromCss: parseMembersFromCss
  };
})(window);
