import { describe, expect, it } from "vitest";
import { MUNICIPAL_ZONES, STATUS_LABELS } from "../utils/constants";

describe("frontend constants", () => {
  it("defines expected municipal zones and status labels", () => {
    expect(MUNICIPAL_ZONES).toContain("Downtown District");
    expect(STATUS_LABELS.in_progress).toBe("In Progress");
    expect(STATUS_LABELS.resolved).toBe("Resolved");
  });
});
