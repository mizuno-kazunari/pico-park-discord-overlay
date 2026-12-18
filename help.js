
(function () {
  "use strict";
  var M = 8;
  function tipOf(h) { return h.querySelector(":scope > .tip"); }
  function fillCssTip() {
    var t = document.getElementById("cssTip"), n = window.PicoHelpNotes;
    if (!t || !n) return;
    var html = (n.css || "") + (n.size ? "<br>" + n.size : "");
    if (t.innerHTML !== html) t.innerHTML = html;
  }
  function place(h) {
    var tip = tipOf(h); if (!tip) return;
    fillCssTip();
    tip.style.left = "0px"; tip.style.top = "0px";
    var r = h.getBoundingClientRect();
    var vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    var tw = tip.offsetWidth, th = tip.offsetHeight;
    var left = r.left + r.width / 2 - tw / 2;
    left = Math.max(M, Math.min(left, vw - tw - M));
    var top = r.bottom + 6;
    if (top + th > vh - M) {
      var above = r.top - 6 - th;
      if (above >= M) top = above;
      else top = Math.max(M, vh - th - M);
    }
    tip.style.left = Math.round(left) + "px";
    tip.style.top = Math.round(top) + "px";
  }
  function helpFrom(e) { var t = e.target; return t && t.closest ? t.closest(".help") : null; }
  document.addEventListener("mouseover", function (e) { var h = helpFrom(e); if (h) place(h); });
  document.addEventListener("focusin", function (e) { var h = helpFrom(e); if (h) place(h); });
  // 「？」はラベルの中にあるので、押してもチェックやラジオが切り替わらないようにする（タップで開閉）
  document.addEventListener("click", function (e) {
    var h = helpFrom(e);
    document.querySelectorAll(".help.open").forEach(function (o) { if (o !== h) o.classList.remove("open"); });
    if (!h) return;
    if (h.contains(e.target) && e.target.closest(".tip")) return; // ツールチップ内のリンクはそのまま
    e.preventDefault(); e.stopPropagation();
    h.classList.toggle("open");
    if (h.classList.contains("open")) place(h);
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      document.querySelectorAll(".help.open").forEach(function (o) { o.classList.remove("open"); });
      if (document.activeElement && document.activeElement.classList.contains("help")) document.activeElement.blur();
    }
  });
  function replace() { document.querySelectorAll(".help:hover, .help:focus").forEach(place); }
  window.addEventListener("scroll", replace, true);
  window.addEventListener("resize", replace);
  fillCssTip();
})();
