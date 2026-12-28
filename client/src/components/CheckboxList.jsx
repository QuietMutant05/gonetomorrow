// Lets the user pick any number of items. `selected` is a list of ids.
export function CheckboxList({ legend, help, items, selected, onChange }) {
  function toggle(id) {
    onChange(selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id]);
  }

  return (
    <fieldset className="checkbox-list">
      <legend>{legend}</legend>
      <p className="muted">{items.length === 0 ? 'Nothing to choose from yet.' : help}</p>
      {items.map((item) => (
        <label key={item.id}>
          <input
            type="checkbox"
            checked={selected.includes(item.id)}
            onChange={() => toggle(item.id)}
          />
          {item.name}
        </label>
      ))}
    </fieldset>
  );
}
