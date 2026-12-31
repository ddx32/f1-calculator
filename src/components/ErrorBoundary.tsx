import { Component, ReactNode } from "react";

import { LoadError } from "./layout/LoadError";

/** Shows a message instead of a blank page when rendering fails. */
export class ErrorBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };

  // React only supports error boundaries as classes. It logs the error itself.
  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <LoadError
        title="Something went wrong"
        message="The page ran into an unexpected error. Reloading it usually helps."
        action="Reload"
        onRetry={() => window.location.reload()}
      />
    );
  }
}
