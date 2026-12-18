import { render, screen } from "@testing-library/react";
import { MapPin } from "lucide-react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "../components/EmptyState";

describe("EmptyState", () => {
  it("renders title, description, and optional action", () => {
    render(
      <EmptyState
        icon={MapPin}
        title="No complaints found"
        description="Try adjusting your map filters."
        action={<button type="button">Reset Filters</button>}
      />
    );
    expect(screen.getByText("No complaints found")).toBeInTheDocument();
    expect(screen.getByText("Try adjusting your map filters.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset Filters" })).toBeInTheDocument();
  });
});
