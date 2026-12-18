import { describe, expect, it } from "vitest";
import { clearAuthTokens, getAccessToken, setAuthTokens } from "../services/api";

describe("api token storage helpers", () => {
  it("stores, reads, and clears JWT tokens in localStorage", () => {
    clearAuthTokens();
    expect(getAccessToken()).toBeNull();
    setAuthTokens("access-123", "refresh-456");
    expect(getAccessToken()).toBe("access-123");
    clearAuthTokens();
    expect(getAccessToken()).toBeNull();
  });
});
