import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { ArticleBody } from '@/components/shared/article-body';
import { TagInput } from '@/components/shared/tag-input';
import { ApiError } from '@/lib/api/api-error';
import { browserApi } from '@/lib/api/browser-client';
import { PostEditor } from './components/post-editor';
import { PostCard } from './components/public/post-card';
import type { PostCardData } from './types';

jest.mock('@/lib/api/browser-client', () => ({ browserApi: jest.fn() }));
const push = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
// Tiptap needs a real browser; e2e/posts.spec.ts covers it.
jest.mock('@/components/shared/article-field', () => ({
  __esModule: true,
  default: ({
    value,
    onChange,
    error,
  }: {
    value: string;
    onChange: (html: string) => void;
    error?: string;
  }) => (
    <>
      <textarea
        aria-label="Text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {error}
    </>
  ),
}));
const api = jest.mocked(browserApi);
jest.setTimeout(30_000);
beforeEach(() => {
  api.mockReset();
  push.mockReset();
});

const TYPES = [{ id: 't1', code: 'OPINION', name: 'Opinion' }];
const DRAFT = { id: 'p1', submissionId: 's1', status: 'DRAFT', coverUrl: null };

const editor = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PostEditor />
    </QueryClientProvider>,
  );
const fill = async () => {
  const user = userEvent.setup();
  await screen.findByRole('option', { name: 'Opinion' });
  await user.type(screen.getByLabelText('Title'), 'Write it down');
  await user.selectOptions(screen.getByLabelText('Type'), 'Opinion');
  await user.type(await screen.findByLabelText('Text'), 'Because.');
  await user.type(screen.getByLabelText('Tags (optional)'), 'Teamwork{Enter}');
  return user;
};

it('stores first and submits then, with what was typed', async () => {
  api.mockImplementation((path) =>
    Promise.resolve((path === '/posts/types' ? TYPES : DRAFT) as never),
  );
  editor();
  const user = await fill();
  await user.click(screen.getByRole('button', { name: 'Submit for review' }));
  await waitFor(() => expect(push).toHaveBeenCalledWith('/me/submissions'));
  expect(api).toHaveBeenCalledWith('/me/posts', {
    method: 'POST',
    body: {
      title: 'Write it down',
      typeId: 't1',
      body: 'Because.',
      tags: ['Teamwork'],
    },
  });
  expect(api).toHaveBeenLastCalledWith('/me/submissions/s1/submit', {
    method: 'POST',
  });
});

it('changes the same draft when submitting failed the first time', async () => {
  let refused = false;
  api.mockImplementation((path) => {
    if (path === '/posts/types') return Promise.resolve(TYPES as never);
    if (path.endsWith('/submit') && !refused) {
      refused = true;
      return Promise.reject(
        new ApiError(400, {
          code: 'VALIDATION_FAILED',
          details: [{ field: 'body', messages: ['Write something first.'] }],
        }),
      );
    }
    return Promise.resolve(DRAFT as never);
  });
  editor();
  const user = await fill();
  const submit = screen.getByRole('button', { name: 'Submit for review' });
  await user.click(submit);
  expect(
    (await screen.findAllByText('Write something first.')).length,
  ).toBeGreaterThan(0);
  await user.click(submit);
  await waitFor(() => expect(push).toHaveBeenCalled());
  expect(
    api.mock.calls
      .filter(([, options]) => options?.body)
      .map(([path, options]) => `${options?.method} ${path}`),
  ).toEqual(['POST /me/posts', 'PUT /me/posts/p1']);
});

it('collects tags without repeating one', async () => {
  function Field() {
    const [tags, setTags] = useState<string[]>([]);
    return (
      <TagInput
        id="tags"
        label="Tags"
        hint="Press Enter"
        max={2}
        value={tags}
        onChange={setTags}
      />
    );
  }
  render(<Field />);
  const user = userEvent.setup();
  const input = screen.getByLabelText('Tags', { selector: 'input' });
  await user.type(input, 'AI{Enter}ai,Web,More');
  expect(
    screen.getAllByRole('listitem').map((item) => item.textContent),
  ).toEqual(['AI', 'Web']);
  expect(input).toBeDisabled();
  await user.click(screen.getByRole('button', { name: 'Remove AI' }));
  expect(input).toBeEnabled();
});

// A constant: JSX would read the entities itself in a plain attribute.
const ARTICLE =
  '<h3>One</h3><pre><code>&lt;h3&gt;&lt;img </code></pre><img src="https://a.test/x.webp" alt="x">';
it('prepares an article without touching what is meant as text', () => {
  const { container } = render(<ArticleBody html={ARTICLE} />);
  expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('One');
  expect(container.querySelector('code')).toHaveTextContent('<h3><img');
  expect(container.querySelector('pre')).toHaveAttribute('tabindex', '0');
  expect(screen.getByRole('img')).toHaveAttribute('loading', 'lazy');
});

it('names an author without a public profile, but links nowhere', () => {
  const post: PostCardData = {
    slug: 'a',
    title: 'A post',
    excerpt: 'Text',
    coverUrl: null,
    readingTimeMinutes: 1,
    publishedAt: '2026-03-01T20:00:00.000Z',
    type: { code: 'OPINION', name: 'Opinion' },
    tags: [],
    author: { slug: null, fullName: 'Ada Author', photoUrl: null },
  };
  render(<PostCard post={post} />);
  expect(screen.getAllByRole('link')).toHaveLength(1);
  // The day in Sylhet, where it is already the next one.
  expect(screen.getByText('2 March 2026')).toBeInTheDocument();
});
