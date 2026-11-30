import { describe, expect, it } from "vitest";
import { buildApp } from "./index.js";

describe("API smoke test", () => {
  it("should build app", () => {
    const app = buildApp();
    expect(app).toBeDefined();
  });

  it("should return health response shape", async () => {
    const app = buildApp();
    const res = await app.inject({
      method: "GET",
      url: "/api/health",
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { status: string; timestamp: string; version: string };
    expect(body.status).toBe("ok");
    expect(body.version).toBe("0.1.0");
    expect(typeof body.timestamp).toBe("string");
  });
});
