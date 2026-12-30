// Dedicated HTTPS reverse proxy path /shorts-auth/*; one instance, in-memory refresh credentials.
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { pathToFileURL } from "node:url";
const origin = "https://fullauto.kr";
export function service(config, call = fetch) {
  return createServer(handlerFor(config, call));
}
export function handlerFor(
  { CLIENT_ID, CLIENT_SECRET, CHANNEL_ID },
  call = fetch,
  sessions = new Map(),
) {
  if (
    !CLIENT_ID?.endsWith(".apps.googleusercontent.com") ||
    !CLIENT_SECRET ||
    !/^UC[\w-]{22}$/.test(CHANNEL_ID || "")
  )
    throw Error("Set CLIENT_ID, CLIENT_SECRET and CHANNEL_ID");

  let minute = 0,
    count = 0;
  async function exchange(args) {
    const response = await call("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        ...args,
      }),
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok)
      throw Object.assign(Error(), {
        status: response.status === 400 ? 401 : 503,
      });
    const t = await response.json();
    if (!t.access_token || !(t.expires_in > 300)) throw Error();
    return t;
  }
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json");
    function send(code, body = {}) {
      res.writeHead(code);
      res.end(JSON.stringify(body));
    }
    if (req.headers.origin !== origin) return send(403);
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type,X-Requested-With",
    );
    res.setHeader("Access-Control-Allow-Methods", "POST");
    if (req.method === "OPTIONS") return send(204);
    if (
      req.method !== "POST" ||
      req.headers["x-requested-with"] !== "FullAuto" ||
      req.headers["content-type"] !== "application/json"
    )
      return send(403);
    try {
      let raw = "";
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 4096) return send(413);
      }
      let body;
      try {
        body = JSON.parse(raw);
      } catch {
        return send(400);
      }
      if (!body) return send(400);
      const now = Date.now();
      for (const [k, v] of sessions)
        if (now - v.last > 7200000) sessions.delete(k);
      if (req.url === "/shorts-auth/login") {
        if (now - minute > 60000) {
          minute = now;
          count = 0;
        }
        if (++count > 15 || sessions.size >= 10) return send(429);
        if (
          typeof body.code !== "string" ||
          !body.code ||
          body.client !== CLIENT_ID
        )
          return send(400);
        const t = await exchange({
          code: body.code,
          redirect_uri: origin,
          grant_type: "authorization_code",
        });
        if (!t.refresh_token) return send(409);
        const r = await call(
          "https://www.googleapis.com/youtube/v3/channels?mine=true&part=id",
          {
            headers: { Authorization: "Bearer " + t.access_token },
            redirect: "error",
            signal: AbortSignal.timeout(10000),
          },
        );
        if (!r.ok) return send(503);
        const items = (await r.json()).items;
        if (items?.length !== 1 || items[0].id !== CHANNEL_ID) return send(403);
        const sid = randomBytes(32).toString("base64url");
        sessions.set(sid, { refresh: t.refresh_token, last: now });
        return send(200, { sid, token: t.access_token, ttl: t.expires_in });
      }
      const s = sessions.get(body.sid);
      if (!s) return send(401);
      if (req.url === "/shorts-auth/logout") {
        sessions.delete(body.sid);
        return send(200);
      }
      if (req.url !== "/shorts-auth/renew") return send(404);
      if (s.busy) return send(429);
      s.busy = true;
      try {
        const t = await exchange({
          refresh_token: s.refresh,
          grant_type: "refresh_token",
        });
        if (!sessions.has(body.sid)) return send(401);
        s.refresh = t.refresh_token || s.refresh;
        s.last = Date.now();
        return send(200, { token: t.access_token, ttl: t.expires_in });
      } catch (e) {
        if (e.status === 401) sessions.delete(body.sid);
        throw e;
      } finally {
        s.busy = false;
      }
    } catch (e) {
      send(e.status === 401 ? 401 : 503);
    }
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  service(process.env).listen(Number(process.env.PORT || 8791), "127.0.0.1");
