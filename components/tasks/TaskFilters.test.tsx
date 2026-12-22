// @vitest-environment happy-dom
import { act } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount, type } from "./dom";

const replace = vi.fn();
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/tasks",
}));
vi.mock("next-intl", () => ({ useTranslations: () => (k: string) => k }));

import { TaskFilters } from "./TaskFilters";

const props = { query: "", onlyMine: false, canFilterMine: true };
const input = (el: HTMLElement) =>
  el.querySelector<HTMLInputElement>("input[type=search]")!;
const toggle = (el: HTMLElement) =>
  el.querySelector<HTMLInputElement>("input[type=checkbox]")!;

describe("TaskFilters", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    replace.mockClear();
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("waits 300 ms after typing before updating the URL", () => {
    const { el } = mount(<TaskFilters {...props} />);
    type(input(el), " kim ");
    act(() => vi.advanceTimersByTime(299));
    expect(replace).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(replace).toHaveBeenCalledWith("/tasks?q=kim", { scroll: false });
  });

  it("drops the query from the URL when the search is cleared", () => {
    const { el } = mount(<TaskFilters {...props} query="kim" />);
    type(input(el), "");
    act(() => vi.advanceTimersByTime(300));
    expect(replace).toHaveBeenCalledWith("/tasks", { scroll: false });
  });

  it("toggles own duties at once and keeps the search text", () => {
    const { el } = mount(<TaskFilters {...props} query="kim" />);
    act(() => toggle(el).click());
    expect(replace).toHaveBeenCalledWith("/tasks?q=kim&mine=1", {
      scroll: false,
    });
  });

  it("disables the toggle when the member can't be identified", () => {
    const { el } = mount(<TaskFilters {...props} canFilterMine={false} />);
    expect(toggle(el).disabled).toBe(true);
    expect(el.querySelector("label")?.title).toBe("onlyMineUnavailable");
  });

  it("shows a query that changed outside (back/forward) without navigating", () => {
    const { el, rerender } = mount(<TaskFilters {...props} query="kim" />);
    rerender(<TaskFilters {...props} query="sam" />);
    expect(input(el).value).toBe("sam");
    act(() => vi.advanceTimersByTime(500));
    expect(replace).not.toHaveBeenCalled();
  });
});
