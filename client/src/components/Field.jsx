import { useId } from 'react';

// A label, an input and its error message. `as` can be "input", "select" or "textarea".
export function Field({ label, error, as: Input = 'input', children, ...inputProps }) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...inputProps}
      >
        {children}
      </Input>
      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
