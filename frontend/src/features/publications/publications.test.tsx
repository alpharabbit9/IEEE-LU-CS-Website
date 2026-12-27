import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PublicationEntry } from './components/public/publication-entry';
import { publicationSchema, toValues } from './schema';
import type { Publication } from './types';

const ONE: Publication = {
  slug: 'small-networks',
  title: 'Small networks',
  abstract: 'How small can a model become?',
  type: { code: 'JOURNAL', name: 'Journal article' },
  venue: 'Example Journal',
  publicationDate: '2026-02-01',
  doi: '10.5555/x',
  xploreUrl: null,
  citation: 'A. Roy, “Small networks,” Example Journal, 2026.',
  hasPdf: false,
  authors: [
    { slug: 'ada', fullName: 'Ada Roy', photoUrl: null },
    { slug: null, fullName: 'Outside Author', photoUrl: null },
  ],
};

it('shows the authors in order and offers only what exists', () => {
  render(<PublicationEntry publication={ONE} />);
  expect(screen.getByText(/Outside Author/)).toHaveTextContent(
    'Ada Roy, Outside Author',
  );
  expect(screen.getByRole('link', { name: 'Ada Roy' })).toHaveAttribute(
    'href',
    '/members/ada',
  );
  expect(screen.getByRole('link', { name: /DOI/ })).toHaveAttribute(
    'href',
    'https://doi.org/10.5555/x',
  );
  expect(screen.queryByRole('link', { name: /PDF|Xplore/ })).toBeNull();
});

it('copies the citation and says so', async () => {
  const user = userEvent.setup();
  render(<PublicationEntry publication={ONE} />);
  await user.click(screen.getByRole('button', { name: /Copy citation/ }));
  expect(await navigator.clipboard.readText()).toBe(ONE.citation);
  expect(screen.getByRole('status')).toHaveTextContent('Copied');
});

it('explains when the browser refuses to copy', async () => {
  const user = userEvent.setup();
  jest.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error());
  render(<PublicationEntry publication={ONE} />);
  await user.click(screen.getByRole('button', { name: /Copy citation/ }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Mark the text');
});

it.each([
  ['10.1109/5.771073', '', true],
  ['https://doi.org/10.1109/5.771073', '', true],
  ['not-a-doi', '', false],
  ['', 'https://ieeexplore.ieee.org/document/1', true],
  ['', 'https://ieeexplore.ieee.org.evil.example/1', false],
])('checks the DOI %s and the address %s', (doi, xploreUrl, isValid) => {
  const values = {
    ...toValues(undefined, [{ memberId: 'm1', name: 'Ada Roy' }]),
    title: 'Small networks',
    abstract: 'How small can a model become?',
    typeId: 't1',
    venue: 'Example Journal',
    publicationDate: '2026-02-01',
    doi,
    xploreUrl,
  };
  expect(publicationSchema.safeParse(values).success).toBe(isValid);
});
