import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PriorityBadge, StatusBadge } from "../components/StatusBadge";

describe("StatusBadge and PriorityBadge", () => {
  it("renders all complaint status labels", () => {
    render(
      <div>
        <StatusBadge status="submitted" />
        <StatusBadge status="under_review" />
        <StatusBadge status="resolved" />
        <StatusBadge status="reopened" />
      </div>
    );
    expect(screen.getByText(/submitted/i)).toBeInTheDocument();
    expect(screen.getByText(/under review/i)).toBeInTheDocument();
    expect(screen.getByText(/resolved/i)).toBeInTheDocument();
    expect(screen.getByText(/reopened/i)).toBeInTheDocument();
  });

  it("renders all priority tiers", () => {
    render(
      <div>
        <PriorityBadge priority="low" />
        <PriorityBadge priority="medium" />
        <PriorityBadge priority="high" />
        <PriorityBadge priority="critical" />
      </div>
    );
    expect(screen.getByText(/^low$/i)).toBeInTheDocument();
    expect(screen.getByText(/^medium$/i)).toBeInTheDocument();
    expect(screen.getByText(/^high$/i)).toBeInTheDocument();
    expect(screen.getByText(/^critical$/i)).toBeInTheDocument();
  });
});
