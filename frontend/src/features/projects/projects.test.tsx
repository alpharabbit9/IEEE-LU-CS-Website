import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import {
  PeopleField,
  toPeople,
} from '@/features/members/components/people-field';
import type { Contributor } from '@/features/members/types';
import { ProjectCard } from './components/public/project-card';
import { projectPeriod } from './period';
import { projectHref, readProjectQuery } from './public-projects';
import { projectSchema, toBody, toValues } from './schema';
import type { Project } from './types';

jest.mock('@/features/members/components/member-picker', () => ({
  MemberPicker: ({
    onPick,
  }: {
    onPick: (member: { id: string; fullName: string }) => void;
  }) => (
    <button onClick={() => onPick({ id: 'm2', fullName: 'Bela Khan' })}>
      Pick Bela
    </button>
  ),
}));

const PROJECT: Project = {
  slug: 'flood-watch',
  title: 'Flood Watch',
  summary: 'Warns a village before the water arrives.',
  description: null,
  category: { slug: 'hardware', name: 'Hardware' },
  coverUrl: null,
  repoUrl: 'https://example.com/code',
  demoUrl: null,
  startedAt: '2025-03-01',
  completedAt: '2025-06-01',
  techStack: ['ESP32'],
  team: [
    { slug: 'ada', fullName: 'Ada Roy', photoUrl: null, role: 'Lead' },
    { slug: null, fullName: 'Outside Helper', photoUrl: null, role: null },
  ],
};

it.each([
  ['2025-03-01', '2025-06-10', 'March 2025 to June 2025'],
  ['2025-06-01', '2025-06-10', 'June 2025'],
  ['2025-03-01', null, 'Since March 2025'],
  [null, '2025-06-10', 'June 2025'],
  [null, null, ''],
])('says when it was made: %s to %s', (startedAt, completedAt, text) => {
  expect(projectPeriod({ startedAt, completedAt })).toBe(text);
});

it('links members to their profile, others stay a name', () => {
  render(<ProjectCard project={PROJECT} />);
  expect(screen.getByRole('link', { name: /Ada Roy/ })).toHaveAttribute(
    'href',
    '/members/ada',
  );
  expect(screen.queryByRole('link', { name: /Outside Helper/ })).toBeNull();
  expect(screen.getByRole('link', { name: /Code/ })).toHaveAttribute(
    'rel',
    expect.stringContaining('noopener'),
  );
  expect(screen.queryByRole('link', { name: /Try it/ })).toBeNull();
});

it('ignores filters that make no sense', () => {
  expect(
    readProjectQuery({ category: '../x', year: '20', member: 'ada' }),
  ).toEqual({ category: '', year: '', member: 'ada', cursor: '' });
  expect(projectHref('flood-watch', 'ada')).toBe(
    '/innovations?member=ada#flood-watch',
  );
});

it('refuses an end before the start and a project without people', () => {
  const values = {
    ...toValues(),
    title: 'Flood Watch',
    summary: 'Warns a village in time.',
    categoryId: 'c1',
    startedAt: '2025-06-01',
    completedAt: '2025-03-01',
  };
  const team = [{ memberId: 'm1', name: 'Ada Roy' }];
  const messages = (input: object) =>
    projectSchema.safeParse(input).error?.issues.map(({ message }) => message);
  expect(messages(values)).toContain('Add at least one person.');
  expect(messages({ ...values, team })).toEqual(['It ends before it starts.']);
  expect(toBody({ ...values, team })).toMatchObject({
    description: null,
    team: [{ memberId: 'm1', externalName: null }],
  });
});

function Team() {
  const [people, setPeople] = useState<Contributor[]>([
    { memberId: 'm1', name: 'Ada Roy', role: '' },
  ]);
  return (
    <>
      <PeopleField
        label="Team"
        hint="Everybody"
        max={3}
        withRoles
        value={people}
        onChange={setPeople}
      />
      <output>{JSON.stringify(toPeople(people))}</output>
    </>
  );
}

it('builds a team by keyboard: add, name a role, reorder, remove', async () => {
  const user = userEvent.setup();
  render(<Team />);
  await user.click(screen.getByText('Pick Bela'));
  await user.type(screen.getByLabelText('Add someone else'), ' Chen {Enter}');
  // Three is the limit here, so there is nothing left to add with.
  expect(screen.queryByLabelText('Add someone else')).toBeNull();
  await user.type(screen.getByLabelText('What Bela Khan did'), 'Maps');
  await user.click(screen.getByRole('button', { name: 'Move Bela Khan up' }));
  await user.click(screen.getByRole('button', { name: 'Remove Ada Roy' }));
  expect(JSON.parse(document.querySelector('output')!.textContent)).toEqual([
    { memberId: 'm2', externalName: null, role: 'Maps' },
    { memberId: null, externalName: 'Chen', role: null },
  ]);
});
