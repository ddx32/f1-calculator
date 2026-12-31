import { Component, ReactNode, Suspense } from "react";

/** Holds a React.lazy screen, so that a failed download breaks only itself. */
export class LazyContent extends Component<
  { children: ReactNode },
  { hasFailed: boolean }
> {
  state = { hasFailed: false };

  static getDerivedStateFromError = () => ({ hasFailed: true });

  render() {
    if (this.state.hasFailed) {
      return (
        <p role="alert">Couldn&apos;t load this. Reload the page to retry.</p>
      );
    }
    return (
      <Suspense fallback={<p role="status">Loading…</p>}>
        {this.props.children}
      </Suspense>
    );
  }
}
