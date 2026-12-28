import { HOLIDAY_DAYS } from '../constants.js';

// Gone for good, or only on holiday? `days` is null when they leave for good.
export function WhatIfControls({ days, onChange }) {
  const onHoliday = days !== null;

  function handleDaysChange(event) {
    const value = Math.round(Number(event.target.value));
    if (value >= 1 && value <= 365) onChange(value);
  }

  return (
    <div className="what-if" role="group" aria-label="How long are they gone?">
      <button
        type="button"
        className="choice"
        aria-pressed={!onHoliday}
        onClick={() => onChange(null)}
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
    </div>
  );
}
