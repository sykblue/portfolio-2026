// KAMIS 일일 소매·도매 시세를 서버에서 대신 불러 주는 함수.
// 인증키는 Vercel 환경변수 KAMIS_KEY 에만 둔다(코드·응답에 넣지 않는다).
// KAMIS가 '1일 전' 값을 비워 보내는 시간대가 있어, 받아 둔 값을 기억했다가 채운다(인스턴스 메모리, 같은 기준일만).
const good = {};
const isNum = (v) => /^[\d,]+$/.test(String(v == null ? "" : v));

module.exports = async function handler(req, res) {
  const key = process.env.KAMIS_KEY;
  if (!key) return res.status(503).json({ error: "KAMIS_KEY 환경변수가 없습니다." });
  const url = "https://www.kamis.or.kr/service/price/xml.do?action=dailySalesList&p_cert_key=" + encodeURIComponent(key) + "&p_cert_id=test&p_returntype=json";
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { "user-agent": "Mozilla/5.0 (mulgatalk)" } });
    if (!r.ok) throw new Error("KAMIS 응답 " + r.status);
    const data = await r.json();
    if (!data || !Array.isArray(data.price)) throw new Error("응답 구조가 예상과 다릅니다.");
    data.price.forEach((x) => {
      const k = x.product_cls_code + "|" + x.productName + "|" + x.lastest_day;
      if (isNum(x.dpr2)) good[k] = x.dpr2; else if (good[k]) x.dpr2 = good[k];
    });
    res.setHeader("cache-control", "public, s-maxage=600, stale-while-revalidate=3600");
    return res.status(200).json(data);
  } catch (e) {
    return res.status(502).json({ error: "시세 서버에서 응답을 받지 못했습니다.", detail: String(e && e.message || e) });
  } finally { clearTimeout(timer); }
};
