import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_PROD_SITE,
  DEFAULT_SITE,
  DeviceClient,
  externalAllowed,
  sameOrigin,
  siteOrigin,
  toPushable,
} from "../src/site-bridge.js";

test("siteOrigin accepts https and local http only", () => {
  assert.equal(
    siteOrigin("https://onboard.example/app"),
    "https://onboard.example",
  );
  assert.equal(siteOrigin("http://localhost:3100"), "http://localhost:3100");
  assert.equal(siteOrigin("http://evil.example"), new URL(DEFAULT_SITE).origin);
  assert.equal(siteOrigin("not a url"), new URL(DEFAULT_SITE).origin);
  assert.equal(siteOrigin(undefined), new URL(DEFAULT_SITE).origin);
  assert.equal(
    siteOrigin(undefined, DEFAULT_PROD_SITE),
    new URL(DEFAULT_PROD_SITE).origin,
  );
});

test("navigation rules", () => {
  assert.equal(
    sameOrigin("http://localhost:3000/app", "http://localhost:3000"),
    true,
  );
  assert.equal(
    sameOrigin("http://localhost:3001/app", "http://localhost:3000"),
    false,
  );
  assert.equal(externalAllowed("https://github.com"), true);
  assert.equal(externalAllowed("file:///c:/x"), false);
});

test("toPushable keeps only the fields the site accepts", () => {
  const out = toPushable({
    repository: "r",
    commit: "c",
    question: "q",
    abstained: 0,
    statements: [],
    cited_evidence: [],
    extra: 1,
  });
  assert.deepEqual(out, {
    repository: "r",
    commit: "c",
    question: "q",
    abstained: false,
    statements: [],
    cited_evidence: [],
  });
});

function fakeFetch(routes) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, init });
    const [status, body] = routes[new URL(url).pathname] ?? [404, {}];
    return { status, json: async () => body };
  };
  return { impl, calls };
}

test("device flow start, poll and push", async () => {
  const { impl, calls } = fakeFetch({
    "/api/device/code": [
      200,
      {
        deviceCode: "dc",
        userCode: "BCDF-GHJK",
        verificationUri: "http://localhost:3000/app/device",
      },
    ],
    "/api/device/token": [200, { status: "approved", token: "tok" }],
    "/api/device/push": [200, { ok: true, itemId: "i1" }],
  });
  const client = new DeviceClient("http://localhost:3000", impl);
  assert.deepEqual(await client.start(), {
    ok: true,
    deviceCode: "dc",
    userCode: "BCDF-GHJK",
    verificationUri: "http://localhost:3000/app/device",
  });
  assert.deepEqual(await client.poll("dc"), {
    status: "approved",
    token: "tok",
  });
  assert.deepEqual(
    await client.push("tok", { repository: "r", commit: "c", question: "q" }),
    { ok: true, itemId: "i1" },
  );
  assert.equal(calls[2].init.headers.Authorization, "Bearer tok");
});

test("device start resolves relative verificationUri", async () => {
  const { impl } = fakeFetch({
    "/api/device/code": [
      200,
      {
        deviceCode: "dc",
        userCode: "BCDF-GHJK",
        verificationUri: "/app/device",
      },
    ],
  });
  const client = new DeviceClient("https://onboard.example", impl);
  assert.equal(
    (await client.start()).verificationUri,
    "https://onboard.example/app/device",
  );
});

test("push reports a signed-out token", async () => {
  const { impl } = fakeFetch({
    "/api/device/push": [401, { error: "unauthorized" }],
  });
  const client = new DeviceClient("http://localhost:3000", impl);
  assert.deepEqual(await client.push("bad", {}), {
    ok: false,
    error: "signed_out",
  });
});
