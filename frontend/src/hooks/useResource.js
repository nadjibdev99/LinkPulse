import { useCallback, useEffect, useState } from "react";

const isEmptyList = (data) => Array.isArray(data) && data.length === 0;

/**
 * fetcher and isEmpty must be stable (defined outside the component, or useCallback),
 * otherwise the request repeats on every render.
 */
export function useResource(
  fetcher,
  isEmpty = isEmptyList,
  coldStartMs = 4000,
) {
  const [status, setStatus] = useState("loading");
  const [data, setData] = useState();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");

    // A slow first response usually means the server is still waking up
    const slow = setTimeout(() => setStatus("coldStart"), coldStartMs);

    fetcher(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setData(result);
        setStatus(isEmpty(result) ? "empty" : "ready");
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error(err);
        setStatus("error");
      })
      .finally(() => clearTimeout(slow));

    return () => {
      clearTimeout(slow);
      controller.abort();
    };
  }, [fetcher, isEmpty, coldStartMs, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return { status, data, retry };
}
