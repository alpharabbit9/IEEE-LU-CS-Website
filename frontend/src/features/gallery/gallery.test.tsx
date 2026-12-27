import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AlbumPhotos } from './components/public/album-photos';
import { itemAlt } from './gallery-text';
import { albumSchema, videoSchema } from './schemas';
import type { GalleryItem } from './types';
import { photoProblem } from './upload';

jest.mock('@/features/settings/actions/refresh-public-site', () => ({
  refreshPublicSite: jest.fn(),
}));

const item = (id: string, change: Partial<GalleryItem> = {}): GalleryItem => ({
  id,
  type: 'IMAGE',
  url: `/assets/${id}.webp`,
  width: 1200,
  height: 800,
  caption: null,
  altText: null,
  ...change,
});
const ITEMS = [
  item('one', { altText: 'A full room', caption: 'The start' }),
  item('two', { caption: 'Halfway' }),
  item('film', {
    type: 'VIDEO_EMBED',
    url: 'https://www.youtube-nocookie.com/embed/abcDEF12345',
    width: null,
    height: null,
  }),
];
const show = () => render(<AlbumPhotos album="Web Day" items={ITEMS} />);
const viewer = () => screen.getByRole('dialog', { name: 'Web Day' });

describe('the album page', () => {
  it('opens on the chosen photo, moves with the keys, and wraps around', async () => {
    const user = userEvent.setup();
    show();
    await user.click(screen.getByRole('link', { name: 'A full room' }));
    expect(
      within(viewer()).getByRole('img', { name: 'A full room' }),
    ).toBeVisible();
    expect(within(viewer()).getByText('1 of 3')).toBeVisible();
    await user.keyboard('{ArrowRight}');
    expect(
      within(viewer()).getByRole('img', { name: 'Halfway' }),
    ).toBeVisible();
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(within(viewer()).getByText('3 of 3')).toBeVisible();
    await user.keyboard('{Home}');
    expect(within(viewer()).getByText('1 of 3')).toBeVisible();
  });

  it('gives the focus back to the photo looked at last', async () => {
    const user = userEvent.setup();
    show();
    await user.click(screen.getByRole('link', { name: 'A full room' }));
    await user.keyboard('{ArrowRight}{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'Halfway' })).toHaveFocus(),
    );
  });

  it('loads a video only once it is opened', async () => {
    const { container } = show();
    expect(container.querySelector('iframe')).toBeNull();
    await userEvent.click(screen.getByRole('link', { name: /^Play video/ }));
    expect(within(viewer()).getByTitle('Video from Web Day')).toHaveAttribute(
      'src',
      ITEMS[2].url,
    );
  });

  it('leaves a click with Ctrl to the browser', () => {
    show();
    const link = screen.getByRole('link', { name: 'A full room' });
    link.addEventListener('click', (event) => event.preventDefault());
    fireEvent.click(link, { ctrlKey: true });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('gallery rules', () => {
  it('describes a photo with the best text there is', () => {
    expect(itemAlt(ITEMS[0], 'Web Day')).toBe('A full room');
    expect(itemAlt(ITEMS[1], 'Web Day')).toBe('Halfway');
    expect(itemAlt(item('x'), 'Web Day')).toBe('Photo from Web Day');
  });

  it('refuses a file before it is sent', () => {
    expect(photoProblem({ type: 'image/jpeg', size: 1000 })).toBeNull();
    expect(photoProblem({ type: 'image/svg+xml', size: 1000 })).toMatch(/PNG/);
    expect(photoProblem({ type: 'image/png', size: 16 * 1024 * 1024 })).toBe(
      'Larger than 15 MB.',
    );
  });

  it('checks years and video addresses', () => {
    const album = { title: 'Web Day', description: '' };
    expect(albumSchema.safeParse({ ...album, year: '2026' }).success).toBe(
      true,
    );
    expect(albumSchema.safeParse({ ...album, year: '1200' }).success).toBe(
      false,
    );
    const video = (url: string) =>
      videoSchema.safeParse({ url, caption: '' }).success;
    expect(video('https://youtu.be/abcDEF12345')).toBe(true);
    expect(video('https://youtube.com.evil.example/x')).toBe(false);
  });
});
