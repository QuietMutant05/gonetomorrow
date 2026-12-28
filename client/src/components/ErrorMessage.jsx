export function ErrorMessage({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="error-box" role="alert">
      <span>{message}</span>
      {onRetry && (
        <button type="button" className="button-plain" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
