import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import HomePage from "./page";

describe("Home page", () => {
  it("renders the brand and a single Login link, no signup", () => {
    render(<HomePage />);
    expect(screen.getByText("Swasthomeo")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /login/i })).toHaveAttribute("href", "/login");
    // Hard constraint: no public signup.
    expect(screen.queryByText(/sign up/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/register/i)).not.toBeInTheDocument();
  });
});
