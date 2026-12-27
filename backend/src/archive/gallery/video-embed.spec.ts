import { expect, it } from '@jest/globals';
import { videoEmbedUrl } from './video-embed.js';

const YOUTUBE = 'https://www.youtube-nocookie.com/embed/abcDEF12345';

it.each([
  ['https://www.youtube.com/watch?v=abcDEF12345&t=10s', YOUTUBE],
  ['https://youtu.be/abcDEF12345?si=x', YOUTUBE],
  ['https://m.youtube.com/shorts/abcDEF12345', YOUTUBE],
  [YOUTUBE, YOUTUBE],
  ['https://vimeo.com/123456789', 'https://player.vimeo.com/video/123456789'],
  [
    'https://player.vimeo.com/video/123456789',
    'https://player.vimeo.com/video/123456789',
  ],
  ['https://youtube.com.evil.example/watch?v=abcDEF12345', null],
  ['https://evil.example/?u=youtube.com/watch?v=abcDEF12345', null],
  ['https://www.youtube.com/watch?v="><script>', null],
  ['https://www.youtube.com/@channel', null],
  ['javascript:alert(1)', null],
  ['not an address', null],
])('%s', (input, expected) => {
  expect(videoEmbedUrl(input)).toBe(expected);
});
