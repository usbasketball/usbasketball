import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import type { ReactElement } from "react";

// React 19 needs this flag to run `act` outside a testing library.
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

/** Minimal render helper (no @testing-library dependency); needs a DOM test environment. */
export function mount(ui: ReactElement) {
  const el = document.createElement("div");
  document.body.append(el);
  const root: Root = createRoot(el);
  act(() => root.render(ui));
  return {
    el,
    rerender: (next: ReactElement) => act(() => root.render(next)),
    unmount: () => {
      act(() => root.unmount());
      el.remove();
    },
  };
}

/** Types into a controlled React input. */
export function type(input: HTMLInputElement, value: string) {
  const set = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )!.set!;
  act(() => {
    set.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
