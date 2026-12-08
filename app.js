(function () {
  "use strict";
  var P = window.PicoOverlay;
  var cfg = P.loadConfig();
  var $ = function (id) { return document.getElementById(id); };
  var rowsEl = $("rows"), out = $("out"), preview = $("preview");

  function persist() {
    P.saveConfig(cfg);
    var css = P.generateCss(cfg);
    out.value = css;
    renderSize();
    try { preview.contentWindow.postMessage("pico-refresh", location.origin); } catch (e) {}
  }

  function renderSize() {
    var m = P.metrics(cfg);
    var n = Math.max(2, cfg.members.length);
    var w = m.pitch * n, h = m.spriteH + m.hop + 20;
    $("size").innerHTML = "OBSのブラウザソースの<b>推奨サイズ</b>：幅 <b>" + w + "</b> px（" + m.pitch + "px × 人数）／高さ <b>" + h +
      "</b> px　※ボイスチャンネルに同時にいる最大人数ぶんの幅にしてください。";
  }

  function buildRows() {
    rowsEl.innerHTML = "";
    var head = document.createElement("div"); head.className = "row head";
    head.innerHTML = "<div></div><div>表示名（Discord名）</div><div>Discord ID（数字）</div><div>キャラ</div><div></div>";
    rowsEl.appendChild(head);
    cfg.members.forEach(function (m, i) {
      var r = document.createElement("div"); r.className = "row";
      var num = document.createElement("div"); num.className = "num"; num.textContent = i + 1;

      var name = document.createElement("input"); name.type = "text"; name.placeholder = "例：かずなり"; name.value = m.name; name.maxLength = 30;
      name.oninput = function () { m.name = name.value; persist(); };

      var id = document.createElement("input"); id.type = "text"; id.placeholder = "例：123456789012345678"; id.value = m.id;
      id.inputMode = "numeric"; id.autocomplete = "off";
      function checkId() { var c = P.cleanId(id.value); id.classList.toggle("bad", !!id.value && !P.validId(c)); }
      id.oninput = function () { m.id = id.value; checkId(); persist(); };
      id.onblur = function () { var c = P.cleanId(id.value); if (c !== id.value) { id.value = c; m.id = c; checkId(); persist(); } };
      checkId();

      var spr = document.createElement("div"); spr.className = "spr";
      var thumb = document.createElement("img"); thumb.alt = "";
      var sel = document.createElement("select");
      P.SPRITES.forEach(function (s) { var o = document.createElement("option"); o.value = s.id; o.textContent = s.label; sel.appendChild(o); });
      [["none", "立ち絵なし"], ["custom", "カスタムURL…"]].forEach(function (p) { var o = document.createElement("option"); o.value = p[0]; o.textContent = p[1]; sel.appendChild(o); });
      sel.value = m.sprite;
      if (sel.value !== m.sprite) { sel.value = "none"; m.sprite = "none"; }
      var url = document.createElement("input"); url.type = "text"; url.className = "custom-url"; url.placeholder = "黙っているとき：https://…/idle.png（透過PNG）"; url.value = m.customUrl;
      var urlJ = document.createElement("input"); urlJ.type = "text"; urlJ.className = "custom-url"; urlJ.placeholder = "喋っているとき：https://…/jump.png（空なら上と同じ）"; urlJ.value = m.customJumpUrl || "";
      var hint = document.createElement("div"); hint.className = "custom-hint";
      hint.textContent = "片方だけ入れた場合は、その画像が両方に使われます。";
      function sync() {
        var isC = m.sprite === "custom";
        url.style.display = urlJ.style.display = isC ? "" : "none";
        hint.style.display = isC && (!m.customUrl !== !m.customJumpUrl) ? "" : "none";
        if (isC) {
          thumb.src = P.cleanUrl(m.customUrl) || P.cleanUrl(m.customJumpUrl) || "";
          url.classList.toggle("bad", !!m.customUrl && !P.cleanUrl(m.customUrl));
          urlJ.classList.toggle("bad", !!m.customJumpUrl && !P.cleanUrl(m.customJumpUrl));
        }
        else if (m.sprite === "none") thumb.removeAttribute("src");
        else thumb.src = P.spriteUrl(m.sprite, "idle");
        thumb.style.visibility = thumb.getAttribute("src") ? "visible" : "hidden";
      }
      sel.onchange = function () { m.sprite = sel.value; sync(); persist(); };
      url.oninput = function () { m.customUrl = url.value; sync(); persist(); };
      urlJ.oninput = function () { m.customJumpUrl = urlJ.value; sync(); persist(); };
      spr.appendChild(thumb); spr.appendChild(sel);
      var wrap = document.createElement("div"); wrap.appendChild(spr); wrap.appendChild(url); wrap.appendChild(urlJ); wrap.appendChild(hint);
      sync();

      var del = document.createElement("button"); del.type = "button"; del.className = "danger"; del.textContent = "✕"; del.title = "この行を削除";
      del.onclick = function () { cfg.members.splice(i, 1); if (!cfg.members.length) cfg.members.push({ name: "", id: "", sprite: "blue", customUrl: "", customJumpUrl: "" }); buildRows(); persist(); updateMsg(); };

      [num, name, id, wrap, del].forEach(function (e) { r.appendChild(e); });
      rowsEl.appendChild(r);
    });
    updateMsg();
  }

  function updateMsg() {
    var bad = cfg.members.filter(function (m) { return (m.id || m.name) && !P.validId(P.cleanId(m.id)); }).length;
    $("msg").textContent = bad ? "IDが空または不正な行が " + bad + " 件あります（CSSには入りません）" : "";
    $("add").disabled = cfg.members.length >= P.MAX_MEMBERS;
  }

  $("add").onclick = function () {
    if (cfg.members.length >= P.MAX_MEMBERS) return;
    var next = P.SPRITES[cfg.members.length % P.SPRITES.length].id;
    cfg.members.push({ name: "", id: "", sprite: next, customUrl: "", customJumpUrl: "" });
    buildRows(); persist();
  };
  $("clear").onclick = function () {
    if (!confirm("入力した内容をすべて消します。よろしいですか？")) return;
    cfg = P.defaultConfig(); bindOptions(); buildRows(); persist();
  };

  function bindOptions() {
    [["turn"], ["showName"], ["replaceName"], ["hideUnregistered"]].forEach(function (k) {
      var el = $(k[0]); el.checked = !!cfg[k[0]];
      el.onchange = function () { cfg[k[0]] = el.checked; persist(); };
    });
    [["sinkRatio", "sinkVal", function (v) { return Math.round(v * 100) + "%"; }],
     ["dark", "darkVal", function (v) { return Math.round(v * 100) + "%"; }],
     ["scale", "scaleVal", function (v) { return "×" + Number(v).toFixed(2); }]].forEach(function (k) {
      var el = $(k[0]), lab = $(k[1]); el.value = cfg[k[0]]; lab.textContent = k[2](el.value);
      el.oninput = function () { cfg[k[0]] = Number(el.value); lab.textContent = k[2](el.value); persist(); };
    });
  }

  $("copy").onclick = function () {
    var done = function () { var s = $("copyMsg"); s.textContent = "コピーしました！"; setTimeout(function () { s.textContent = ""; }, 2500); };
    var fallback = function () { out.removeAttribute("readonly"); out.select(); try { document.execCommand("copy"); done(); } catch (e) {} out.setAttribute("readonly", ""); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out.value).then(done, fallback); else fallback();
  };

  // プレビュー：iframeを横幅に合わせて縮小表示
  function fitPreview() {
    var wrap = $("previewWrap"), W = 1500, H = 700, k = Math.min(1, wrap.clientWidth / W);
    preview.style.width = W + "px"; preview.style.height = H + "px";
    preview.style.transform = "scale(" + k + ")"; wrap.style.height = Math.round(H * k) + "px";
  }
  window.addEventListener("resize", fitPreview); fitPreview();

  bindOptions(); buildRows(); persist();
})();
