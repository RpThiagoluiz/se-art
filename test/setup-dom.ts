import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Testing Library only cleans up automatically when test globals are enabled.
// They are not (explicit imports), so unmount after every test here.
afterEach(() => {
  cleanup();
});

// jsdom has no modal dialog support. These follow the browser's observable behavior:
// `showModal()` sets `open`; `close()` removes it and fires `close`.
HTMLDialogElement.prototype.showModal ??= function showModal(
  this: HTMLDialogElement,
) {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
  if (!this.hasAttribute("open")) return;
  this.removeAttribute("open");
  this.dispatchEvent(new Event("close"));
};

// jsdom has no IntersectionObserver either. This one never reports an intersection;
// tests that need to trigger it replace it with `vi.stubGlobal`.
globalThis.IntersectionObserver ??= class {
  readonly root = null;
  readonly rootMargin = "0px";
  readonly thresholds = [0];
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
} as unknown as typeof IntersectionObserver;
