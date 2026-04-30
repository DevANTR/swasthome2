import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Badge, StatusChip } from "./Badge";

describe("Badge", () => {
  it("renders children", () => {
    render(<Badge>hello</Badge>);
    expect(screen.getByText("hello")).toBeInTheDocument();
  });
});

describe("StatusChip", () => {
  it("maps each status to its label", () => {
    const { rerender } = render(<StatusChip status="active" />);
    expect(screen.getByText("Active")).toBeInTheDocument();
    rerender(<StatusChip status="expired" />);
    expect(screen.getByText("Expired")).toBeInTheDocument();
    rerender(<StatusChip status="inactive" />);
    expect(screen.getByText("Inactive")).toBeInTheDocument();
    rerender(<StatusChip status="pending" />);
    expect(screen.getByText("Pending")).toBeInTheDocument();
  });
});
