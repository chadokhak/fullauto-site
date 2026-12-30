// Lambda function URL, payload 2.0. No request or token logging.
import { createHash } from "node:crypto";
import { handlerFor } from "./oauth.mjs";
const origin = "https://fullauto.kr";
const keyOf = (s) => createHash("sha256").update(s).digest("hex");
const expires = () => Math.floor(Date.now() / 1000) + 7200;

export function makeHandler(config, store, call = fetch) {
  return async (event) => {
    const method = event.requestContext?.http?.method;
    const url = event.rawPath;
    const headers = event.headers || {};
    const out = {
      "cache-control": "no-store",
      "content-type": "application/json",
    };
    const send = (statusCode, data = {}) => ({
      statusCode,
      headers: out,
      body: statusCode === 204 ? "" : JSON.stringify(data),
    });
    if (headers.origin !== origin) return send(403);
    Object.assign(out, {
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "POST",
      "access-control-allow-headers": "content-type,x-requested-with",
    });
    if (method === "OPTIONS") return send(204);
    if (
      method !== "POST" ||
      headers["x-requested-with"] !== "FullAuto" ||
      headers["content-type"] !== "application/json"
    )
      return send(403);
    if (
      ![
        "/shorts-auth/login",
        "/shorts-auth/logout",
        "/shorts-auth/renew",
      ].includes(url)
    )
      return send(404);
    const raw = event.body || "";
    if (event.isBase64Encoded || raw.length > 4096) return send(400);
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return send(400);
    }
    if (!body || typeof body !== "object") return send(400);
    const login = url.endsWith("/login");
    const sessions = new Map();
    try {
      if (!login) {
        if (!/^[A-Za-z0-9_-]{43}$/.test(body.sid || "")) return send(401);
        const key = keyOf(body.sid);
        if (url.endsWith("/logout")) {
          await store.remove(key);
          return send(200);
        }
        const value = await store.get(key);
        if (!value || value.ttl <= Math.floor(Date.now() / 1000))
          return send(401);
        sessions.set(body.sid, { refresh: value.refresh, last: Date.now() });
      }
      const processRequest = handlerFor(config, call, sessions);
      let result;
      await processRequest(
        {
          method,
          url,
          headers,
          async *[Symbol.asyncIterator]() {
            yield raw;
          },
        },
        {
          setHeader() {},
          writeHead(status) {
            result = status;
          },
          end(data) {
            result = send(result, JSON.parse(data));
          },
        },
      );
      if (result.statusCode === 200) {
        const sid = login ? JSON.parse(result.body).sid : body.sid;
        await store.save(
          keyOf(sid),
          sessions.get(sid).refresh,
          expires(),
          login,
        );
      } else if (result.statusCode === 401 && !login)
        await store.remove(keyOf(body.sid));
      return result;
    } catch {
      return send(503);
    }
  };
}

let runtime;
async function setup() {
  const { DynamoDBClient, GetItemCommand, PutItemCommand, DeleteItemCommand } =
    await import("@aws-sdk/client-dynamodb");
  const { SSMClient, GetParameterCommand } = await import(
    "@aws-sdk/client-ssm"
  );
  const {
    CLIENT_ID,
    CHANNEL_ID,
    TABLE: TableName,
    SECRET_PARAMETER: Name,
  } = process.env;
  const db = new DynamoDBClient({});
  const secret = await new SSMClient({}).send(
    new GetParameterCommand({ Name, WithDecryption: true }),
  );
  const pk = (key) => ({ pk: { S: key } });
  return makeHandler(
    { CLIENT_ID, CHANNEL_ID, CLIENT_SECRET: secret.Parameter.Value },
    {
      async get(key) {
        const { Item } = await db.send(
          new GetItemCommand({ TableName, Key: pk(key), ConsistentRead: true }),
        );
        return Item && { ttl: Number(Item.ttl.N), refresh: Item.token.S };
      },
      async save(key, refresh, ttl, login) {
        await db.send(
          new PutItemCommand({
            TableName,
            Item: {
              ...pk(key),
              token: { S: refresh },
              ttl: { N: String(ttl) },
            },
            ConditionExpression: login
              ? "attribute_not_exists(pk)"
              : "attribute_exists(pk)",
          }),
        );
      },
      async remove(key) {
        await db.send(new DeleteItemCommand({ TableName, Key: pk(key) }));
      },
    },
  );
}
export async function handler(event) {
  try {
    runtime ??= await setup();
    return await runtime(event);
  } catch {
    return { statusCode: 503, body: "{}" };
  }
}
