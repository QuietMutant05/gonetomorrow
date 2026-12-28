import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { api } from '../src/api.js';
import { MapPage } from '../src/pages/MapPage.jsx';

const team = {
  people: [
    { id: 'p1', name: 'Asha', role: 'Engineer', isSample: false },
    { id: 'p2', name: 'Ravi', role: '', isSample: false },
  ],
  services: [
    {
      id: 's1',
      name: 'Shop',
      importance: 'High',
      owners: ['p1'],
      dependsOn: [],
      ownersLeft: ['p1'],
      state: 'thin',
    },
  ],
  access: [],
  handovers: [],
  score: 100,
};

const impact = {
  awayIds: ['p1'],
  days: null,
  scoreNow: 100,
  scoreAfter: 100,
  services: [{ id: 's1', state: 'down', ownersLeft: [] }],
  handovers: [
    {
      serviceId: 's1',
      urgent: true,
      backup: { personId: 'p2', reason: 'Runs the fewest services (0)' },
    },
  ],
  accessToRemove: [{ id: 'a1', personId: 'p1', system: 'AWS production', level: 'Admin' }],
};

const plan = {
  protect: 'High',
  scoreNow: 100,
  scoreAfter: 0,
  isPossible: true,
  steps: [
    { serviceId: 's1', personId: 'p2', reason: 'Runs the fewest services (0)', scoreAfter: 0 },
  ],
};

function openPage() {
  render(
    <MemoryRouter>
      <MapPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.spyOn(api, 'getTeam').mockResolvedValue(team);
  vi.spyOn(api, 'getPlan').mockResolvedValue(plan);
  vi.spyOn(api, 'getImpact').mockResolvedValue(impact);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('shows what stops and what to do when a person is pressed, and undoes it', async () => {
  openPage();
  expect(await screen.findByText('Only one person')).toBeTruthy();

  await userEvent.click(screen.getByRole('button', { name: /Asha/ }));
  expect(await screen.findByText('Nobody can run it')).toBeTruthy();
  expect(screen.getByText('AWS production')).toBeTruthy();
  expect(screen.getByText('Before they go')).toBeTruthy();

  await userEvent.click(screen.getByRole('button', { name: /Asha/ }));
  expect(screen.getByText('Only one person')).toBeTruthy();
});

it('offers the sample team when there is nothing yet', async () => {
  api.getTeam.mockResolvedValueOnce({
    people: [],
    services: [],
    access: [],
    handovers: [],
    score: 0,
  });
  const load = vi.spyOn(api, 'loadSampleTeam').mockResolvedValue(team);
  openPage();

  await userEvent.click(await screen.findByRole('button', { name: 'Load the sample team' }));

  expect(load).toHaveBeenCalled();
  expect(await screen.findByRole('button', { name: /Asha/ })).toBeTruthy();
});

it('asks about a holiday with the number of days', async () => {
  api.getImpact.mockResolvedValue({ ...impact, days: 14, accessToRemove: [] });
  openPage();

  await userEvent.click(await screen.findByRole('button', { name: /Asha/ }));
  await userEvent.click(screen.getByRole('button', { name: 'On holiday' }));

  expect(await screen.findByText('Find cover')).toBeTruthy();
  expect(api.getImpact).toHaveBeenLastCalledWith(['p1'], 14);
});

it('shows the smartest fix while nobody is chosen', async () => {
  openPage();
  expect(await screen.findByText('1 handover takes the risk from 100 to 0.')).toBeTruthy();

  await userEvent.selectOptions(screen.getByLabelText('Protect'), 'Low');
  expect(api.getPlan).toHaveBeenLastCalledWith('Low');
});

it('starts a handover from the plan', async () => {
  const start = vi.spyOn(api, 'startHandover').mockResolvedValue({});
  openPage();

  await userEvent.click(await screen.findByRole('button', { name: 'Start handover' }));

  expect(start).toHaveBeenCalledWith({ service: 's1', person: 'p2' });
});

it('asks for a first service when there are only people', async () => {
  api.getTeam.mockResolvedValueOnce({ ...team, services: [], score: 0 });
  openPage();
  expect(await screen.findByText(/No services yet/)).toBeTruthy();
});
