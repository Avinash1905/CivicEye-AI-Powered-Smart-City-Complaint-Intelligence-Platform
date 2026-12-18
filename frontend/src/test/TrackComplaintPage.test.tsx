import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TrackComplaintPage } from "../pages/TrackComplaintPage";

describe("TrackComplaintPage", () => {
  it("renders tracking ID search input and submit button", () => {
    render(<TrackComplaintPage />);
    expect(screen.getByText(/Track a Civic Complaint/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Track$/i })).toBeInTheDocument();
  });
});
