// app/leap/og/[token]/route.tsx
//
// Renders the 1200×630 card WhatsApp and LinkedIn show when the link is pasted.
// This is the highest-leverage surface in the whole flow: it is what the prospect
// sees before deciding whether to tap.
//
// Reference it from the page's <head>:
//   <meta property="og:image" content="https://www.tagsolutionsltd.com/leap/og/{token}" />
//
// Runs on the Node.js runtime, not edge — `googleapis` (used by lib/db.ts)
// needs Node APIs that the edge runtime doesn't provide. `next/og`'s
// ImageResponse works fine under either.
//
// English only, no approval gate — matches the real data pipeline (see
// lib/db.ts / CLAUDE.md): any row with a token is live the moment it exists.

import { ImageResponse } from 'next/og';
import { getOgData } from '@/lib/db';

const ORANGE = '#E46625';
const CHARCOAL = '#4F4A45';
const PAPER = '#F5F3F1';

async function loadFont(url: string) {
  const res = await fetch(url);
  return res.arrayBuffer();
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  const data = await getOgData(token);
  const name = data?.name ?? '';

  const latin = await loadFont('https://www.tagsolutionsltd.com/fonts/Manrope-SemiBold.ttf');

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: PAPER,
          padding: '72px 80px',
          fontFamily: 'Latin',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: ORANGE }} />
          <div style={{ fontSize: 28, color: CHARCOAL }}>TAG Solutions</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontSize: 26, color: '#7A736D' }}>Your notes from LEAP</div>
          {/* Long names must not overflow — cap the size and let it wrap once. */}
          <div style={{ fontSize: name.length > 22 ? 62 : 80, color: CHARCOAL, lineHeight: 1.1 }}>
            {name || 'Meeting notes'}
          </div>
          <div style={{ display: 'flex', width: 120, height: 8, background: ORANGE, marginTop: 10 }} />
        </div>

        <div style={{ fontSize: 24, color: '#7A736D' }}>Riyadh · 31 Aug – 3 Sep</div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [{ name: 'Latin', data: latin, style: 'normal', weight: 600 }],
      headers: {
        // Cache hard — WhatsApp scrapes this once and keeps it.
        'Cache-Control': 'public, max-age=86400, immutable',
      },
    }
  );
}
