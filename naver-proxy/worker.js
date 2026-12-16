// Find맛집 네이버 검색 중간 서버 (Cloudflare Worker)
// - 네이버 지역검색 API를 "블로그·카페 리뷰 많은 순(sort=comment)"으로 대신 호출
// - 네이버 Client Secret은 Worker의 비밀 변수(NAVER_ID, NAVER_SECRET)에만 저장
// - Find맛집 사이트에서 온 요청만 허용
// 사용: GET /?q=역삼동 맛집&q=역삼동 한식 맛집  (q 최대 20개, 각 5곳)

const ALLOW = ['https://koo901901-cmd.github.io'];
const CACHE_SEC = 6 * 3600; // 같은 검색어는 6시간 동안 저장본 사용 (속도·호출량 절약)

export default {
  async fetch(req, env, ctx) {
    const origin = req.headers.get('Origin') || '';
    const ok = ALLOW.includes(origin);
    const cors = {
      'Access-Control-Allow-Origin': ok ? origin : ALLOW[0],
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Vary': 'Origin',
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (!ok) return json({ error: 'forbidden' }, 403, cors);
    if (!env.NAVER_ID || !env.NAVER_SECRET) return json({ error: 'NAVER_ID / NAVER_SECRET 비밀 변수가 없어요' }, 500, cors);

    const u = new URL(req.url);
    const qs = [...new Set(u.searchParams.getAll('q').map(s => s.trim()).filter(s => s && s.length <= 40))].slice(0, 20);
    if (!qs.length) return json({ error: 'q 가 없어요' }, 400, cors);

    const cache = caches.default;
    async function one(q) {
      const api = 'https://openapi.naver.com/v1/search/local.json?display=5&start=1&sort=comment&query=' + encodeURIComponent(q);
      const key = new Request(api);
      const hit = await cache.match(key);
      if (hit) return { q, items: (await hit.json()).items };
      for (let t = 0; t < 3; t++) {
        const r = await fetch(api, { headers: { 'X-Naver-Client-Id': env.NAVER_ID, 'X-Naver-Client-Secret': env.NAVER_SECRET } });
        if (r.status === 429) { await new Promise(s => setTimeout(s, 400 * (t + 1))); continue; }
        if (!r.ok) return { q, error: r.status, message: (await r.text()).slice(0, 200) };
        const body = await r.text();
        ctx.waitUntil(cache.put(key, new Response(body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=' + CACHE_SEC } })));
        return { q, items: JSON.parse(body).items };
      }
      return { q, error: 429, message: '네이버 호출이 너무 잦아요' };
    }

    // 네이버 초당 호출 제한을 넘지 않도록 4개씩 나눠서 호출
    const out = new Array(qs.length); let i = 0;
    const lane = async () => { while (i < qs.length) { const k = i++; out[k] = await one(qs[k]); } };
    await Promise.all([lane(), lane(), lane(), lane()]);
    return json({ results: out }, 200, cors);
  },
};

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), { status, headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' } });
}
