import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LoadingSkeleton } from "../components/LoadingSkeleton";

describe("LoadingSkeleton", () => {
  it("renders accessible loading indicator with requested rows", () => {
    const { container } = render(<LoadingSkeleton rows={4} />);
    expect(screen.getByLabelText("Loading content")).toBeInTheDocument();
    expect(container.querySelectorAll(".h-20")).toHaveLength(4);
  });
});
