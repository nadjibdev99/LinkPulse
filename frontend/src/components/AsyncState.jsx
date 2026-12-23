/** Renders the slot that matches the resource status. Adds no markup of its own. */
export function AsyncState({ status, data, loading, coldStart = loading, empty, error, children }) {
  switch (status) {
    case 'coldStart':
      return coldStart;
    case 'empty':
      return empty;
    case 'error':
      return error;
    case 'ready':
      return children(data);
    default:
      return loading;
  }
}
