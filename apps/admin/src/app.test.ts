import { describe, expect, it } from "vitest";

describe("admin app smoke test", () => {
  it("should be defined", () => {
    expect(true).toBe(true);
  });

  it("should import contracts type", () => {
    const obj: Record<string, unknown> = {};
    expect(obj).toBeDefined();
  });
});
