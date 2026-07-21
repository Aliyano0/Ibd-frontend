import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Iqbal Book Depot - Premium Stationery & Office Supplies in Pakistan';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          background: 'linear-gradient(135deg, #2d3473 0%, #1a1f4d 100%)',
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '80px',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Main Content */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          {/* Logo/Brand Name */}
          <div
            style={{
              fontSize: 72,
              fontWeight: 700,
              color: '#ffffff',
              letterSpacing: '0.05em',
              marginBottom: 20,
              textTransform: 'uppercase',
            }}
          >
            Iqbal Book Depot
          </div>

          {/* Tagline */}
          <div
            style={{
              fontSize: 32,
              color: '#f8f6f3',
              marginBottom: 40,
              fontWeight: 400,
              opacity: 0.9,
            }}
          >
            Premium Stationery & Office Supplies
          </div>

          {/* Decorative Line */}
          <div
            style={{
              width: 120,
              height: 4,
              background: '#f8f6f3',
              borderRadius: 2,
              marginBottom: 40,
            }}
          />

          {/* Features */}
          <div
            style={{
              display: 'flex',
              gap: 40,
              fontSize: 20,
              color: '#f8f6f3',
              opacity: 0.8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>✓</span>
              <span>Handmade Notebooks</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>✓</span>
              <span>Quality Products</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>✓</span>
              <span>Fast Delivery</span>
            </div>
          </div>
        </div>

        {/* Bottom Badge */}
        <div
          style={{
            position: 'absolute',
            bottom: 40,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            fontSize: 18,
            color: '#f8f6f3',
            opacity: 0.7,
          }}
        >
          <span>🇵🇰</span>
          <span>Trusted Since 1975 • 51 Years of Quality</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
