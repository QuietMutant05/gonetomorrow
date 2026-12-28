// An error that carries the HTTP status code to answer with.
export function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}
