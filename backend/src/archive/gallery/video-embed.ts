const YOUTUBE_ID = /^[\w-]{11}$/;
const VIMEO_ID = /^\d{6,12}$/;

/**
 * The player address for a video somebody pasted, or null. Only YouTube and Vimeo, and only an
 * address built here from the video's id ever reaches a page: never the pasted text (GAL-02).
 */
export function videoEmbedUrl(input: string): string | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  const host = url.hostname.replace(/^(www|m)\./, '');
  const [first, second] = url.pathname.split('/').filter(Boolean);

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = first === 'video' ? second : first;
    return VIMEO_ID.test(id ?? '')
      ? `https://player.vimeo.com/video/${id}`
      : null;
  }
  let id: string | null | undefined;
  if (host === 'youtu.be') id = first;
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    id = ['embed', 'shorts', 'live'].includes(first)
      ? second
      : url.searchParams.get('v');
  }
  // Without cookies until somebody presses play.
  return id && YOUTUBE_ID.test(id)
    ? `https://www.youtube-nocookie.com/embed/${id}`
    : null;
}
