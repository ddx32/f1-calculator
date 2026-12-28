import { useState } from "react";

/** Runs one request at a time and keeps its error message. */
export function useAction() {
  const [error, setError] = useState<string>();
  const [isPending, setIsPending] = useState(false);

  const run = async <T,>(
    action: () => Promise<{ data: T; error?: undefined } | { error: string }>,
    onSuccess: (data: T) => void | Promise<void>,
  ) => {
    setIsPending(true);
    const result = await action();
    setError(result.error);
    if (result.error === undefined) await onSuccess(result.data);
    setIsPending(false);
  };

  return {
    run,
    isPending,
    errorMessage: error && <p role="alert">{error}</p>,
  };
}
