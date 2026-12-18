import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useDebounce } from "../hooks/useDebounce";

describe("useDebounce", () => {
  it("delays updating value until timeout elapses", () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ val }) => useDebounce(val, 250), {
      initialProps: { val: "pothole" },
    });

    expect(result.current).toBe("pothole");
    rerender({ val: "waterlogging" });
    expect(result.current).toBe("pothole");

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(result.current).toBe("waterlogging");
    vi.useRealTimers();
  });
});
