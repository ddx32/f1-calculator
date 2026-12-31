import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

import { useStore } from "../store";

const initialStoreState = useStore.getState();

afterEach(() => {
  cleanup();
  if (typeof localStorage !== "undefined") localStorage.clear();
  useStore.setState(initialStoreState, true);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

// jsdom doesn't implement <dialog> modality; a minimal open/close shim.
// The Worker tests run in Node, without a DOM.
if (typeof HTMLDialogElement !== "undefined") {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
}
