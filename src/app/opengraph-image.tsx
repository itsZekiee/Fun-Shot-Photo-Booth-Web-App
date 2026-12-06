import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Fun Shot — Free & Open-Source Dual-Column Photobooth';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#FAF8F5',
          padding: '64px 76px',
          color: '#1A1A1A',
          fontFamily: 'Georgia, serif',
        }}
      >
        {/* Left editorial column */}
        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 680 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              fontSize: 16,
              letterSpacing: '0.32em',
              textTransform: 'uppercase',
              fontFamily: 'sans-serif',
              color: '#6E6860',
            }}
          >
            <span>FUN SHOT</span>
            <span style={{ color: '#FF3B6B' }}>•</span>
            <span>FREE &amp; OPEN SOURCE</span>
          </div>
          <div
            style={{
              marginTop: 26,
              fontSize: 72,
              lineHeight: 1.05,
              fontWeight: 700,
              color: '#1A1A1A',
            }}
          >
            Capture Your Story, Frame by Frame
          </div>
          <div
            style={{
              marginTop: 24,
              fontSize: 24,
              lineHeight: 1.45,
              fontFamily: 'sans-serif',
              color: '#4A453F',
            }}
          >
            Dual-column 4-frame social photobooth for friends &amp; long-distance duos.
          </div>
          <div
            style={{
              marginTop: 38,
              display: 'flex',
              alignItems: 'center',
              gap: 20,
              fontFamily: 'sans-serif',
            }}
          >
            <div
              style={{
                background: '#1A1A1A',
                color: '#FFFFFF',
                padding: '14px 30px',
                borderRadius: 999,
                fontSize: 16,
                fontWeight: 600,
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
              }}
            >
              START BOOTH →
            </div>
            <div style={{ fontSize: 15, color: '#7A746C', letterSpacing: '0.08em' }}>
              created by codewithzeke
            </div>
          </div>
        </div>

        {/* Right miniature 2x4 dual-column strip graphic */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            width: 240,
            height: 510,
            background: '#FFFFFF',
            border: '2px solid #E5E0D8',
            borderRadius: 16,
            padding: 18,
            boxShadow: '0 24px 50px rgba(26,26,26,0.16)',
            transform: 'rotate(3deg)',
          }}
        >
          <div
            style={{
              textAlign: 'center',
              fontSize: 14,
              fontWeight: 700,
              letterSpacing: '0.28em',
              fontFamily: 'sans-serif',
              marginBottom: 14,
            }}
          >
            FUN SHOT
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
            {[0, 1, 2, 3].map((row) => (
              <div key={row} style={{ display: 'flex', gap: 8, flex: 1 }}>
                <div
                  style={{
                    flex: 1,
                    background: row % 2 === 0 ? '#E8DFD8' : '#D9CFC4',
                    borderRadius: 4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 11,
                    fontFamily: 'sans-serif',
                    color: '#5C564E',
                  }}
                >
                  L{row + 1}
                </div>
                <div
                  style={{
                    flex: 1,
                    background: row % 2 === 0 ? '#F7D9DC' : '#EFEAE3',
                    borderRadius: 4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 11,
                    fontFamily: 'sans-serif',
                    color: '#5C564E',
                  }}
                >
                  R{row + 1}
                </div>
              </div>
            ))}
          </div>
          <div
            style={{
              marginTop: 12,
              textAlign: 'center',
              fontSize: 10,
              letterSpacing: '0.2em',
              fontFamily: 'sans-serif',
              color: '#7A746C',
            }}
          >
            2×4 DUAL STRIP
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
