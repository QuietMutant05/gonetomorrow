// The row of teammates. Pressing one asks "what if they left tomorrow?".
export function PersonPicker({ people, awayIds, onToggle }) {
  return (
    <div className="picker" role="group" aria-label="Who leaves tomorrow?">
      {people.map((person) => (
        <button
          key={person.id}
          type="button"
          className="person-button"
          aria-pressed={awayIds.includes(person.id)}
          onClick={() => onToggle(person.id)}
        >
          <span className="avatar" aria-hidden="true">
            {person.name[0].toUpperCase()}
          </span>
          <span>
            <strong>{person.name}</strong>
            <small>{person.role || 'No role yet'}</small>
          </span>
        </button>
      ))}
    </div>
  );
}
