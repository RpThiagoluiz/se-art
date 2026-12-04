import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Testing Library only cleans up automatically when test globals are enabled.
// They are not (explicit imports), so unmount after every test here.
afterEach(() => {
  cleanup();
});
