import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "../App";
import { PriorityBadge, StatusBadge } from "../components/StatusBadge";

globalThis.fetch = vi.fn(() =>
  Promise.resolve({
    ok: true,
    headers: new Headers({ "content-type": "application/json" }),
    json: () =>
      Promise.resolve({
        total_complaints: 6,
        resolved_complaints: 2,
        active_complaints: 3,
        resolution_rate_percent: 33.3,
        avg_resolution_hours: 72.0,
        active_field_workers: 2,
        includes_demo_data: true,
      }),
  })
) as unknown as typeof fetch;

describe("CivicEye Frontend", () => {
  it("renders landing page headline and CTAs", () => {
    render(<App />);
    expect(screen.getByText(/Faster Civic Resolution/i)).toBeInTheDocument();
    expect(screen.getByText(/Explore City Map/i)).toBeInTheDocument();
  });

  it("renders status and priority badges", () => {
    render(
      <div>
        <StatusBadge status="in_progress" />
        <PriorityBadge priority="critical" />
      </div>
    );
    expect(screen.getByText(/in progress/i)).toBeInTheDocument();
    expect(screen.getByText(/critical/i)).toBeInTheDocument();
  });
});
