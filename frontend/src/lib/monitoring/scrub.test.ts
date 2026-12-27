import { scrub } from './scrub';

it('keeps the error and nothing about the visitor', () => {
  const sent = scrub({
    exception: {
      values: [{ type: 'Error', value: 'No ada@example.org, 01711-123456' }],
    },
    request: { url: 'https://x/me?email=ada@example.org' },
    user: { ip_address: '1.2.3.4' },
    breadcrumbs: ['typed something'],
  });
  expect(sent).toEqual({
    exception: {
      values: [{ type: 'Error', value: 'No [REMOVED], [REMOVED]' }],
    },
    message: undefined,
  });
});
