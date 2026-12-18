import { render, screen } from "@testing-library/react";
import { FileText } from "lucide-react";
import { describe, expect, it } from "vitest";
import { StatCard } from "../components/StatCard";

describe("StatCard", () => {
  it("renders label, value, and sublabel", () => {
    render(<StatCard label="Total Reports" value={42} sublabel="Last 30 days" icon={FileText} />);
    expect(screen.getByText("Total Reports")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("Last 30 days")).toBeInTheDocument();
  });
});
