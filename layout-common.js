/* SONIC PICO PARK 配信レイアウト：共通の設定（パーツの位置と大きさ・既定の文字）
   part.html（各パーツ）と layout.html（ジェネレーター）が読み込みます。色・角丸などは layout-common.css。 */
(function (global) {
  "use strict";
  var W = 1920, H = 1080;
  // ゲーム画面：16:9ぴったり（整数）。ここは透明（ゲームキャプチャが見える）
  var GAME = { x: 352, y: 84, w: 1536, h: 864 };
  // 各パーツのOBS上の位置と大きさ（1920×1080 のキャンバス上）
  var PARTS = [
    { id: "frame",   label: "フレーム（ベース・外枠・ゲーム画面の枠）", x: 0,    y: 0,   w: 1920, h: 1080, params: ["base"] },
    { id: "title",   label: "タイトルバッジ",          x: 28,   y: 22,  w: 1332, h: 52,  params: ["title", "font"] },
    { id: "hashtag", label: "ハッシュタグ",            x: 1376, y: 22,  w: 300,  h: 52,  params: ["hashtag", "font"] },
    { id: "clock",   label: "時計（今の時刻）",        x: 1692, y: 22,  w: 196,  h: 52,  params: ["sec", "h12", "font"] },
    { id: "bar",     label: "下のバー＋ネームプレート", x: 348,  y: 958, w: 1544, h: 106, params: ["player", "icon", "font"] },
    { id: "memo",    label: "メモ枠",                  x: 28,   y: 84,  w: 308,  h: 400, params: ["memoHead", "memo", "memoSize", "font"] }
  ];
  // OBSには作らない場所（ゲームキャプチャ・Discord話者オーバーレイ・VTube Studio）
  var SLOTS = [
    { id: "game",    label: "ゲームキャプチャ（透明の窓。16:9）", x: GAME.x, y: GAME.y, w: GAME.w, h: GAME.h },
    { id: "speaker", label: "Discord話者オーバーレイ（StreamKit のブラウザソース。バーの中）", x: 612, y: 964, w: 1236, h: 100 },
    { id: "avatar",  label: "VTube Studio のアバター用スペース（何も作りません。フレームに重ねてOK）", x: 0, y: 500, w: 340, h: 580 }
  ];
  var DEFAULTS = {
    title: "SONIC PICO PARK", hashtag: "#ピコパコラボ", player: "PLAYER1", icon: "blue",
    memoHead: "MEMO", memo: "ここに自由にメモを書けます。\n（ルール・今日の予定・告知など）", memoSize: 24,
    font: "rounded", sec: false, h12: false, base: true
  };
  var STORAGE_KEY = "pico-layout-v1";

  function load() {
    var d = Object.assign({}, DEFAULTS);
    try { var c = JSON.parse(global.localStorage.getItem(STORAGE_KEY) || "null"); if (c && typeof c === "object") Object.keys(DEFAULTS).forEach(function (k) { if (typeof c[k] === typeof DEFAULTS[k]) d[k] = c[k]; }); } catch (e) {}
    return d;
  }
  function save(c) { try { global.localStorage.setItem(STORAGE_KEY, JSON.stringify(c)); } catch (e) {} }

  // パーツごとのURL（クエリ）。既定値と同じものは省略する
  function partUrl(base, id, cfg) {
    var p = PARTS.filter(function (x) { return x.id === id; })[0];
    var q = ["p=" + id];
    p.params.forEach(function (k) {
      var v = cfg[k];
      if (v === DEFAULTS[k]) return;
      q.push(k + "=" + encodeURIComponent(typeof v === "boolean" ? (v ? "1" : "0") : v));
    });
    return base + "part.html?" + q.join("&");
  }
  function parseParams(search) {
    var u = new URLSearchParams(search), o = Object.assign({}, DEFAULTS);
    Object.keys(DEFAULTS).forEach(function (k) {
      if (!u.has(k)) return;
      var v = u.get(k);
      if (typeof DEFAULTS[k] === "boolean") o[k] = v === "1" || v === "true";
      else if (typeof DEFAULTS[k] === "number") { var n = Number(v); if (isFinite(n)) o[k] = n; }
      else o[k] = v;
    });
    o.part = u.get("p") || "";
    return o;
  }
  // 文字がはみ出すときは、はみ出さない大きさまで小さくする
  function fitText(el, maxW, minPx) {
    var size = parseFloat(getComputedStyle(el).fontSize) || 20;
    el.style.whiteSpace = "nowrap";
    while (el.scrollWidth > maxW && size > (minPx || 10)) { size -= 1; el.style.fontSize = size + "px"; }
  }
  // 文字のフォントの指定（overlay.js の FONTS と font-faces.js を使う）
  function applyFont(id) {
    var P = global.PicoOverlay;
    var f = P && P.FONTS.filter(function (x) { return x.id === id; })[0];
    if (!f || id === "custom") f = P.FONTS.filter(function (x) { return x.id === "rounded"; })[0];
    var css = "";
    if (f.google && global.PICO_FONT_FACES && global.PICO_FONT_FACES[f.google]) css += global.PICO_FONT_FACES[f.google];
    css += ":root{--font:" + f.stack + ";--font-weight:" + (f.weight || 800) + "}";
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    return f;
  }

  global.PicoLayout = { W: W, H: H, GAME: GAME, PARTS: PARTS, SLOTS: SLOTS, DEFAULTS: DEFAULTS, STORAGE_KEY: STORAGE_KEY,
    load: load, save: save, partUrl: partUrl, parseParams: parseParams, fitText: fitText, applyFont: applyFont };
})(window);
