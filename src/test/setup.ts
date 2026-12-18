import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

import { useStore } from "../store";

const initialStoreState = useStore.getState();

afterEach(() => {
  cleanup();
  useStore.setState(initialStoreState, true);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
