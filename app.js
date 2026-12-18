(function () {
  "use strict";
  var P = window.PicoOverlay;
  var cfg = P.loadConfig();
  var $ = function (id) { return document.getElementById(id); };
  var rowsEl = $("rows"), out = $("out"), preview = $("preview");

  // 「？」の中の説明（画面には出さず、ツールチップにだけ入れる）
  var helpNotes = { css: "", size: "", custom: "片方だけ入れた場合は、その画像が両方に使われます。",
    avatar: "位置を固定＋アイコン表示のときに、抜けている間のカードに出すアイコンです。" };
  window.PicoHelpNotes = helpNotes;

  function persist() {
    P.saveConfig(cfg);
    var css = P.generateCss(cfg);
    out.value = css;
    var kb = new Blob([css]).size / 1024;
    var embedded = (css.match(/data:image\//g) || []).length;
    $("cssInfo").textContent = "CSSのサイズ：約 " + (kb >= 100 ? Math.round(kb) : kb.toFixed(1)) + " KB（埋め込まれた画像 " + embedded + " 個）";
    helpNotes.css = "立ち絵はCSSの中に画像データとして入っているので、OBSではこのCSSを貼るだけで表示されます。";
    renderSize();
    fitPreview();
    try { preview.contentWindow.postMessage("pico-refresh", location.origin); } catch (e) {}
  }

  function recommendedHeight(m) {
    var h = m.spriteH + m.hop + 20;
    // アイコンあり：下にアイコンのカード（スロット幅いっぱいの正方形）があり、立ち絵はその上に出る
    if (cfg.showIcon === true) h += m.card;
    return h;
  }

  function renderSize() {
    var m = P.metrics(cfg);
    var n = Math.max(2, cfg.members.length);
    if (cfg.fixedSlots === true) n = Math.max(1, Math.min(P.FIXED_MAX, P.activeMembers(cfg).length));
    var gapPx = cfg.layout === "spread" ? 0 : Math.min(P.MAX_GAP, Math.max(P.MIN_GAP, Math.round(Number(cfg.gap) || 0)));
    var need = m.pitch * n + gapPx * (n - 1), h = recommendedHeight(m);
    var maxN = Math.floor((P.DESIGN_W + gapPx) / (m.pitch + gapPx));
    $("size").innerHTML = "OBSのブラウザソースの<b>推奨サイズ</b>：幅 <b>" + P.DESIGN_W + "</b> px／高さ <b>" + h +
      "</b> px" + (cfg.showIcon === true ? "（アイコンあり：アイコンのカード " + m.card + "px ＋ 立ち絵 " + m.spriteH + "px ＋ 跳ね・ぴょこっの余裕）" : "") + "　（1人分の幅 " + m.pitch + "px" + (gapPx ? " ＋ 間のスペース " + gapPx + "px" : "") + " × " + (cfg.fixedSlots === true ? "固定の場所 " : "登録 ") + n + "人 ＝ 横に必要な幅 " + need + "px。幅 " + P.DESIGN_W + "px なら最大 " + maxN +
      "人まで並びます）";
    helpNotes.size = "※配置（左詰め・右詰め・中央から等間隔・横幅いっぱいに等間隔）は、このブラウザソースの幅全体を基準に決まります。";
  }

  function buildRows() {
    rowsEl.innerHTML = "";
    var head = document.createElement("div"); head.className = "row head";
    head.innerHTML = "<div>順番</div><div>表示名（Discord名）</div><div>Discord ID（数字）</div><div>キャラ</div><div class=\"avatar-head\">抜けている間のアイコン </div><div></div>";
    head.querySelector(".avatar-head").appendChild(helpIcon(function () { return helpNotes.avatar; }, "抜けている間のアイコンの説明"));
    rowsEl.appendChild(head);
    cfg.members.forEach(function (m, i) {
      var r = document.createElement("div"); r.className = "row";
      var num = document.createElement("div"); num.className = "num";
      var numTxt = document.createElement("span"); numTxt.textContent = i + 1;
      // 並べ替え（位置を固定するときは、この順番＝左からの場所の順番）
      var up = document.createElement("button"); up.type = "button"; up.className = "mv"; up.textContent = "▲"; up.title = "1つ上へ（左へ）";
      var dn = document.createElement("button"); dn.type = "button"; dn.className = "mv"; dn.textContent = "▼"; dn.title = "1つ下へ（右へ）";
      up.disabled = i === 0; dn.disabled = i === cfg.members.length - 1;
      function move(d) {
        var j = i + d; if (j < 0 || j >= cfg.members.length) return;
        var t = cfg.members[i]; cfg.members[i] = cfg.members[j]; cfg.members[j] = t;
        buildRows(); persist();
      }
      up.onclick = function () { move(-1); }; dn.onclick = function () { move(1); };
      [up, numTxt, dn].forEach(function (e) { num.appendChild(e); });

      var name = document.createElement("input"); name.type = "text"; name.placeholder = "例：かずなり"; name.value = m.name; name.maxLength = 30;
      name.oninput = function () { m.name = name.value; persist(); updateMsg(); };

      var id = document.createElement("input"); id.type = "text"; id.placeholder = "例：123456789012345678"; id.value = m.id;
      id.inputMode = "numeric"; id.autocomplete = "off";
      function checkId() { var c = P.cleanId(id.value); id.classList.toggle("bad", !!id.value && !P.validId(c)); }
      id.oninput = function () { m.id = id.value; checkId(); persist(); updateMsg(); };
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
      hint.appendChild(document.createTextNode("片方だけのときは "));
      hint.appendChild(helpIcon(function () { return helpNotes.custom; }, "カスタムURLの説明"));
      var cspWarn = document.createElement("div"); cspWarn.className = "custom-warn";
      cspWarn.innerHTML = "⚠ このURLの画像は、OBS（Discord StreamKit）では表示されない可能性が高いです。StreamKitはセキュリティ設定（CSP）で、i.imgur.com・cdn.discordapp.com・media.discordapp.net など一部の画像置き場以外からの画像をブロックします。github.io やほとんどのサイトは表示されません。<b>下の「ファイルを選ぶ」でPCの画像を読み込む</b>と、CSSに画像データとして埋め込まれるので確実に表示されます。";

      // ローカル画像の読み込み（data: URI として CSS に埋め込む）
      function fileRow(label, key) {
        var box = document.createElement("div"); box.className = "file-row";
        var lab = document.createElement("span"); lab.textContent = label + "：";
        var inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/png,image/webp,image/gif,image/jpeg";
        var st = document.createElement("span"); st.className = "file-state";
        var clr = document.createElement("button"); clr.type = "button"; clr.textContent = "解除"; clr.className = "small";
        function showState() {
          var d = m[key];
          st.textContent = d ? "読み込み済み（" + Math.round(d.length * 3 / 4 / 1024) + " KB）" : "未選択";
          clr.style.display = d ? "" : "none";
        }
        inp.onchange = function () {
          var f = inp.files && inp.files[0]; if (!f) return;
          if (f.size > 2 * 1024 * 1024) { alert("画像が大きすぎます（2MBまで）。小さくしてから読み込んでください。"); inp.value = ""; return; }
          var fr = new FileReader();
          fr.onload = function () { m[key] = String(fr.result || ""); showState(); sync(); persist(); };
          fr.readAsDataURL(f);
        };
        clr.onclick = function () { m[key] = ""; inp.value = ""; showState(); sync(); persist(); };
        showState();
        [lab, inp, st, clr].forEach(function (e) { box.appendChild(e); });
        return box;
      }
      function pickButton(label, key) {
        var box = document.createElement("div"); box.className = "file-row custom-pick";
        var inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/png,image/webp,image/gif,image/jpeg";
        inp.hidden = true; inp.style.display = "none";
        var btn = document.createElement("button"); btn.type = "button"; btn.className = "small"; btn.textContent = label;
        btn.onclick = function () { inp.click(); };
        var clr = document.createElement("button"); clr.type = "button"; clr.textContent = "解除"; clr.className = "small";
        function showState() { clr.style.display = m[key] ? "" : "none"; }
        inp.onchange = function () {
          var f = inp.files && inp.files[0]; if (!f) return;
          if (f.size > 2 * 1024 * 1024) { alert("画像が大きすぎます（2MBまで）。小さくしてから読み込んでください。"); inp.value = ""; return; }
          var fr = new FileReader();
          fr.onload = function () { m[key] = String(fr.result || ""); showState(); sync(); persist(); };
          fr.readAsDataURL(f);
        };
        clr.onclick = function () { m[key] = ""; inp.value = ""; showState(); sync(); persist(); };
        showState();
        [btn, inp, clr].forEach(function (e) { box.appendChild(e); });
        return box;
      }
      var fileI = pickButton("画像選択", "customData");
      var fileJ = pickButton("画像選択", "customJumpData");

      function sync() {
        var isC = m.sprite === "custom";
        [url, urlJ, fileI, fileJ].forEach(function (e) { e.style.display = isC ? "" : "none"; });
        var idleSrc = P.cleanUrl(m.customData) || P.cleanUrl(m.customUrl);
        var jumpSrc = P.cleanUrl(m.customJumpData) || P.cleanUrl(m.customJumpUrl);
        hint.style.display = isC && (!idleSrc !== !jumpSrc) ? "" : "none";
        var blocked = isC && ((!m.customData && m.customUrl && !P.cspAllowedUrl(m.customUrl)) ||
                              (!m.customJumpData && m.customJumpUrl && !P.cspAllowedUrl(m.customJumpUrl)));
        cspWarn.style.display = blocked ? "" : "none";
        if (isC) {
          thumb.src = idleSrc || jumpSrc || "";
          url.classList.toggle("bad", !!m.customUrl && !P.cleanUrl(m.customUrl));
          urlJ.classList.toggle("bad", !!m.customJumpUrl && !P.cleanUrl(m.customJumpUrl));
        }
        else if (m.sprite === "none") thumb.removeAttribute("src");
        else thumb.src = P.spriteSrc(m.sprite, "idle");
        thumb.style.visibility = thumb.getAttribute("src") ? "visible" : "hidden";
      }
      sel.onchange = function () { m.sprite = sel.value; sync(); persist(); };
      url.oninput = function () { m.customUrl = url.value; sync(); persist(); };
      urlJ.oninput = function () { m.customJumpUrl = urlJ.value; sync(); persist(); };
      spr.appendChild(thumb); spr.appendChild(sel);
      var wrap = document.createElement("div");
      wrap.appendChild(spr);
      sync();

      var del = document.createElement("button"); del.type = "button"; del.className = "danger"; del.textContent = "削除"; del.title = "この行を削除";
      del.onclick = function () { cfg.members.splice(i, 1); if (!cfg.members.length) cfg.members.push({ name: "", id: "", sprite: "blue", customUrl: "", customJumpUrl: "" }); buildRows(); persist(); updateMsg(); };

      [num, name, id, wrap, avatarBox(m), del].forEach(function (e) { r.appendChild(e); });
      rowsEl.appendChild(r);

      var extra = document.createElement("div"); extra.className = "custom-extra";
      function customLine(label, field, pick) {
        var line = document.createElement("div"); line.className = "custom-line";
        var lab = document.createElement("span"); lab.className = "custom-lab"; lab.textContent = label;
        [lab, field, pick].forEach(function (e) { line.appendChild(e); });
        return line;
      }
      extra.appendChild(customLine("黙っているとき", url, fileI));
      extra.appendChild(customLine("喋っているとき", urlJ, fileJ));
      extra.appendChild(hint);
      extra.appendChild(cspWarn);
      rowsEl.appendChild(extra);
      var prevSync = sync;
      sync = function () {
        prevSync();
        extra.hidden = m.sprite !== "custom";
      };
      sync();
    });
    updateMsg();
  }

  // 小さい「？」（説明はツールチップ。help.js が位置を調整する）
  function helpIcon(getText, label) {
    var h = document.createElement("span"); h.className = "help"; h.tabIndex = 0;
    h.setAttribute("role", "button"); h.setAttribute("aria-label", label);
    h.appendChild(document.createTextNode("?"));
    var t = document.createElement("span"); t.className = "tip"; t.setAttribute("role", "tooltip");
    t.textContent = getText();
    h.appendChild(t);
    return h;
  }

  // 位置を固定するとき：抜けている間のカードに出すアイコン（DiscordのアイコンURL、または画像ファイルを約128pxに縮めて保存）
  var AVATAR_PX = 128;
  function avatarBox(m) {
    var box = document.createElement("div"); box.className = "avatar-box";
    var line = document.createElement("div"); line.className = "avatar-line";
    var pv = document.createElement("div"); pv.className = "avatar-pv";
    var url = document.createElement("input"); url.type = "text"; url.className = "custom-url";
    url.placeholder = "https://cdn.discordapp.com/avatars/…（DiscordのアイコンのURL）"; url.value = m.avatarUrl || "";
    var file = document.createElement("input"); file.type = "file"; file.accept = "image/png,image/webp,image/gif,image/jpeg";
    var st = document.createElement("span"); st.className = "file-state";
    var clr = document.createElement("button"); clr.type = "button"; clr.className = "small"; clr.textContent = "解除";
    var warn = document.createElement("div"); warn.className = "custom-warn";
    warn.textContent = "⚠ このURLの画像は OBS（Discord StreamKit）ではブロックされる可能性が高いです。cdn.discordapp.com・media.discordapp.net のURLにするか、画像ファイルを選んでください。";
    function sync() {
      var src = P.cleanUrl(m.avatarData) || P.cleanUrl(m.avatarUrl);
      pv.style.backgroundImage = src ? 'url("' + src + '")' : "";
      pv.classList.toggle("empty", !src);
      pv.title = src ? "" : "未保存（無地の暗いカードになります）";
      st.textContent = m.avatarData ? "ファイルを保存済み（約 " + Math.max(1, Math.round(m.avatarData.length * 3 / 4 / 1024)) + " KB）" : (src ? "URLを使用" : "未保存：無地の暗いカード");
      clr.style.display = m.avatarData || m.avatarUrl ? "" : "none";
      url.classList.toggle("bad", !!m.avatarUrl && !P.cleanUrl(m.avatarUrl));
      warn.style.display = !m.avatarData && m.avatarUrl && P.cleanUrl(m.avatarUrl) && !P.cspAllowedUrl(m.avatarUrl) ? "" : "none";
      url.disabled = !!m.avatarData;
      url.title = m.avatarData ? "画像ファイルを保存しているときは、ファイルが優先されます（「解除」で戻せます）" : "";
    }
    url.oninput = function () { m.avatarUrl = url.value.trim(); sync(); persist(); };
    file.onchange = function () {
      var f = file.files && file.files[0]; if (!f) return;
      if (f.size > 8 * 1024 * 1024) { alert("画像が大きすぎます（8MBまで）。"); file.value = ""; return; }
      var fr = new FileReader();
      fr.onload = function () {
        var im = new Image();
        im.onload = function () {
          // 正方形に切り抜いて 128px に縮め、JPEG で圧縮して保存（CSSに埋め込むので小さく）
          var c = document.createElement("canvas"); c.width = AVATAR_PX; c.height = AVATAR_PX;
          var g = c.getContext("2d"), sw = Math.min(im.naturalWidth, im.naturalHeight);
          g.fillStyle = "#2b2d31"; g.fillRect(0, 0, AVATAR_PX, AVATAR_PX);
          g.imageSmoothingQuality = "high";
          g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sw) / 2, sw, sw, 0, 0, AVATAR_PX, AVATAR_PX);
          m.avatarData = c.toDataURL("image/jpeg", 0.82);
          file.value = ""; sync(); persist();
        };
        im.onerror = function () { alert("画像を読み込めませんでした。"); file.value = ""; };
        im.src = String(fr.result || "");
      };
      fr.readAsDataURL(f);
    };
    clr.onclick = function () { m.avatarData = ""; m.avatarUrl = ""; url.value = ""; file.value = ""; sync(); persist(); };
    var inputs = document.createElement("div"); inputs.className = "avatar-inputs";
    var fl = document.createElement("div"); fl.className = "file-row avatar-file";
    var pick = document.createElement("button"); pick.type = "button"; pick.className = "small"; pick.textContent = "画像選択";
    pick.onclick = function () { file.click(); };
    file.hidden = true;
    file.style.display = "none";
    [pick, file, clr].forEach(function (e) { fl.appendChild(e); });
    inputs.appendChild(url);
    [pv, inputs, fl, warn].forEach(function (e) { line.appendChild(e); });
    box.appendChild(line);
    sync();
    return box;
  }

  function updateMsg() {
    var bad = cfg.members.filter(function (m) { return (m.id || m.name) && !P.validId(P.cleanId(m.id)); }).length;
    var msgs = [];
    if (bad) msgs.push("IDが空または不正な行が " + bad + " 件あります（CSSには入りません）");
    if (cfg.fixedSlots === true) {
      var act = P.activeMembers(cfg);
      var noName = act.slice(0, P.FIXED_MAX).filter(function (m) { return !m.name; }).length;
      if (noName) msgs.push("位置を固定するときは表示名を入れてください（抜けている間に出す名前です。空の行が " + noName + " 件）");
      if (act.length > P.FIXED_MAX) msgs.push("位置を固定するときは上から " + P.FIXED_MAX + " 人までです（" + (act.length - P.FIXED_MAX) + " 人は表示されません）");
    }
    $("msg").textContent = msgs.join("／");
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

  var optionSyncs = [];
  function bindOptions() {
    optionSyncs = [];
    [["turn"], ["showName"], ["replaceName"], ["hideUnregistered"], ["showIcon"], ["fixedSlots"]].forEach(function (k) {
      var el = $(k[0]); el.checked = !!cfg[k[0]];
      el.onchange = function () { cfg[k[0]] = el.checked; optionSyncs.forEach(function (f) { f(); }); persist(); };
    });
    [["sinkRatio", "sinkVal", function (v) { return Math.round(v * 100) + "%"; }],
     ["dark", "darkVal", function (v) { return Math.round(v * 100) + "%"; }],
     ["scale", "scaleVal", function (v) { return "×" + Number(v).toFixed(2) + "（1人 " + Math.round(180 * Number(v)) + "px）"; }]].forEach(function (k) {
      var el = $(k[0]), lab = $(k[1]); el.value = cfg[k[0]]; lab.textContent = k[2](el.value);
      el.oninput = function () { cfg[k[0]] = Number(el.value); lab.textContent = k[2](el.value); persist(); };
    });
    // メンバーの位置を固定
    function syncFixed() {
      var on = cfg.fixedSlots === true;
      rowsEl.classList.toggle("fixed", on);
      $("hideUnregistered").disabled = on;
      $("hideUnregisteredNote").hidden = !on;
      if (rowsEl.children.length) updateMsg();
    }
    syncFixed(); optionSyncs.push(syncFixed);
    // 配置
    Array.prototype.forEach.call(document.querySelectorAll('input[name="layout"]'), function (r) {
      r.checked = r.value === cfg.layout;
      r.onchange = function () { if (r.checked) { cfg.layout = r.value; syncGap(); persist(); } };
    });
    // キャラクター間のスペース
    var gapR = $("gap"), gapN = $("gapNum");
    function syncGap() {
      var spread = cfg.layout === "spread";
      gapR.value = cfg.gap; gapN.value = cfg.gap;
      gapR.disabled = spread; gapN.disabled = spread;
      $("gapBox").classList.toggle("disabled", spread);
      $("gapSpreadNote").hidden = !spread;
    }
    function setGap(v) {
      v = Math.round(Number(v));
      if (!isFinite(v)) v = 0;
      cfg.gap = Math.min(P.MAX_GAP, Math.max(P.MIN_GAP, v));
      syncGap(); persist();
    }
    gapR.oninput = function () { setGap(gapR.value); };
    gapN.onchange = function () { setGap(gapN.value); };
    syncGap();

    // 縁（ふち）
    [["cardBorder", "cardBorderRadios", "cardBorderColor", "cardBorderWidth", "cardBorderBox"],
     ["nameOutline", "nameOutlineRadios", "nameOutlineColor", "nameOutlineWidth", null]].forEach(function (k) {
      var modeKey = k[0], box = $(k[1]), col = $(k[2]), wid = $(k[3]), row = k[4] ? $(k[4]) : null;
      if (!box.querySelector("input")) {
        P.OUTLINE_MODES.forEach(function (o) {
          var lab = document.createElement("label");
          var inp = document.createElement("input");
          inp.type = "radio"; inp.name = modeKey; inp.value = o.id;
          lab.appendChild(inp); lab.appendChild(document.createTextNode(" " + o.label));
          box.appendChild(lab);
        });
      }
      function sync() {
        Array.prototype.forEach.call(box.querySelectorAll("input"), function (r) { r.checked = r.value === cfg[modeKey]; });
        col.value = cfg[modeKey + "Color"];
        col.disabled = cfg[modeKey] !== "custom";
        wid.value = cfg[modeKey + "Width"] === null || cfg[modeKey + "Width"] === undefined ? "" : cfg[modeKey + "Width"];
        wid.disabled = cfg[modeKey] === "none";
        if (row) {
          var off = cfg.showIcon !== true;
          row.classList.toggle("disabled", off);
          Array.prototype.forEach.call(row.querySelectorAll("input"), function (e) { e.disabled = off || (e === col && cfg[modeKey] !== "custom") || (e === wid && cfg[modeKey] === "none"); });
        }
      }
      Array.prototype.forEach.call(box.querySelectorAll("input"), function (r) {
        r.onchange = function () { if (r.checked) { cfg[modeKey] = r.value; sync(); persist(); } };
      });
      col.oninput = function () { cfg[modeKey + "Color"] = col.value; persist(); };
      wid.oninput = function () {
        var v = wid.value.trim();
        if (v === "") { cfg[modeKey + "Width"] = null; }
        else { var n = Number(v); if (isFinite(n)) cfg[modeKey + "Width"] = Math.min(P.MAX_OUTLINE_W, Math.max(0, n)); }
        persist();
      };
      sync();
      optionSyncs.push(sync);
    });

    // フォント
    var fsel = $("font"), fbox = $("fontCustomBox"), ftxt = $("fontCustom");
    if (!fsel.options.length) {
      P.FONTS.forEach(function (f) {
        var o = document.createElement("option"); o.value = f.id; o.textContent = f.label; fsel.appendChild(o);
      });
    }
    fsel.value = cfg.font; ftxt.value = cfg.fontCustom || "";
    fbox.hidden = cfg.font !== "custom";
    fsel.onchange = function () { cfg.font = fsel.value; fbox.hidden = cfg.font !== "custom"; persist(); };
    ftxt.oninput = function () { cfg.fontCustom = ftxt.value; persist(); };
  }

  $("copy").onclick = function () {
    var done = function () { var s = $("copyMsg"); s.textContent = "コピーしました！"; setTimeout(function () { s.textContent = ""; }, 2500); };
    var fallback = function () { out.removeAttribute("readonly"); out.select(); try { document.execCommand("copy"); done(); } catch (e) {} out.setAttribute("readonly", ""); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(out.value).then(done, fallback); else fallback();
  };

  // プレビュー：iframeを横幅に合わせて縮小表示
  function fitPreview() {
    var wrap = $("previewWrap"), W = P.DESIGN_W, H = Math.max(260, recommendedHeight(P.metrics(cfg)) + 10), k = Math.min(1, wrap.clientWidth / W);
    preview.style.width = W + "px"; preview.style.height = H + "px";
    preview.style.transform = "scale(" + k + ")"; wrap.style.height = Math.round(H * k) + "px";
  }
  window.addEventListener("resize", fitPreview); fitPreview();

  bindOptions(); buildRows(); persist();
})();
