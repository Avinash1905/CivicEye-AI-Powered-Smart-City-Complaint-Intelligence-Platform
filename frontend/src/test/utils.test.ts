import { describe, expect, it } from "vitest";
import { formatDistance, formatFileSize, formatLandmark } from "../utils/formatters";

describe("formatters", () => {
  it("formats landmarks without duplicating prepositions", () => {
    expect(formatLandmark("Central Metro")).toBe("Near Central Metro");
    expect(formatLandmark("Near Municipal Library")).toBe("Near Municipal Library");
    expect(formatLandmark(null)).toBeNull();
  });

  it("formats distances in meters and kilometers", () => {
    expect(formatDistance(350)).toBe("350 m");
    expect(formatDistance(1460)).toBe("1.5 km");
  });

  it("formats file sizes cleanly", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2.0 KB");
    expect(formatFileSize(2 * 1024 * 1024)).toBe("2.0 MB");
  });
});
