import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ThemeProvider, useTheme } from "../contexts/ThemeContext";

const ThemeProbe = () => {
  const { theme, toggleTheme } = useTheme();
  return (
    <button type="button" onClick={toggleTheme}>
      mode:{theme}
    </button>
  );
};

describe("ThemeContext", () => {
  it("toggles between light and dark themes", () => {
    render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>
    );
    const btn = screen.getByRole("button");
    expect(btn.textContent).toBe("mode:light");
    fireEvent.click(btn);
    expect(btn.textContent).toBe("mode:dark");
  });
});
