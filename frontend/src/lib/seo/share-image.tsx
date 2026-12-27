import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { SHARE_COLORS } from './share-colors';

const SIZE = { width: 1200, height: 630 };
/** Three lines at this size; a longer title is cut. */
const MAX_TITLE = 90;

/** Dots and lines of our own network drawing, kept to the right, away from the words. */
const DOTS = [
  [905, 120, 9],
  [1040, 70, 6],
  [1115, 190, 12],
  [980, 250, 7],
  [1080, 340, 9],
  [930, 400, 6],
  [1140, 470, 7],
  [1010, 520, 11],
] as const;
const LINES = [
  [0, 1],
  [0, 3],
  [1, 2],
  [2, 3],
  [2, 4],
  [3, 5],
  [4, 5],
  [4, 6],
  [5, 7],
  [6, 7],
] as const;

export interface ShareText {
  /** What it is: "Workshop", "Member". */
  kicker: string;
  title: string;
  detail?: string | null;
}

/** 1200 × 630, the size every chat app and social network expects (ADR 0039). */
export async function shareImage({ kicker, title, detail }: ShareText) {
  const logo = await readFile(
    join(process.cwd(), 'public/assets/brand/ieeelogo.png'),
  );
  const text =
    title.length > MAX_TITLE ? `${title.slice(0, MAX_TITLE - 1)}…` : title;
  return new ImageResponse(
    <div
      style={{
        ...SIZE,
        display: 'flex',
        position: 'relative',
        backgroundColor: SHARE_COLORS['surface-inverse'],
        color: SHARE_COLORS['text-inverse'],
      }}
    >
      <svg {...SIZE} style={{ position: 'absolute', top: 0, left: 0 }}>
        {LINES.map(([from, to]) => (
          <line
            key={`${from}-${to}`}
            x1={DOTS[from][0]}
            y1={DOTS[from][1]}
            x2={DOTS[to][0]}
            y2={DOTS[to][1]}
            stroke={SHARE_COLORS['border-strong']}
            strokeWidth={2}
          />
        ))}
        {DOTS.map(([x, y, r]) => (
          <circle
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            r={r}
            fill={SHARE_COLORS['primary-500']}
          />
        ))}
      </svg>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: 860,
          padding: 64,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- drawn into a picture, not a page */}
        <img
          src={`data:image/png;base64,${logo.toString('base64')}`}
          width={286}
          height={100}
        />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 30, color: SHARE_COLORS['primary-500'] }}>
            {kicker}
          </div>
          <div
            style={{
              fontSize: text.length > 45 ? 54 : 68,
              lineHeight: 1.15,
              marginTop: 16,
            }}
          >
            {text}
          </div>
          {detail && (
            <div style={{ fontSize: 30, marginTop: 24 }}>{detail}</div>
          )}
        </div>
      </div>
    </div>,
    {
      ...SIZE,
      headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=3600' },
    },
  );
}
