/* KAMIS 실시간 시세: /api/kamis(서버 함수)에서 받은 값으로 MG.ITEMS의 소매(r)·도매(w) 가격을 덮어쓴다.
   받지 못하면 data.js의 스냅샷을 그대로 쓴다. 응답은 localStorage에 30분 캐시. */
(function () {
  var MG = window.MG; if (!MG || !MG.ITEMS) return;
  /* 물가톡 품목 → KAMIS 품목명 [소매, 도매] */
  var MAP = {
    "배추": ["배추/가을", "배추/가을"], "대파": ["파/대파", "파/대파"], "마늘": ["깐마늘(국산)/깐마늘(국산)", "깐마늘(국산)/깐마늘(대서)"],
    "고추": ["풋고추/청양고추", "풋고추/청양고추"], "양파": ["양파/양파", "양파/양파"], "무": ["무/가을", "무/가을"],
    "감자": ["감자/수미(노지)", "감자/수미(노지)"], "당근": ["당근/무세척(국산)", "당근/무세척(국산)"], "사과": ["사과/후지", "사과/후지"],
    "배": ["배/신고", "배/신고"], "고등어": ["고등어/국산(신선 냉장)(大)", "고등어/생선"], "갈치": ["갈치/국산(냉장)(中)", "갈치/냉동"],
    "오징어": ["물오징어/연근해(냉동)(中)", "물오징어/연근해(냉동)"], "돼지고기": ["돼지/삼겹살", ""], "소고기": ["소/등심(1+등급)", ""], "계란": ["계란/XL30구(일반란)", ""]
  };
  var KEEP = {};
  Object.keys(MAP).forEach(function (n) { if (MAP[n][0]) KEEP["01|" + MAP[n][0]] = 1; if (MAP[n][1]) KEEP["02|" + MAP[n][1]] = 1; });
  var num = function (s) { s = String(s == null ? "" : s).replace(/,/g, ""); return /^\d+(\.\d+)?$/.test(s) ? +s : NaN; };
  /* KAMIS는 dpr1=오늘, dpr2=1일 전, dpr3=1개월 전, dpr4=1년 전. 물가톡 배열은 반대 순서 */
  /* 1일 전(dpr2)만 비어 있으면 오늘 값으로 채우고 표시(전일 대비 0%). 나머지가 비면 쓰지 않는다 */
  var four = function (x) {
    var a = [num(x.dpr4), num(x.dpr3), num(x.dpr2), num(x.dpr1)];
    if (!(a[0] > 0 && a[1] > 0 && a[3] > 0)) return null;
    if (!(a[2] > 0)) { a[2] = a[3]; a.noPrev = true; }
    return a;
  };
  var head = function (u) { return String(u || "").split("(")[0].trim(); };
  function apply(price) {
    var by = {}, latest = "", n = 0; MG.NOPREV = 0;
    price.forEach(function (x) { by[x.product_cls_code + "|" + x.productName] = x; });
    MG.ITEMS.forEach(function (it) {
      var m = MAP[it.n]; if (!m) return;
      var r = by["01|" + m[0]], r4 = r && four(r);
      if (r4 && head(it.u) === head(r.unit)) { it.r = r4.slice(); if (r4.noPrev) { it.noPrev = true; MG.NOPREV = (MG.NOPREV || 0) + 1; } else it.noPrev = false; n++; if (r.lastest_day > latest) latest = r.lastest_day; }
      var w = m[1] && by["02|" + m[1]], w4 = w && four(w);
      if (w4 && head(it.wu) === head(w.unit)) it.w = w4;
    });
    if (n) { MG.LIVE = true; if (latest) MG.UPDATED = latest; }
    return n;
  }
  var fresh = false;
  try {
    var c = JSON.parse(localStorage.getItem("mgLive"));
    if (c && c.price && apply(c.price)) fresh = Date.now() - c.t < 30 * 60 * 1000;
  } catch (e) {}
  function load() {
    return fetch("/api/kamis").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      var keep = d.price.filter(function (x) { return KEEP[x.product_cls_code + "|" + x.productName]; }).map(function (x) {
        return { product_cls_code: x.product_cls_code, productName: x.productName, unit: x.unit, lastest_day: x.lastest_day, dpr1: x.dpr1, dpr2: x.dpr2, dpr3: x.dpr3, dpr4: x.dpr4 };
      });
      if (apply(keep)) { try { localStorage.setItem("mgLive", JSON.stringify({ t: Date.now(), price: keep })); } catch (e) {} }
    });
  }
  /* app.js는 MG.ready가 끝난 뒤 화면을 그린다: 캐시가 신선하면 바로, 아니면 최대 1.5초 기다린다 */
  if (fresh) { MG.ready = Promise.resolve(); load().catch(function () {}); }
  else MG.ready = new Promise(function (done) { var t = setTimeout(done, 1500); load().catch(function () {}).then(function () { clearTimeout(t); done(); }); });
})();
