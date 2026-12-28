import { useState } from 'react';
import { HOLIDAY_DAYS } from '../constants.js';

// Gone for good, or only on holiday? `days` is null when they leave for good.
export function WhatIfControls({ days, onChange }) {
  const onHoliday = days !== null;
  const [isValid, setIsValid] = useState(true);

  function handleDaysChange(event) {
    const value = Number(event.target.value);
    const isWholeDays = Number.isInteger(value) && value >= 1 && value <= 365;
    setIsValid(isWholeDays);
    if (isWholeDays) onChange(value);
  }

  return (
    <div className="what-if" role="group" aria-label="How long are they gone?">
      <button
        type="button"
        className="choice"
        aria-pressed={!onHoliday}
        onClick={() => {
          setIsValid(true);
          onChange(null);
        }}
      >
        Leaves for good
      </button>
      <button
        type="button"
        className="choice"
        aria-pressed={onHoliday}
        onClick={() => onChange(days ?? HOLIDAY_DAYS)}
      >
        On holiday
      </button>
      {onHoliday && (
        <label>
          for{' '}
          <input type="number" min={1} max={365} defaultValue={days} onChange={handleDaysChange} />{' '}
          days
        </label>
      )}
      {onHoliday && !isValid && <span className="field-error">Use a number from 1 to 365.</span>}
    </div>
  );
}
