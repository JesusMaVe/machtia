import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { TodaySkeleton } from "./TodaySkeleton";

describe("TodaySkeleton", () => {
  it("announces loading without showing a spinner button", () => {
    render(<TodaySkeleton />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading today");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
