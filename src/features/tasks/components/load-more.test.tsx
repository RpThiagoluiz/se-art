import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LoadMore, type LoadMoreProps } from "./load-more";

let observerCallback: IntersectionObserverCallback | null = null;

beforeEach(() => {
  observerCallback = null;
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback) {
        observerCallback = callback;
      }
      observe() {}
      disconnect() {
        observerCallback = null;
      }
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function scrollIntoView() {
  observerCallback?.(
    [{ isIntersecting: true } as IntersectionObserverEntry],
    {} as IntersectionObserver,
  );
}

function renderLoadMore(props: Partial<LoadMoreProps> = {}) {
  const onLoadMore = vi.fn();
  render(
    <LoadMore
      hasMore
      isLoading={false}
      failed={false}
      showEnd={false}
      onLoadMore={onLoadMore}
      {...props}
    />,
  );
  return onLoadMore;
}

describe("LoadMore", () => {
  it("loads the next page when the end of the list comes into view", () => {
    const onLoadMore = renderLoadMore();

    scrollIntoView();

    expect(onLoadMore).toHaveBeenCalledOnce();
  });

  it.each<[string, Partial<LoadMoreProps>]>([
    ["a page is already loading", { isLoading: true }],
    ["the last attempt failed", { failed: true }],
    ["there is nothing left", { hasMore: false }],
  ])("does not load automatically when %s", (_, props) => {
    const onLoadMore = renderLoadMore(props);

    scrollIntoView();

    expect(onLoadMore).not.toHaveBeenCalled();
  });

  it("offers a Load more button for keyboard and screen reader users", async () => {
    const onLoadMore = renderLoadMore();

    await userEvent.click(screen.getByRole("button", { name: "Load more" }));

    expect(onLoadMore).toHaveBeenCalledOnce();
  });

  it("announces that more tasks are loading", () => {
    renderLoadMore({ isLoading: true });

    expect(screen.getByRole("status")).toHaveTextContent("Loading more tasks…");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("explains a failure and lets the user try again", async () => {
    const onLoadMore = renderLoadMore({ failed: true });

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Couldn't load more tasks.",
    );
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(onLoadMore).toHaveBeenCalledOnce();
  });

  it("says when every task has been loaded", () => {
    renderLoadMore({ hasMore: false, showEnd: true });

    expect(screen.getByRole("status")).toHaveTextContent(
      "You're all caught up",
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
