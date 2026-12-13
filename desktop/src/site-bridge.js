export const DEFAULT_SITE = "http://localhost:3000";
export const DEFAULT_PROD_SITE = "https://onboard.vercel.app";

export function siteOrigin(raw, fallback = DEFAULT_SITE) {
  try {
    const url = new URL(raw || fallback);
    if (
      url.protocol !== "https:" &&
      !(
        url.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(url.hostname)
      )
    ) {
      return new URL(fallback).origin;
    }
    return url.origin;
  } catch {
    return new URL(fallback).origin;
  }
}

export function sameOrigin(target, origin) {
  try {
    return new URL(target).origin === origin;
  } catch {
    return false;
  }
}

export function externalAllowed(target) {
  try {
    return new URL(target).protocol === "https:";
  } catch {
    return false;
  }
}

export function toPushable(answer) {
  return {
    repository: answer.repository,
    commit: answer.commit,
    question: answer.question,
    abstained: Boolean(answer.abstained),
    statements: answer.statements ?? [],
    cited_evidence: answer.cited_evidence ?? [],
  };
}

export class DeviceClient {
  constructor(origin, fetchImpl) {
    this.origin = origin;
    this.fetch = fetchImpl;
  }

  async post(path, body, token) {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await this.fetch(`${this.origin}${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body ?? {}),
    });
    const data = await response.json().catch(() => ({}));
    return { status: response.status, data };
  }

  async start() {
    const { status, data } = await this.post("/api/device/code");
    if (status !== 200 || typeof data.deviceCode !== "string")
      return { ok: false };
    return {
      ok: true,
      deviceCode: data.deviceCode,
      userCode: data.userCode,
      verificationUri: new URL(
        data.verificationUri || "/app/device",
        this.origin,
      ).toString(),
    };
  }

  async poll(deviceCode) {
    const { data } = await this.post("/api/device/token", { deviceCode });
    return data.status === "approved" && typeof data.token === "string"
      ? { status: "approved", token: data.token }
      : { status: data.status ?? "invalid" };
  }

  async push(token, answer) {
    const { status, data } = await this.post(
      "/api/device/push",
      toPushable(answer),
      token,
    );
    if (status === 401) return { ok: false, error: "signed_out" };
    return status === 200
      ? { ok: true, itemId: data.itemId }
      : { ok: false, error: data.error ?? "failed", message: data.message };
  }
}
