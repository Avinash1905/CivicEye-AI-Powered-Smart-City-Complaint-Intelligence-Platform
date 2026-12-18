import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { Footer } from "../components/Footer";

describe("Footer", () => {
  it("renders CivicEye tagline and navigation links", () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    );
    expect(screen.getByText(/Making Every Civic Issue Visible/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "City Map" })).toBeInTheDocument();
  });
});
