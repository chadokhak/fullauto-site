import { makeHandler } from "./lambda.mjs";
import assert from "node:assert/strict";
const db = new Map(),
  CHANNEL_ID = "UC" + "B".repeat(22),
  CLIENT_ID = "123.apps.googleusercontent.com";
const store = {
  get: (k) => db.get(k),
  remove: (k) => db.delete(k),
  save: (k, refresh, ttl) => db.set(k, { refresh, ttl }),
};
const event = (path, body) => ({
  requestContext: { http: { method: "POST" } },
  rawPath: "/shorts-auth/" + path,
  headers: {
    origin: "https://fullauto.kr",
    "content-type": "application/json",
    "x-requested-with": "FullAuto",
  },
  body: JSON.stringify(body),
});
const run = (path, body) =>
  makeHandler(
    { CLIENT_ID, CHANNEL_ID, CLIENT_SECRET: "fake" },
    store,
    async (url, { body }) => {
      if (url.includes("/channels"))
        return Response.json({ items: [{ id: CHANNEL_ID }] });
      if (body.has("code"))
        return Response.json({
          access_token: "first",
          expires_in: 3600,
          refresh_token: "private",
        });
      assert.equal(body.get("refresh_token"), "private");
      return Response.json({ access_token: "second", expires_in: 3600 });
    },
  )(event(path, body));
const login = await run("login", { code: "mock", client: CLIENT_ID });
assert.equal(login.statusCode, 200);
const { sid } = JSON.parse(login.body);
assert(!db.has(sid) && !login.body.includes("private"));
assert.equal(JSON.parse((await run("renew", { sid })).body).token, "second");
assert.equal((await run("logout", { sid })).statusCode, 200);
assert.equal((await run("renew", { sid })).statusCode, 401);
console.log("cold start renewal, logout and session isolation passed");
