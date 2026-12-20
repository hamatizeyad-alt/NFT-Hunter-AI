const API_ORIGIN = "https://api.opensea.io/api/v2";
const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const requestBuckets = new Map();

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...extra } });
}

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== "GET") return json({ error: "هذه الواجهة للقراءة فقط." }, 405);

  const clientIp = request.headers.get("CF-Connecting-IP") || "unknown";
  const now = Date.now();
  const bucket = requestBuckets.get(clientIp) || { start: now, count: 0 };
  if (now - bucket.start > 10 * 60 * 1000) { bucket.start = now; bucket.count = 0; }
  bucket.count += 1;
  requestBuckets.set(clientIp, bucket);
  if (requestBuckets.size > 5000) requestBuckets.clear();
  if (bucket.count > 40) return json({ error: "تم بلوغ حد الطلبات المؤقت لهذا الاتصال. انتظر قليلاً ثم أعد المحاولة." }, 429, { "retry-after": "600" });

  if (!env.OPENSEA_API_KEY) {
    return json({ error: "الخادم غير مكتمل الإعداد: أضف OPENSEA_API_KEY كسِرّ في Cloudflare Pages ثم أعد النشر." }, 503);
  }

  const incoming = new URL(request.url);
  const path = (incoming.searchParams.get("path") || "").replace(/^\/+|\/+$/g, "");
  const params = new URLSearchParams();
  const copy = (name, allowed) => {
    const value = incoming.searchParams.get(name);
    if (value && allowed(value)) params.set(name, value);
  };
  const oneOf = (...values) => value => values.includes(value);
  const limit = value => /^\d{1,3}$/.test(value) && Number(value) >= 1 && Number(value) <= 50;
  let endpoint = "";

  if (path === "chains") {
    endpoint = "/chains";
  } else if (path === "drops") {
    endpoint = "/drops";
    copy("type", oneOf("featured", "upcoming", "recently_minted"));
    copy("limit", limit);
    copy("chains", value => /^[a-z0-9_, -]{1,180}$/i.test(value));
    const cursor = incoming.searchParams.get("cursor");
    if (cursor && cursor.length <= 500) params.set("cursor", cursor);
  } else if (path === "search") {
    endpoint = "/search";
    copy("query", value => value.trim().length > 0 && value.length <= 100);
    copy("asset_types", oneOf("collection", "nft", "token", "account"));
    copy("chains", value => /^[a-z0-9_, -]{1,180}$/i.test(value));
    copy("limit", limit);
    if (!params.has("query")) return json({ error: "أدخل كلمة بحث صحيحة." }, 400);
  } else if (path === "collections") {
    endpoint = "/collections";
    copy("chain", value => /^[a-z0-9_-]{1,40}$/i.test(value));
    copy("limit", limit);
    copy("order_by", oneOf("created_date", "one_day_volume", "seven_day_volume", "thirty_day_volume", "total_volume"));
  } else if (/^chain\/(ethereum|bnb|base|polygon|arbitrum|optimism|avalanche)\/account\/0x[a-f0-9]{40}\/nfts$/i.test(path)) {
    endpoint = "/" + path;
    copy("limit", limit);
    copy("include_auto_hidden", oneOf("true", "false"));
    const cursor = incoming.searchParams.get("next");
    if (cursor && cursor.length <= 500) params.set("next", cursor);
  } else if (/^drops\/[a-z0-9-]{1,100}$/i.test(path)) {
    endpoint = "/" + path;
  } else {
    return json({ error: "المسار المطلوب غير مسموح." }, 400);
  }

  const url = API_ORIGIN + endpoint + (params.size ? "?" + params.toString() : "");
  try {
    const upstream = await fetch(url, { method: "GET", headers: { "accept": "application/json", "x-api-key": env.OPENSEA_API_KEY } });
    const body = await upstream.text();
    const headers = { "content-type": "application/json; charset=utf-8", "cache-control": upstream.ok ? "public, max-age=20, s-maxage=20" : "no-store" };
    if (upstream.status === 429) {
      const retry = upstream.headers.get("retry-after");
      if (retry) headers["retry-after"] = retry;
    }
    return new Response(body, { status: upstream.status, headers });
  } catch {
    return json({ error: "تعذر الوصول إلى OpenSea حالياً. حاول مرة أخرى لاحقاً." }, 502);
  }
}
