(function () {
  "use strict";
  var L = window.PicoLayout, P = window.PicoOverlay;
  var cfg = L.load();
  var $ = function (id) { return document.getElementById(id); };
  var base = P.baseUrl();
  // OBSに貼るURLの先頭：github.io 上で開いていればそのURL、手元ではフォールバック
  function urlBase() { return base; }

  // 入力欄
  ["title", "hashtag", "player", "memoHead", "memo", "memoSize", "font", "icon", "h12", "sec", "base"].forEach(function (k) {
    var el = $(k);
    if (k === "font") P.FONTS.filter(function (f) { return f.id !== "custom"; }).forEach(function (f) { var o = document.createElement("option"); o.value = f.id; o.textContent = f.label; el.appendChild(o); });
    if (k === "icon") P.SPRITES.forEach(function (s) { var o = document.createElement("option"); o.value = s.id; o.textContent = s.label; el.appendChild(o); });
    if (typeof L.DEFAULTS[k] === "boolean") { el.checked = !!cfg[k]; el.onchange = function () { cfg[k] = el.checked; update(); }; }
    else { el.value = cfg[k]; el.oninput = function () { cfg[k] = typeof L.DEFAULTS[k] === "number" ? Number(el.value) : el.value; update(); }; }
  });

  function row(cells) { var tr = document.createElement("tr"); cells.forEach(function (c) { var td = document.createElement("td"); if (c.cls) td.className = c.cls; if (c.node) td.appendChild(c.node); else td.textContent = c.t; tr.appendChild(td); }); return tr; }
  function renderTables() {
    var tb = $("partsTable").tBodies[0]; tb.innerHTML = "";
    L.PARTS.forEach(function (p) {
      var url = L.partUrl(urlBase(), p.id, cfg);
      var box = document.createElement("div");
      var inp = document.createElement("input"); inp.type = "text"; inp.readOnly = true; inp.className = "url"; inp.value = url; inp.onclick = function () { inp.select(); };
      var btn = document.createElement("button"); btn.type = "button"; btn.className = "small"; btn.textContent = "コピー";
      btn.onclick = function () { inp.select(); (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { btn.textContent = "コピーしました"; setTimeout(function () { btn.textContent = "コピー"; }, 1800); }, function () { try { document.execCommand("copy"); } catch (e) {} }); };
      box.appendChild(inp); box.appendChild(btn);
      tb.appendChild(row([{ t: p.label }, { t: p.x, cls: "num" }, { t: p.y, cls: "num" }, { t: p.w, cls: "num" }, { t: p.h, cls: "num" }, { node: box }]));
    });
    var sb = $("slotsTable").tBodies[0]; sb.innerHTML = "";
    L.SLOTS.forEach(function (s) { sb.appendChild(row([{ t: s.label }, { t: s.x, cls: "num" }, { t: s.y, cls: "num" }, { t: s.w, cls: "num" }, { t: s.h, cls: "num" }])); });
  }
  var timer = 0;
  function update() {
    L.save(cfg);
    $("memoSizeVal").textContent = cfg.memoSize + "px";
    renderTables();
    clearTimeout(timer); timer = setTimeout(refreshPreview, 300);
  }
  function refreshPreview() {
    var w = $("prevWrap"), f = $("prev"), k = w.clientWidth / 1920;
    f.style.transform = "scale(" + k + ")"; w.style.height = Math.round(1080 * k) + "px";
    f.src = "composite.html?game=checker&_=" + Date.now();
  }
  window.addEventListener("resize", function () { var w = $("prevWrap"), k = w.clientWidth / 1920; $("prev").style.transform = "scale(" + k + ")"; w.style.height = Math.round(1080 * k) + "px"; });
  update();
})();
