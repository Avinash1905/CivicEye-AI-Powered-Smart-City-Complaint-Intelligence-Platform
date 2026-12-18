import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SeverityBar } from "../components/SeverityBar";

describe("SeverityBar", () => {
  it("clamps and renders severity score", () => {
    render(<SeverityBar score={88.6} />);
    expect(screen.getByText("89/100")).toBeInTheDocument();
  });

  it("hides label when showLabel is false", () => {
    render(<SeverityBar score={40} showLabel={false} />);
    expect(screen.queryByText(/Severity Score/i)).not.toBeInTheDocument();
  });
});
