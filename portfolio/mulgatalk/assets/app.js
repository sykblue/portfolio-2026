(function () {
  "use strict";
  var MG = window.MG;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var won = function (n) { return n.toLocaleString("ko-KR") + "원"; };
  /* "4~6월", "11~5월", "연중"처럼 적힌 제철 문구가 m월에 해당하는지 */
  function inSeason(str, m) {
    if (/연중/.test(str)) return true;
    var r = /(\d+)(?:~(\d+))?월/.exec(str); if (!r) return false;
    var a = +r[1], b = r[2] ? +r[2] : a;
    return a <= b ? (m >= a && m <= b) : (m >= a || m <= b);
  }
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var page = document.body.dataset.page;

  /* 안전한 localStorage */
  var store = {
    get: function () { try { return JSON.parse(localStorage.getItem("selectedItems")) || []; } catch (e) { return []; } },
    add: function (k) { try { var a = store.get(); a.push(k); localStorage.setItem("selectedItems", JSON.stringify(a)); } catch (e) {} }
  };
  var go = function (k) {
    k = (k || "").trim();
    if (k) store.add(k);
    location.href = "retail.html" + (k ? "?search=" + encodeURIComponent(k) : "");
  };

  /* ---------- 공통 헤더·푸터 ---------- */
  var file = location.pathname.split("/").pop() || "index.html";
  var on = function (names) { return names.indexOf(file) > -1 ? " on" : ""; };
  $("#site-header").outerHTML =
    '<nav class="nav"><div class="wrap">' +
    '<a class="brand" href="index.html"><i><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 19c0-8 5-14 15-14 0 9-5 14-13 14" fill="#fff"/><path d="M5 19 14 10" stroke="#15803d" stroke-width="1.6" stroke-linecap="round" fill="none"/></svg></i>MulgaTalk</a>' +
    '<button class="burger" aria-label="메뉴 열기" aria-expanded="false">☰</button>' +
    '<ul class="menu">' +
    '<li class="dd"><button class="' + on(["retail.html", "wholesale.html"]).trim() + '" aria-haspopup="true">도소매 ▾</button>' +
    '<ul class="dd-list"><li><a href="retail.html">소매가격</a></li><li><a href="wholesale.html">도매가격</a></li></ul></li>' +
    '<li><a class="' + on(["specialties.html"]).trim() + '" href="specialties.html">지역특산물</a></li>' +
    '<li><a class="' + on(["eco.html"]).trim() + '" href="eco.html">친환경농산물</a></li>' +
    '<li><a class="' + on(["recipe.html"]).trim() + '" href="recipe.html">레시피마당</a></li>' +
    '<li><a class="' + on(["intro.html"]).trim() + '" href="intro.html">소개</a></li>' +
    "</ul></div></nav>";
  $("#site-footer").outerHTML =
    '<footer><div class="wrap">© 2026 강상윤. All rights reserved.</div></footer>';
  $(".burger").addEventListener("click", function () {
    var m = $(".menu"); var o = m.classList.toggle("open");
    this.setAttribute("aria-expanded", o);
  });
  $(".dd > button").addEventListener("click", function () { this.parentNode.classList.toggle("open"); });

  /* 시세(live.js)가 도착하거나 1.5초가 지나면 화면을 그린다. 헤더·푸터는 먼저 나와 있다. */
  function render() {
  /* ---------- 가격 계산 ---------- */
  function priceOf(it, mode) {
    return mode === "wholesale" ? it.w : it.r;
  }
  function diff(now, before) {
    var p = ((now - before) / before) * 100;
    var cls = Math.abs(p) < 0.05 ? "flat" : p > 0 ? "up" : "down";
    var arrow = cls === "flat" ? "−" : p > 0 ? "▲" : "▼";
    return '<span class="' + cls + '">' + arrow + " " + Math.abs(p).toFixed(1) + "%</span>";
  }
  function spark(arr) {
    var mn = Math.min.apply(null, arr), mx = Math.max.apply(null, arr), w = 84, h = 26;
    var pts = arr.map(function (v, i) {
      var x = (i / (arr.length - 1)) * (w - 4) + 2;
      var y = mx === mn ? h / 2 : h - 3 - ((v - mn) / (mx - mn)) * (h - 6);
      return x.toFixed(1) + "," + y.toFixed(1);
    }).join(" ");
    var up = arr[arr.length - 1] >= arr[0];
    return '<svg class="spark" viewBox="0 0 ' + w + " " + h + '" aria-hidden="true"><polyline fill="none" stroke="' + (up ? "#dc2626" : "#2563eb") + '" stroke-width="2" points="' + pts + '"/></svg>';
  }

  /* ---------- 홈 ---------- */
  if (page === "home") {
    var box = $("#searchBox"), sg = $("#sugg"), act = -1;
    function renderSugg() {
      var q = box.value.trim();
      var list = MG.ITEMS.filter(function (i) { return !q || i.n.indexOf(q) > -1; });
      if (!list.length) { sg.innerHTML = '<h6>일치하는 품종이 없어요</h6>'; sg.classList.add("show"); return; }
      var html = "", cat = "";
      list.forEach(function (i) {
        if (i.c !== cat) { cat = i.c; html += "<h6>" + cat + "</h6>"; }
        html += '<button type="button" data-k="' + esc(i.n) + '">' + esc(i.n) + "<small>" + esc(i.u) + "</small></button>";
      });
      sg.innerHTML = html; sg.classList.add("show"); act = -1;
    }
    box.addEventListener("focus", renderSugg);
    box.addEventListener("input", renderSugg);
    box.addEventListener("keydown", function (e) {
      var btns = $$("button", sg);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!btns.length) return;
        act = (act + (e.key === "ArrowDown" ? 1 : -1) + btns.length) % btns.length;
        btns.forEach(function (b, i) { b.classList.toggle("act", i === act); });
        btns[act].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter") {
        go(act > -1 && btns[act] ? btns[act].dataset.k : box.value);
      } else if (e.key === "Escape") { sg.classList.remove("show"); }
    });
    sg.addEventListener("mousedown", function (e) {
      var b = e.target.closest("button[data-k]"); if (b) go(b.dataset.k);
    });
    document.addEventListener("click", function (e) { if (!e.target.closest(".search")) sg.classList.remove("show"); });
    $$("[data-keyword]").forEach(function (b) { b.addEventListener("click", function () { go(b.dataset.keyword); }); });

    /* ----- 소량(소매) / 대량(도매) 단위 전환 ----- */
    var mode = "retail";
    try { if (localStorage.getItem("mgMode") === "wholesale") mode = "wholesale"; } catch (e) {}
    var qm = new URLSearchParams(location.search).get("mode");
    if (qm === "wholesale" || qm === "retail") mode = qm;
    var isW = function () { return mode === "wholesale"; };
    var unitOf = function (it) { return isW() ? it.wu : it.u; };
    var kgOfUnit = function (u) {
      var m = /(\d+(?:\.\d+)?)\s*(kg|g)\b/.exec(u || ""); if (!m) return 0;
      return m[2] === "kg" ? +m[1] : +m[1] / 1000;
    };
    var perKg = function (price, unit) { var k = kgOfUnit(unit); return k ? price / k : 0; };
    var pool = function () { return MG.ITEMS.filter(function (i) { return !isW() || i.w; }); };
    var pct = function (a, b) { return (a - b) / b * 100; };
    $("#asOf").textContent = MG.UPDATED;
    var srcNote = $(".mb-info small"); if (srcNote) srcNote.textContent = MG.LIVE ? "KAMIS 농산물유통정보 일일 소매·도매 가격 · 실시간 조회(10분 단위 갱신) · 축산물은 하루 전 기준" + (MG.NOPREV ? " · 전일 가격이 아직 집계되지 않은 " + MG.NOPREV + "개 품목은 전일 대비를 0%로 표시" : "") : "KAMIS 농산물유통정보 일일 소매·도매 가격 스냅샷(실시간 연결 실패) · 축산물은 하루 전 기준";

    /* 관심 품목: 검색 기록에서 가장 많이 찾은 품목, 없으면 배추 */
    var hist = store.get(), freq = {}, top = "", max = 0;
    hist.forEach(function (k) { freq[k] = (freq[k] || 0) + 1; if (freq[k] > max) { max = freq[k]; top = k; } });
    var item = MG.ITEMS.filter(function (i) { return i.n === top; })[0];
    var fallback = !item;
    if (fallback) item = MG.ITEMS[0];
    var chart = null, bcat = "전체";

    function drawFocus() {
      var p = priceOf(item, mode), has = !!p;
      $("#mainImg").src = item.img; $("#mainImg").alt = item.n + " 사진";
      $("#mainItem").textContent = item.n;
      $("#unitLbl").textContent = isW() ? "도매 거래단위" : "소매 단위";
      $("#mainUnit").textContent = has ? unitOf(item) : "도매 시세 없음";
      $("#mainPrice").textContent = has ? won(p[3]) : "--";
      $("#searchCount").textContent = fallback ? "집계되지 않았어요" : max + "회";
      $("#hotName").textContent = item.n + (fallback ? " (기본 표시)" : "") + (isW() ? " 도매" : " 소매");
      $("#hotPrice").textContent = has ? won(p[3]) : "--";
      $("#hotUnit").textContent = has ? unitOf(item) + (isW() ? " · 도매시장 거래가" : " · 전국 소매 평균") : "";
      var kg = has ? perKg(p[3], unitOf(item)) : 0, kl = $("#kgLine");
      kl.hidden = !kg; if (kg) kl.innerHTML = "1kg 환산 <b>약 " + won(Math.round(kg)) + "</b>" + (isW() ? " · 한 포대·박스를 1kg 단위로 나눈 값" : "");
      $("#noWs").hidden = has; $("#priceChart").parentNode.hidden = !has;
      if (chart) { chart.destroy(); chart = null; }
      if (!has) return;
      if (window.Chart) {
        chart = new Chart($("#priceChart").getContext("2d"), {
          type: "line",
          data: { labels: ["1년 전", "1개월 전", "1일 전", "오늘"], datasets: [{ label: item.n + (isW() ? " 도매 가격 변화" : " 소매 가격 변화"), data: p, borderColor: isW() ? "#a16207" : "#16a34a", backgroundColor: isW() ? "rgba(161,98,7,.18)" : "rgba(34,197,94,.22)", fill: true, pointRadius: 5, pointHoverRadius: 9, tension: .25 }] },
          options: { responsive: true, plugins: { tooltip: { callbacks: { label: function (c) { return "가격: " + c.parsed.y.toLocaleString() + "원"; } } } }, scales: { y: { ticks: { callback: function (v) { return v.toLocaleString() + "원"; } } } } }
        });
      } else {
        var old = $("#priceChart").parentNode.querySelector(".empty"); if (old) old.remove();
        $("#priceChart").parentNode.insertAdjacentHTML("beforeend", '<p class="empty">그래프를 불러오지 못했어요. 숫자: ' + p.map(won).join(" → ") + "</p>");
      }
    }

    function drawTicker() {
      var h = pool().map(function (i) {
        var p = priceOf(i, mode);
        return '<a class="tk" href="retail.html?search=' + encodeURIComponent(i.n) + '"><b>' + esc(i.n) + "</b><span>" + won(p[3]) + "</span>" + diff(p[3], p[2]) + "</a>";
      }).join("");
      $("#ticker").innerHTML = h + '<span class="tk-dup" aria-hidden="true">' + h.replace(/<a /g, '<a tabindex="-1" ') + "</span>";
      $("#tk-label").textContent = isW() ? "도매" : "소매";
    }

    function drawBoard() {
      var pl = pool(), cats = ["전체"].concat(pl.map(function (i) { return i.c; }).filter(function (c, i, a) { return a.indexOf(c) === i; }));
      if (cats.indexOf(bcat) < 0) bcat = "전체";
      $("#btabs").innerHTML = cats.map(function (c) { return '<button type="button" aria-pressed="' + (c === bcat) + '" class="' + (c === bcat ? "on" : "") + '">' + c + "</button>"; }).join("");
      $("#thUnit").textContent = isW() ? "도매 거래단위" : "소매 단위";
      $("#boardNote").textContent = isW() ? "도매 · 포대·박스 단위 가격" : "소매 · 소비자가 사는 단위 가격";
      $("#board").innerHTML = pl.filter(function (i) { return bcat === "전체" || i.c === bcat; }).map(function (i) {
        var p = priceOf(i, mode);
        return '<tr><td><a class="pi" href="retail.html?search=' + encodeURIComponent(i.n) + '"><img src="' + esc(i.img) + '" alt="" width="48" height="36" loading="lazy"><div><b>' + esc(i.n) + "</b><small>" + esc(i.c) + "</small></div></a></td>" +
          '<td class="u">' + esc(unitOf(i)) + "</td><td><b>" + won(p[3]) + "</b></td><td>" + diff(p[3], p[2]) + '</td><td class="hide-s">' + diff(p[3], p[1]) + '</td><td class="hide-s">' + diff(p[3], p[0]) + '</td><td class="hide-s">' + spark(p) + "</td></tr>";
      }).join("");
      var rk = pl.map(function (i) { var p = priceOf(i, mode); return { i: i, p: p, c: pct(p[3], p[2]) }; });
      var li = function (o, n) { return '<li><a href="retail.html?search=' + encodeURIComponent(o.i.n) + '"><span class="no">' + n + '</span><img src="' + esc(o.i.img) + '" alt="" width="40" height="30"><span class="rn"><b>' + esc(o.i.n) + "</b><small>" + esc(unitOf(o.i)) + '</small></span><span class="rp"><b>' + won(o.p[3]) + "</b>" + diff(o.p[3], o.p[2]) + "</span></a></li>"; };
      var up = rk.filter(function (o) { return o.c > 0.05; }).sort(function (a, b) { return b.c - a.c; }).slice(0, 5);
      var dn = rk.filter(function (o) { return o.c < -0.05; }).sort(function (a, b) { return a.c - b.c; }).slice(0, 5);
      $("#rankUp").innerHTML = up.map(function (o, n) { return li(o, n + 1); }).join("") || '<li class="empty">오른 품목이 없어요.</li>';
      $("#rankDown").innerHTML = dn.map(function (o, n) { return li(o, n + 1); }).join("") || '<li class="empty">내린 품목이 없어요.</li>';
    }

    function drawMargin() {
      var rows = MG.ITEMS.filter(function (i) { return i.w && kgOfUnit(i.u) && kgOfUnit(i.wu); }).map(function (i) {
        return { i: i, r: perKg(i.r[3], i.u), w: perKg(i.w[3], i.wu) };
      }).sort(function (a, b) { return b.r / b.w - a.r / a.w; });
      var mx = Math.max.apply(null, rows.map(function (o) { return Math.max(o.r, o.w); }));
      $("#margin").innerHTML = rows.map(function (o) {
        return '<div class="mg-row"><span class="mg-n"><img src="' + esc(o.i.img) + '" alt="" width="36" height="27"><b>' + esc(o.i.n) + '</b></span><div class="mg-bars">' +
          '<div class="mg-bar"><i class="r" style="width:' + (o.r / mx * 100).toFixed(1) + '%"></i><span>소매 ' + won(Math.round(o.r)) + '/kg</span></div>' +
          '<div class="mg-bar"><i class="w" style="width:' + (o.w / mx * 100).toFixed(1) + '%"></i><span>도매 ' + won(Math.round(o.w)) + '/kg</span></div></div>' +
          '<span class="mg-x">소매가 도매의 <b>' + (o.r / o.w).toFixed(1) + "배</b></span></div>";
      }).join("");
    }

    function setMode(m) {
      mode = m;
      try { localStorage.setItem("mgMode", m); } catch (e) {}
      $$(".seg button").forEach(function (b) { var on = b.dataset.mode === m; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
      $("#modeName").textContent = isW() ? "도매" : "소매";
      document.body.classList.toggle("is-ws", isW());
      drawFocus(); drawTicker(); drawBoard();
    }
    $(".seg").addEventListener("click", function (e) { var b = e.target.closest("button[data-mode]"); if (b && b.dataset.mode !== mode) setMode(b.dataset.mode); });
    $(".seg").addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault(); var m = mode === "retail" ? "wholesale" : "retail"; setMode(m); $('.seg button[data-mode="' + m + '"]').focus();
    });
    $("#btabs").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { bcat = b.textContent; drawBoard(); } });
    drawMargin();
    setMode(mode);
  }

  /* ---------- 소매 / 도매 ---------- */
  if (page === "retail" || page === "wholesale") {
    var mode = page, cat = "전체";
    var q0 = new URLSearchParams(location.search).get("search") || "";
    var qi = $("#q"), sortSel = $("#sort"), body = $("#rows");
    qi.value = q0;
    var pool = MG.ITEMS.filter(function (i) { return mode === "retail" || i.w; }); /* 도매 시세가 없는 품목(축산물)은 도매 목록에서 제외 */
    var cats = ["전체"].concat(pool.map(function (i) { return i.c; }).filter(function (c, i, a) { return a.indexOf(c) === i; }));
    $("#tabs").innerHTML = cats.map(function (c) { return '<button type="button" class="' + (c === cat ? "on" : "") + '">' + c + "</button>"; }).join("");
    $("#tabs").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      cat = b.textContent; $$("#tabs button").forEach(function (x) { x.classList.toggle("on", x === b); }); draw();
    });
    function draw() {
      var q = qi.value.trim();
      var list = pool.filter(function (i) { return (cat === "전체" || i.c === cat) && (!q || i.n.indexOf(q) > -1); });
      var s = sortSel.value;
      list = list.slice().sort(function (a, b) {
        var pa = priceOf(a, mode), pb = priceOf(b, mode);
        if (s === "high") return pb[3] - pa[3];
        if (s === "low") return pa[3] - pb[3];
        if (s === "rise") return (pb[3] / pb[2]) - (pa[3] / pa[2]);
        return a.n < b.n ? -1 : 1;
      });
      $("#count").textContent = list.length + "개 품목";
      if (!list.length) { body.innerHTML = '<tr><td colspan="5" class="empty">"' + esc(q) + '"에 해당하는 품목이 없어요. 다른 이름으로 찾아보세요.</td></tr>'; return; }
      body.innerHTML = list.map(function (i) {
        var p = priceOf(i, mode);
        return '<tr><td><div class="pi"><img src="' + esc(i.img) + '" alt="' + esc(i.n) + ' 사진" width="56" height="42" loading="lazy"><div><b>' + esc(i.n) + "</b><small>" + esc(mode === "wholesale" ? i.wu : i.u) + "</small></div></div></td>" +
          "<td><b>" + won(p[3]) + "</b></td>" +
          "<td>" + diff(p[3], p[2]) + "</td>" +
          '<td class="hide-s">' + diff(p[3], p[1]) + "</td>" +
          '<td class="hide-s">' + spark(p) + "</td></tr>";
      }).join("");
    }
    qi.addEventListener("input", draw); sortSel.addEventListener("change", draw);
    draw();
  }

  /* ---------- 지역 특산물: 지도 + 카드 + 지역 필터 ---------- */
  if (page === "specialties") {
    var reg = "전체", sel = -1, markers = [], map = null;
    $("#chips").innerHTML = ["전체"].concat(MG.REGIONS).map(function (r) { return '<button type="button" class="' + (r === reg ? "on" : "") + '">' + r + "</button>"; }).join("");
    if (window.L) {
      map = L.map("map", { scrollWheelZoom: false }).setView([36.2, 127.8], 7);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 12, attribution: "&copy; OpenStreetMap" }).addTo(map);
    } else {
      $("#map").innerHTML = '<div class="mapfail">지도를 불러오지 못했어요. 오른쪽 카드로 특산물을 확인할 수 있어요.</div>';
    }
    function visible() { return MG.SPECIALS.map(function (s, i) { return { s: s, i: i }; }).filter(function (o) { return reg === "전체" || o.s.reg === reg; }); }
    var spMonth = new Date().getMonth() + 1;
    function spDetail(s) {
      if (!s.pick) return "";
      return '<div class="sp-more" hidden>' +
        (s.story ? '<p class="sp-story">' + esc(s.story) + "</p>" : "") +
        "<dl><dt>고르는 법</dt><dd>" + esc(s.pick) + "</dd><dt>보관</dt><dd>" + esc(s.keep) + "</dd><dt>먹는 법</dt><dd>" + esc(s.eat) + "</dd></dl>" +
        (s.tip ? '<p class="sp-tip"><b>알아 두면 좋아요</b> ' + esc(s.tip) + "</p>" : "") +
        (s.ph ? '<p class="sp-ph">사진: ' + esc(s.ph) + "</p>" : "") + "</div>";
    }
    /* 지도 말풍선: 사진, 산지·제철, 설명, 특징, 고르는 법·먹는 법 요약, 시세 링크 */
    function popHtml(s) {
      var now = inSeason(s.season, spMonth);
      return '<div class="pop">' +
        (s.img ? '<img class="pop-img" src="' + esc(s.img) + '" alt="' + esc(s.name) + ' 사진" width="640" height="480">' : "") +
        '<div class="pop-h"><b>' + esc(s.name) + "</b>" + (now ? '<span class="now">지금 제철</span>' : "") + "</div>" +
        '<div class="pop-m">' + esc(s.reg + " " + s.city) + " · 제철 " + esc(s.season) + "</div>" +
        "<p>" + esc(s.story || s.desc) + "</p>" +
        (s.tags ? '<ul class="sp-tags">' + s.tags.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" : "") +
        (s.pick ? '<dl class="pop-d"><dt>고르는 법</dt><dd>' + esc(s.pick) + "</dd><dt>먹는 법</dt><dd>" + esc(s.eat) + "</dd></dl>" : "") +
        (s.item ? '<a class="pop-a" href="retail.html?search=' + encodeURIComponent(s.item) + '">' + esc(s.item) + " 오늘 시세 보기 →</a>" : "") + "</div>";
    }
    function drawSp() {
      var v = visible();
      $("#cards").innerHTML = v.map(function (o) {
        var s = o.s, now = inSeason(s.season, spMonth);
        return '<div class="sp' + (o.i === sel ? " on" : "") + '" role="button" tabindex="0" data-i="' + o.i + '">' +
          '<div class="sp-top">' + (s.img ? '<img class="sp-img" src="' + esc(s.img) + '" alt="' + esc(s.name) + ' 사진" loading="lazy" width="640" height="480" onerror="this.style.display=\'none\'">' : "") +
          '<div class="sp-body"><h3>' + esc(s.name) + (now ? '<span class="now">지금 제철</span>' : "") + "</h3>" +
          '<span class="badge">' + esc(s.reg + " " + s.city) + "</span>" +
          "<p>" + esc(s.story || s.desc) + "</p>" +
          (s.tags ? '<ul class="sp-tags">' + s.tags.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" : "") +
          "<small>제철 " + esc(s.season) + "</small>" +
          (s.item ? ' · <a href="retail.html?search=' + encodeURIComponent(s.item) + '">' + esc(s.item) + " 시세 보기 →</a>" : "") + "</div></div>" +
          (s.pick ? '<button type="button" class="sp-btn" aria-expanded="false">자세히 보기 ▾</button>' : "") + spDetail(s) + "</div>";
      }).join("") || '<p class="empty">이 지역의 특산물이 아직 없어요.</p>';
      if (!map) return;
      markers.forEach(function (m) { map.removeLayer(m); }); markers = [];
      v.forEach(function (o) {
        var m = L.marker([o.s.lat, o.s.lng]).addTo(map).bindPopup(popHtml(o.s), { maxWidth: 300, minWidth: 260 });
        m.on("click", function () { pick(o.i, false); });
        markers.push(m);
      });
      if (v.length) map.fitBounds(L.latLngBounds(v.map(function (o) { return [o.s.lat, o.s.lng]; })).pad(0.3), { maxZoom: 9 });
    }
    function pick(i, fly) {
      sel = i; $$(".sp").forEach(function (c) { c.classList.toggle("on", +c.dataset.i === i); });
      var c = $('.sp[data-i="' + i + '"]'); if (c) c.scrollIntoView({ block: "nearest", behavior: "smooth" });
      if (map && fly) {
        var idx = visible().map(function (o) { return o.i; }).indexOf(i);
        var mk = markers[idx];
        map.closePopup();
        var opened = false, open = function () { if (!opened && mk) { opened = true; mk.openPopup(); } };
        map.once("moveend", open); setTimeout(open, 1200);
        map.flyTo([MG.SPECIALS[i].lat, MG.SPECIALS[i].lng], 9, { duration: .6 });
      }
    }
    $("#chips").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      reg = b.textContent; sel = -1; $$("#chips button").forEach(function (x) { x.classList.toggle("on", x === b); }); drawSp();
    });
    $("#cards").addEventListener("click", function (e) {
      if (e.target.closest("a")) return;
      var c = e.target.closest(".sp"); if (!c) return;
      var b = e.target.closest(".sp-btn");
      if (b) {
        var more = c.querySelector(".sp-more"), open = more.hidden;
        more.hidden = !open; c.classList.toggle("open", open);
        b.setAttribute("aria-expanded", open); b.textContent = open ? "접기 ▴" : "자세히 보기 ▾";
      }
      pick(+c.dataset.i, true);
    });
    $("#cards").addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      if (e.target.closest(".sp-btn")) return;
      var c = e.target.closest(".sp"); if (c) { e.preventDefault(); pick(+c.dataset.i, true); }
    });
    /* 스켈레톤(HTML에 들어 있음) → 실제 카드: 글꼴이 준비된 뒤 최소 0.4초 보여 준다 */
    var t0 = Date.now(), ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    ready.then(function () { setTimeout(function () {
      drawSp(); $("#cards").classList.add("loaded"); $("#cards").removeAttribute("aria-busy");
      var h = decodeURIComponent((location.hash.match(/^#s=(.+)$/) || [])[1] || "");
      var k = MG.SPECIALS.map(function (s) { return s.name; }).indexOf(h);
      if (k >= 0) { reg = MG.SPECIALS[k].reg; $$("#chips button").forEach(function (x) { x.classList.toggle("on", x.textContent === reg); }); drawSp(); pick(k, true); }
    }, Math.max(0, 400 - (Date.now() - t0))); });
  }

  /* ---------- 레시피 ---------- */
  var BASIS = MG.BASIS || {};
  /* 재료 한 줄([이름, 양, 단위])의 오늘 소매가: 가격 단위 대비 사용량 비율 × 시세 */
  function frac(n, q, u) {
    var b = BASIS[n]; if (!b) return 0;
    if (b.n) return q / b.n;
    var g = u === "g" ? q : q * ((b.each || {})[u] || 0);
    return g / b.g;
  }
  function recipeCost(r, k, mult, byName) {
    return r.ing.reduce(function (sum, x) { var it = byName[x[0]]; return sum + (it ? it.r[k] * frac(x[0], x[1], x[2]) * mult : 0); }, 0);
  }
  var tenWon = function (n) { return Math.max(10, Math.round(n / 10) * 10); };
  function qtyText(q, u, mult) {
    var v = q * mult;
    if (u === "g") return (v >= 100 ? Math.round(v / 10) * 10 : Math.round(v / 5) * 5) + "g";
    v = Math.max(0.25, Math.round(v * 4) / 4);
    var w = Math.floor(v), f = v - w, fs = { 0: "", 0.25: "¼", 0.5: "½", 0.75: "¾" };
    return (w || !f ? w : "") + fs[f] + u;
  }

  if (page === "recipe") {
    var byName = {}; MG.ITEMS.forEach(function (i) { byName[i.n] = i; });
    var R = MG.RECIPES.map(function (r) {
      var c3 = recipeCost(r, 3, 1, byName), c2 = recipeCost(r, 2, 1, byName);
      return { r: r, cost: c3, chg: c2 ? (c3 - c2) / c2 * 100 : 0 };
    });
    var st = { cat: "전체", lv: "전체", max: 0, sort: "default", q: "", fridge: [], only: false, fav: false, shown: 12 };
    var PAGE = 12;
    var rq = $("#rq"), dlg = $("#rd"), lastBtn = null, cur = null, serv = 2;
    var favs = (function () { try { return JSON.parse(localStorage.getItem("favRecipes")) || []; } catch (e) { return []; } })();
    var saveFavs = function () { try { localStorage.setItem("favRecipes", JSON.stringify(favs)); } catch (e) {} };
    var link = function (n) { return "retail.html?search=" + encodeURIComponent(n); };
    var chgHtml = function (p) {
      var cls = Math.abs(p) < 0.5 ? "flat" : p > 0 ? "up" : "down";
      return '<span class="' + cls + '">' + (cls === "flat" ? "−" : p > 0 ? "▲" : "▼") + " " + Math.abs(p).toFixed(1) + "%</span>";
    };
    var chip = function (n, on) {
      var it = byName[n];
      return '<a href="' + link(n) + '"' + (on ? ' class="have"' : "") + ">" + (it ? '<img src="' + esc(it.img) + '" alt="" width="22" height="22" loading="lazy">' : "") + esc(n) + "</a>";
    };

    /* 분류 · 난이도 · 조리 시간 · 정렬 */
    var cats = ["전체"].concat(MG.CATS || R.map(function (o) { return o.r.cat; }).filter(function (v, i, a) { return a.indexOf(v) === i; }));
    $("#rtabs").innerHTML = cats.map(function (c) { return '<button type="button" aria-pressed="' + (c === st.cat) + '" class="' + (c === st.cat ? "on" : "") + '">' + esc(c) + "</button>"; }).join("");
    $("#fridge-chips").innerHTML = MG.ITEMS.map(function (i) {
      return '<button type="button" class="fchip" data-n="' + esc(i.n) + '" aria-pressed="false"><img src="' + esc(i.img) + '" alt="" width="22" height="22">' + esc(i.n) + "</button>";
    }).join("");

    function matches(o) {
      var r = o.r;
      if (st.cat !== "전체" && r.cat !== st.cat) return false;
      if (st.lv !== "전체" && r.lv !== st.lv) return false;
      if (st.max && r.min > st.max) return false;
      if (st.fav && favs.indexOf(r.id) < 0) return false;
      if (st.q) {
        var hit = r.t.indexOf(st.q) > -1 || r.ing.some(function (x) { return x[0].indexOf(st.q) > -1; }) || r.cat.indexOf(st.q) > -1 || (r.more || []).some(function (m) { return m.indexOf(st.q) > -1; });
        if (!hit) return false;
      }
      if (st.fridge.length) {
        var have = r.ing.filter(function (x) { return st.fridge.indexOf(x[0]) > -1; }).length;
        o.have = have;
        if (!have) return false;
        if (st.only && have < r.ing.length) return false;
      } else o.have = 0;
      return true;
    }
    function list() {
      var l = R.filter(matches);
      var s = st.sort;
      if (st.fridge.length && s === "default") s = "match";
      l.sort(function (a, b) {
        if (s === "match") return (b.have / b.r.ing.length - a.have / a.r.ing.length) || (b.have - a.have) || (a.cost - b.cost);
        if (s === "fast") return a.r.min - b.r.min || a.cost - b.cost;
        if (s === "cheap") return a.cost - b.cost;
        if (s === "pricey") return b.cost - a.cost;
        if (s === "drop") return a.chg - b.chg;
        return R.indexOf(a) - R.indexOf(b);
      });
      return l;
    }
    function card(o) {
      var r = o.r, i = R.indexOf(o), isFav = favs.indexOf(r.id) > -1;
      return '<article class="rc2" data-id="' + esc(r.id) + '"><div class="rc2-pic"><button type="button" class="rc2-photo" data-id="' + esc(r.id) + '" aria-label="' + esc(r.t) + ' 레시피 보기">' +
        '<img src="' + esc(r.img) + '" alt="' + esc(r.t) + ' 사진" width="640" height="480" loading="lazy">' +
        '<span class="rc2-time">⏱ ' + r.min + "분</span></button>" +
        '<button type="button" class="rc2-fav" data-fav="' + esc(r.id) + '" aria-pressed="' + isFav + '" aria-label="' + esc(r.t) + ' 찜하기">' + (isFav ? "♥" : "♡") + "</button></div>" +
        '<div class="rc2-body"><div class="rc2-top"><h3>' + esc(r.t) + '</h3><span class="lv lv-' + (r.lv === "쉬움" ? "e" : r.lv === "보통" ? "m" : "h") + '">' + esc(r.lv) + "</span></div>" +
        '<div class="rc2-sub"><span class="cat">' + esc(r.cat) + "</span>" + (o.have ? '<span class="match">재료 ' + o.have + "/" + r.ing.length + " 보유</span>" : "") + "</div>" +
        "<p>" + esc(r.d) + '</p><div class="rc2-cost"><span>2인분 재료비 <b>약 ' + won(tenWon(o.cost)) + "</b></span>" + chgHtml(o.chg) + "</div>" +
        '<div class="ing">' + r.ing.map(function (x) { return chip(x[0], st.fridge.indexOf(x[0]) > -1); }).join("") + "</div>" +
        '<button type="button" class="rc2-more" data-id="' + esc(r.id) + '">레시피 · 재료 시세 보기</button></div></article>';
    }
    function drawR() {
      var l = list(), total = l.length;
      $("#rcount").textContent = total + "개 레시피" + (st.q || st.cat !== "전체" || st.fridge.length || st.fav || st.lv !== "전체" || st.max ? " (전체 " + R.length + "개 중)" : "");
      var empty = st.fav && !favs.length ? "아직 찜한 레시피가 없어요. 카드의 ♡를 눌러 보세요." :
        '조건에 맞는 레시피가 없어요. 필터를 줄이거나 다른 재료로 찾아보세요. <button type="button" class="linkbtn" id="rreset">필터 모두 지우기</button>';
      $("#recipes").innerHTML = l.slice(0, st.shown).map(card).join("") || '<p class="empty">' + empty + "</p>";
      var more = $("#rmore"); more.hidden = total <= st.shown;
      more.textContent = "레시피 더 보기 (" + (total - st.shown) + "개 남음)";
    }
    function reset() {
      st.cat = "전체"; st.lv = "전체"; st.max = 0; st.sort = "default"; st.q = ""; st.fridge = []; st.only = false; st.fav = false; st.shown = PAGE;
      rq.value = ""; $("#rsort").value = "default"; $("#rlv").value = "전체"; $("#rmax").value = "0"; $("#ronly").checked = false; $("#rfav").setAttribute("aria-pressed", "false");
      $$("#rtabs button").forEach(function (x) { var on = x.textContent === "전체"; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
      $$("#fridge-chips .fchip").forEach(function (x) { x.setAttribute("aria-pressed", "false"); x.classList.remove("on"); });
      syncFridge(); drawR();
    }
    function syncFridge() { $("#fridge-n").textContent = st.fridge.length ? st.fridge.length + "개 선택" : "선택 없음"; $("#fridge-clear").hidden = !st.fridge.length; $("#fridge-opt").hidden = !st.fridge.length; }

    /* 오늘 재료비가 내린 레시피 */
    (function () {
      var d = R.filter(function (o) { return o.chg <= -1; }).sort(function (a, b) { return a.chg - b.chg; }).slice(0, 4);
      var box = $("#rdeals");
      if (!d.length) { box.hidden = true; return; }
      box.querySelector(".deal-list").innerHTML = d.map(function (o) {
        return '<button type="button" class="deal" data-id="' + esc(o.r.id) + '"><img src="' + esc(o.r.img) + '" alt="" width="56" height="42"><span><b>' + esc(o.r.t) + "</b><small>재료비 약 " + won(tenWon(o.cost)) + "</small></span>" + chgHtml(o.chg) + "</button>";
      }).join("");
    })();

    /* 상세 */
    function byId(id) { return R.filter(function (o) { return o.r.id === id; })[0]; }
    function renderDlg() {
      var o = cur, r = o.r, m = serv / (r.base || 2);
      var rows = r.ing.map(function (x) {
        var it = byName[x[0]]; if (!it) return "";
        var c = it.r[3] * frac(x[0], x[1], x[2]) * m;
        return '<a class="rd-row" href="' + link(x[0]) + '"><img src="' + esc(it.img) + '" alt="" width="44" height="33"><span class="rd-n"><b>' + esc(x[0]) + " " + qtyText(x[1], x[2], m) + "</b><small>" + esc(it.u) + " " + won(it.r[3]) + "</small></span>" +
          '<span class="rd-p"><b>약 ' + won(tenWon(c)) + "</b>" + diff(it.r[3], it.r[2]) + "</span></a>";
      }).join("");
      var tot = o.cost * m;
      var ph = r.ph ? '<p class="rd-credit">사진 · <a href="' + esc(r.ph.url) + '" target="_blank" rel="noopener">' + esc(r.ph.by) + "</a> · " + esc(r.ph.lic) + "</p>" : "";
      dlg.innerHTML = '<button type="button" class="rd-x" aria-label="닫기">×</button>' +
        '<div class="rd-pic"><img class="rd-img" src="' + esc(r.img) + '" alt="' + esc(r.t) + ' 사진" width="640" height="480">' + ph + "</div>" +
        '<div class="rd-b"><div class="rd-meta"><span class="badge">⏱ ' + r.min + '분</span><span class="badge">' + esc(r.lv) + '</span><span class="badge">' + esc(r.cat) + "</span></div>" +
        '<h2 id="rd-t">' + esc(r.t) + "</h2><p>" + esc(r.d) + "</p>" +
        '<div class="rd-serv" role="group" aria-label="인분 선택"><span>인분</span>' + [1, 2, 4].map(function (n) { return '<button type="button" data-s="' + n + '" aria-pressed="' + (n === serv) + '" class="' + (n === serv ? "on" : "") + '">' + n + "인분</button>"; }).join("") + "</div>" +
        "<h4>재료 <small>오늘 전국 소매 평균 · 전일 대비</small></h4>" + rows +
        '<div class="rd-total"><span>' + serv + '인분 재료비 합계</span><b>약 ' + won(tenWon(tot)) + "</b>" + chgHtml(o.chg) + "</div>" +
        '<p class="rd-note">시세가 있는 주재료만 더한 추정치예요. 양념·기본 재료는 빠져 있고, 한우·삼겹살 등은 대표 부위 시세 기준이라 실제 구매가와 다를 수 있어요.</p>' +
        (r.more && r.more.length ? '<h4>양념 · 기타 재료 <small>2인분 기준, 입맛에 맞게 가감</small></h4><p class="rd-more">' + r.more.map(esc).join(" · ") + "</p>" : "") +
        '<h4>만드는 순서 <small>누르면 체크돼요</small></h4><ol class="rd-steps">' + r.steps.map(function (t, i) { return '<li><label><input type="checkbox"><span>' + esc(t) + "</span></label></li>"; }).join("") + "</ol>" +
        (r.tip ? '<p class="rd-tip"><b>팁</b> ' + esc(r.tip) + "</p>" : "") +
        '<div class="rd-actions"><button type="button" class="rd-copy">링크 복사</button><button type="button" class="rd-fav' + (favs.indexOf(r.id) > -1 ? " on" : "") + '" aria-pressed="' + (favs.indexOf(r.id) > -1) + '">' + (favs.indexOf(r.id) > -1 ? "♥ 찜함" : "♡ 찜하기") + "</button></div></div>";
    }
    function openR(id, btn) {
      var o = byId(id); if (!o) return;
      cur = o; serv = 2; if (btn) lastBtn = btn;
      renderDlg();
      dlg.setAttribute("aria-labelledby", "rd-t");
      if (!dlg.open) dlg.showModal();
      dlg.scrollTop = 0;
      try { history.replaceState(null, "", "#r=" + encodeURIComponent(id)); } catch (e) {}
    }
    $("#recipes").addEventListener("click", function (e) {
      var f = e.target.closest("button[data-fav]");
      if (f) { toggleFav(f.dataset.fav); return; }
      var b = e.target.closest("button[data-id]"); if (!b) return;
      openR(b.dataset.id, b);
    });
    $("#rdeals").addEventListener("click", function (e) { var b = e.target.closest("button[data-id]"); if (b) openR(b.dataset.id, b); });
    function toggleFav(id) {
      var k = favs.indexOf(id); if (k > -1) favs.splice(k, 1); else favs.push(id);
      saveFavs();
      $$('[data-fav="' + id + '"]').forEach(function (b) { var on = favs.indexOf(id) > -1; b.setAttribute("aria-pressed", on); b.textContent = on ? "♥" : "♡"; });
      $("#rfav b").textContent = favs.length;
      if (st.fav) drawR();
      if (dlg.open && cur && cur.r.id === id) renderDlg();
    }
    dlg.addEventListener("click", function (e) {
      if (e.target === dlg || e.target.closest(".rd-x")) { dlg.close(); return; }
      var s = e.target.closest("[data-s]"); if (s) { serv = +s.dataset.s; renderDlg(); var n = dlg.querySelector('[data-s="' + serv + '"]'); if (n) n.focus(); return; }
      if (e.target.closest(".rd-fav")) { toggleFav(cur.r.id); return; }
      if (e.target.closest(".rd-copy")) {
        var url = location.href.split("#")[0] + "#r=" + encodeURIComponent(cur.r.id), btn = e.target.closest(".rd-copy");
        var done = function (t) { btn.textContent = t; setTimeout(function () { btn.textContent = "링크 복사"; }, 1600); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { done("복사했어요 ✓"); }, function () { done("복사하지 못했어요"); });
        else done("주소창의 링크를 복사하세요");
      }
    });
    dlg.addEventListener("close", function () {
      try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
      if (lastBtn && document.body.contains(lastBtn)) lastBtn.focus();
    });

    /* 필터 이벤트 */
    $("#rtabs").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      st.cat = b.textContent; st.shown = PAGE;
      $$("#rtabs button").forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); drawR();
    });
    $("#fridge-chips").addEventListener("click", function (e) {
      var b = e.target.closest(".fchip"); if (!b) return;
      var n = b.dataset.n, k = st.fridge.indexOf(n);
      if (k > -1) st.fridge.splice(k, 1); else st.fridge.push(n);
      b.classList.toggle("on", k < 0); b.setAttribute("aria-pressed", k < 0);
      st.shown = PAGE; syncFridge(); drawR();
    });
    $("#fridge-clear").addEventListener("click", function () {
      st.fridge = []; $$("#fridge-chips .fchip").forEach(function (x) { x.classList.remove("on"); x.setAttribute("aria-pressed", "false"); });
      syncFridge(); drawR();
    });
    $("#ronly").addEventListener("change", function () { st.only = this.checked; st.shown = PAGE; drawR(); });
    $("#rsort").addEventListener("change", function () { st.sort = this.value; st.shown = PAGE; drawR(); });
    $("#rlv").addEventListener("change", function () { st.lv = this.value; st.shown = PAGE; drawR(); });
    $("#rmax").addEventListener("change", function () { st.max = +this.value; st.shown = PAGE; drawR(); });
    $("#rfav").addEventListener("click", function () { st.fav = !st.fav; this.setAttribute("aria-pressed", st.fav); st.shown = PAGE; drawR(); });
    $("#rmore").addEventListener("click", function () { st.shown += PAGE; drawR(); });
    $("#recipes").addEventListener("click", function (e) { if (e.target.id === "rreset") reset(); });
    rq.addEventListener("input", function () { st.q = rq.value.trim(); st.shown = PAGE; drawR(); });
    $("#rfav b").textContent = favs.length;
    syncFridge();
    drawR();
    var h = /^#r=(.+)$/.exec(location.hash);
    if (h) { var id = decodeURIComponent(h[1]); if (byId(id)) openR(id); }
  }

  /* ---------- 소개: 레시피 사진 출처 ---------- */
  if (page === "intro" && MG.RECIPES) {
    var rl = $("#recipe-credits");
    if (rl) rl.innerHTML = MG.RECIPES.filter(function (r) { return r.ph; }).map(function (r) {
      return "<li>" + esc(r.t) + ' · <a href="' + esc(r.ph.url) + '" target="_blank" rel="noopener">' + esc(r.ph.file) + "</a> · " + esc(r.ph.by) + " · " + esc(r.ph.lic) + "</li>";
    }).join("");
  }

  /* ---------- 친환경농산물 ---------- */
  if (page === "eco") {
    var LBL = {
      kind: ["인증 구분", "‘유기농’ 또는 ‘무농약’ 중 하나가 적혀요. 이 농산물이 어느 단계의 인증인지 알려 주는 가장 중요한 칸입니다. ‘자연산’, ‘청정’ 같은 말은 인증 구분이 아니에요."],
      no: ["인증번호", "인증서마다 붙는 고유 번호예요. 친환경인증관리정보시스템에서 번호로 조회하면 실제로 인증을 받은 곳인지 확인할 수 있습니다. 번호가 없거나 흐릿하면 판매처에 물어보세요."],
      who: ["생산자 · 산지", "누가 어디서 키웠는지 적히는 칸이에요. 인증은 생산자 단위로 나가기 때문에 생산자 이름이 인증서와 같은지가 확인 포인트입니다. 산지는 제철 산지와 맞는지 비교할 때도 쓸 수 있어요."],
      item: ["품목 · 무게", "인증은 품목별로 나와요. 같은 농장이어도 인증받은 품목만 친환경으로 팔 수 있습니다. 라벨의 품목과 실제 들어 있는 품목이 같은지 한 번 봐 주세요."],
      org: ["인증기관", "심사를 맡은 인증기관 이름입니다. 정부가 지정한 민간 기관이 생산 과정을 심사하고 인증서를 내줘요."],
      date: ["유효 기간", "인증이 유효한 날짜예요. 이 날짜가 지났다면 친환경으로 팔 수 없는 상태입니다. 보통 1년 단위로 갱신하기 때문에 오래 진열된 상품일수록 날짜를 꼭 보세요."]
    };
    function showLbl(k) {
      $$(".lb").forEach(function (b) { var on = b.dataset.k === k; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      $("#lblEx").innerHTML = "<h4>" + esc(LBL[k][0]) + "</h4><p>" + esc(LBL[k][1]) + "</p>";
    }
    $(".lbl").addEventListener("click", function (e) { var b = e.target.closest(".lb"); if (b) showLbl(b.dataset.k); });
    showLbl("kind");

    /* 체크리스트 */
    var CHK = [
      "‘유기농’ 또는 ‘무농약’ 문구가 적혀 있어요",
      "인증번호가 적혀 있어요",
      "생산자 이름과 산지가 적혀 있어요",
      "인증 유효 기간이 지나지 않았어요",
      "포장이 뜯기거나 라벨을 덧붙인 흔적이 없어요",
      "같은 단위 가격을 다른 곳과 비교해 봤어요",
      "의심스러우면 인증번호를 조회해 봤어요"
    ];
    var checks = (function () { try { return JSON.parse(localStorage.getItem("ecoChecks")) || []; } catch (e) { return []; } })();
    function drawChecks() {
      var n = checks.length;
      $("#checkBox").innerHTML =
        '<div class="chk-top"><b id="chkTxt">' + CHK.length + "개 중 " + n + "개 확인했어요</b>" +
        '<button type="button" class="linkbtn" id="chkReset"' + (n ? "" : " hidden") + ">처음부터 다시</button></div>" +
        '<div class="chk-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + CHK.length + '" aria-valuenow="' + n + '"><i style="width:' + (n / CHK.length * 100) + '%"></i></div>' +
        '<ul class="chk">' + CHK.map(function (t, i) {
          return '<li><label><input type="checkbox" data-i="' + i + '"' + (checks.indexOf(i) > -1 ? " checked" : "") + "><span>" + esc(t) + "</span></label></li>";
        }).join("") + "</ul>" +
        '<p class="chk-done"' + (n === CHK.length ? "" : " hidden") + '>모두 확인했어요. 이 정도면 안심하고 고르셔도 됩니다.</p>';
    }
    document.addEventListener("change", function (e) {
      var c = e.target.closest && e.target.closest(".chk input"); if (!c) return;
      var i = +c.dataset.i, k = checks.indexOf(i);
      if (c.checked && k < 0) checks.push(i); else if (!c.checked && k > -1) checks.splice(k, 1);
      try { localStorage.setItem("ecoChecks", JSON.stringify(checks)); } catch (er) {}
      $("#chkTxt").textContent = CHK.length + "개 중 " + checks.length + "개 확인했어요";
      var bar = $(".chk-bar"); bar.setAttribute("aria-valuenow", checks.length); bar.firstChild.style.width = (checks.length / CHK.length * 100) + "%";
      $(".chk-done").hidden = checks.length !== CHK.length; $("#chkReset").hidden = !checks.length;
    });
    document.addEventListener("click", function (e) {
      if (e.target.id === "chkReset") { checks = []; try { localStorage.removeItem("ecoChecks"); } catch (er) {} drawChecks(); }
    });

    /* 가격 비교 */
    function drawPrice() {
      $("#priceBox").innerHTML =
        '<div class="pc-form"><label>품목<select id="pcItem">' + MG.ITEMS.map(function (i, k) { return '<option value="' + k + '">' + esc(i.n) + "</option>"; }).join("") + "</select></label>" +
        '<label>내가 본 친환경 가격 (원)<input id="pcPrice" type="number" inputmode="numeric" min="0" step="10" placeholder="예: 5000"></label></div>' +
        '<p class="pc-unit" id="pcUnit"></p><div id="pcOut" class="pc-out" aria-live="polite"></div>';
      $("#pcItem").addEventListener("change", calcPrice);
      $("#pcPrice").addEventListener("input", calcPrice);
      calcPrice();
    }
    function calcPrice() {
      var it = MG.ITEMS[+$("#pcItem").value], v = +$("#pcPrice").value, avg = it.r[3];
      $("#pcUnit").innerHTML = "비교 기준: <b>" + esc(it.u) + "</b> · 오늘 일반 소매 평균 <b>" + won(avg) + "</b> (입력하는 가격도 이 단위로 맞춰 주세요)";
      var out = $("#pcOut");
      if (!v || v < 0) { out.innerHTML = '<p class="pc-hint">가격을 입력하면 비교 결과가 여기에 나와요.</p>'; return; }
      var r = v / avg, diffW = v - avg, mx = Math.max(v, avg), msg;
      if (r <= 1) msg = "일반 소매 평균보다 싸거나 같은 가격이에요. 이 가격에 친환경이라면 인증 마크와 유효 기간을 한 번 더 확인해 보세요.";
      else if (r <= 1.5) msg = "일반 평균보다 약 " + Math.round((r - 1) * 100) + "% 비싸요. 친환경 농산물이 이 정도 더 비싼 건 흔한 편입니다.";
      else if (r <= 2.5) msg = "일반 평균의 " + r.toFixed(1) + "배예요. 판매처마다 차이가 커서, 같은 단위로 두세 곳 비교해 보시길 권해요.";
      else msg = "일반 평균의 " + r.toFixed(1) + "배로 차이가 큰 편이에요. 단위(개·kg·포기)가 같은지부터 확인해 보세요.";
      out.innerHTML =
        '<div class="pc-bars"><div class="pc-bar"><span>일반 소매 평균</span><div><i class="a" style="width:' + (avg / mx * 100) + '%"></i></div><b>' + won(avg) + "</b></div>" +
        '<div class="pc-bar"><span>내가 본 가격</span><div><i class="b" style="width:' + (v / mx * 100) + '%"></i></div><b>' + won(v) + "</b></div></div>" +
        '<p class="pc-sum">차이 <b class="' + (diffW > 0 ? "up" : diffW < 0 ? "down" : "flat") + '">' + (diffW > 0 ? "+" : diffW < 0 ? "−" : "") + won(Math.abs(Math.round(diffW))) + "</b> · 평균의 <b>" + r.toFixed(2) + "배</b></p>" +
        '<p class="pc-msg">' + esc(msg) + '</p><p class="pc-link"><a href="retail.html?search=' + encodeURIComponent(it.n) + '">' + esc(it.n) + " 소매 시세 자세히 보기 →</a></p>";
    }

    /* 제철 산지 (inSeason은 위쪽 공용 함수) */
    var month = new Date().getMonth() + 1;
    function drawSeason() {
      $("#seasonBox").innerHTML =
        '<div class="ss-top"><label>달 선택<select id="ssMonth">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (m) { return '<option value="' + m + '"' + (m === month ? " selected" : "") + ">" + m + "월</option>"; }).join("") + '</select></label><span class="ss-n" id="ssN" role="status"></span></div><div class="ss-grid" id="ssGrid"></div>';
      $("#ssMonth").addEventListener("change", function () { month = +this.value; fillSeason(); });
      fillSeason();
    }
    function fillSeason() {
      var l = MG.SPECIALS.filter(function (s) { return inSeason(s.season, month); });
      $("#ssN").textContent = month + "월에 만날 수 있는 특산물 " + l.length + "개";
      $("#ssGrid").innerHTML = l.map(function (s) {
        return '<article class="ss"><h3>' + esc(s.name) + '</h3><span class="badge">' + esc(s.reg + " " + s.city) + "</span><p>" + esc(s.desc) + "</p><small>제철 " + esc(s.season) + "</small>" +
          '<div class="ss-l">' + (s.item ? '<a href="retail.html?search=' + encodeURIComponent(s.item) + '">' + esc(s.item) + " 시세 →</a>" : "") + '<a href="specialties.html">지도에서 보기 →</a></div></article>';
      }).join("") || '<p class="empty">이 달에 등록된 제철 특산물이 아직 없어요. 다른 달을 골라 보세요.</p>';
    }

    /* 스켈레톤 → 실제 내용 (글꼴이 준비되면 교체, 최소 0.4초는 보여줘서 깜빡이지 않게) */
    var t0 = Date.now();
    var fontsReady = (document.fonts && document.fonts.ready) ? Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 900); })]) : Promise.resolve();
    fontsReady.then(function () {
      setTimeout(function () {
        drawChecks(); drawPrice(); drawSeason();
        ["checkBox", "priceBox", "seasonBox"].forEach(function (id) { var b = $("#" + id); b.setAttribute("aria-busy", "false"); b.classList.add("loaded"); });
      }, Math.max(0, 400 - (Date.now() - t0)));
    });
  }
  }
  (MG.ready || Promise.resolve()).then(render);
})();
