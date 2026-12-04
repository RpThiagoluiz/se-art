import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FormField } from "./form-field";
import { Input } from "./input";

describe("FormField", () => {
  it("labels its control", () => {
    render(
      <FormField label="Title">{(field) => <Input {...field} />}</FormField>,
    );

    const input = screen.getByRole("textbox", { name: "Title" });
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).not.toHaveAttribute("aria-describedby");
  });

  it("marks optional fields in the label", () => {
    render(
      <FormField label="Description" optional>
        {(field) => <Input {...field} />}
      </FormField>,
    );

    expect(
      screen.getByRole("textbox", { name: "Description (optional)" }),
    ).toBeInTheDocument();
  });

  it("marks the control invalid and links it to the error message", () => {
    render(
      <FormField label="Title" error="Title is required">
        {(field) => <Input {...field} />}
      </FormField>,
    );

    const input = screen.getByRole("textbox", { name: "Title" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Title is required");
  });

  it("links the character count to the control, after the error", () => {
    render(
      <FormField
        label="Description"
        error="Description must be at most 1000 characters"
        count={{ value: 1001, max: 1000 }}
      >
        {(field) => <Input {...field} />}
      </FormField>,
    );

    expect(screen.getByRole("textbox")).toHaveAccessibleDescription(
      "Description must be at most 1000 characters 1001/1000",
    );
  });
});
