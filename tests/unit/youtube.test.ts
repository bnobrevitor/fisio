import { describe, expect, it } from 'vitest';

import { youtubeId } from '@/lib/clinical/exercises';

describe('youtubeId', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ?si=abc', 'dQw4w9WgXcQ'],
    ['https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=10', 'dQw4w9WgXcQ'],
    ['https://youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
  ])('%s', (url, id) => expect(youtubeId(url)).toBe(id));

  it.each(['https://vimeo.com/123', 'https://drive.google.com/file/d/x/view', 'nao é link', 'https://evil.com/watch?v=dQw4w9WgXcQ'])(
    'não é YouTube: %s',
    (url) => expect(youtubeId(url)).toBeNull(),
  );
});
