import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { CheckboxList } from '../components/CheckboxList.jsx';
import { ErrorMessage } from '../components/ErrorMessage.jsx';
import { Field } from '../components/Field.jsx';

export function ImportPage() {
  const [link, setLink] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);
    try {
      setResult(await api.lookUpRepo(link));
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  return (
    <>
      <div>
        <h1>Who knows which part of the code?</h1>
        <p className="muted">
          Paste a public GitHub repo. The names come from the latest 100 commits in each folder, and
          nothing is saved unless you add it.
        </p>
      </div>
      <form className="panel inline-form" onSubmit={handleSubmit}>
        <Field
          label="GitHub link"
          placeholder="https://github.com/owner/repo"
          value={link}
          maxLength={300}
          required
          onChange={(event) => setLink(event.target.value)}
        />
        <button type="submit" className="button" disabled={loading}>
          {loading ? 'Reading…' : 'Look it up'}
        </button>
      </form>
      <ErrorMessage message={error} />
      {result && <Suggestions key={result.repo} result={result} />}
    </>
  );
}

function Suggestions({ result }) {
  const navigate = useNavigate();
  // The ticked people for each folder, for example { server: ['asha'] }.
  const [ticked, setTicked] = useState({});
  const [error, setError] = useState('');

  const chosen = result.folders.filter(({ folder }) => ticked[folder]?.length > 0);

  async function handleAdd() {
    try {
      await api.importFolders(
        chosen.map(({ folder }) => ({ name: folder, people: ticked[folder] })),
      );
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  }

  if (result.folders.length === 0) {
    return <p className="empty">This repo has no folders with commits to read.</p>;
  }

  return (
    <section className="panel">
      <h2>{result.repo}</h2>
      <p className="muted">
        These are suggestions. Writing code in a folder doesn’t prove that someone can run it alone,
        so tick only the people you know can.
      </p>
      <div className="form-grid">
        {result.folders.map(({ folder, people }) => (
          <CheckboxList
            key={folder}
            legend={folder}
            help={people.length === 1 ? 'Only one person found' : 'Most commits first'}
            items={people.map((name) => ({ id: name, name }))}
            selected={ticked[folder] ?? []}
            onChange={(names) => setTicked({ ...ticked, [folder]: names })}
          />
        ))}
      </div>
      {result.skippedFolders > 0 && (
        <p className="muted">{result.skippedFolders} more folders were left out.</p>
      )}
      <ErrorMessage message={error} />
      <div className="form-actions">
        <button type="button" className="button" disabled={chosen.length === 0} onClick={handleAdd}>
          Add to my team
        </button>
        <span className="muted">Each ticked folder becomes a service.</span>
      </div>
    </section>
  );
}
