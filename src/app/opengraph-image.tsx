import { ImageResponse } from 'next/og';

export const alt = 'সুতোতলা — বুটেক্স ক্যাম্পাসের বেনামী আড্ডা';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px 68px',
          background: 'linear-gradient(180deg, #0d1527 0%, #172440 58%, #223557 100%)',
          color: '#f4f7f6',
          position: 'relative',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top Row: Logo + Brand + Creator */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
            {/* Yarn-Spool Chat Bubble Mark */}
            <div
              style={{
                width: '68px',
                height: '68px',
                borderRadius: '18px',
                background: '#C6432B',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                boxShadow: '0 12px 32px rgba(0,0,0,0.35)',
              }}
            >
              <div style={{ width: '36px', height: '7px', borderRadius: '4px', background: '#FFF4DC' }} />
              <div style={{ width: '24px', height: '16px', borderRadius: '3px', background: '#FFD25E' }} />
              <div style={{ width: '36px', height: '7px', borderRadius: '4px', background: '#FFF4DC' }} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '40px', fontWeight: 800, letterSpacing: '-0.02em', color: '#ffffff' }}>
                SUTOTOLA
              </span>
              <span style={{ fontSize: '18px', color: '#94a3b8', marginTop: '2px' }}>
                crafted by Tanvir
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              background: 'rgba(34, 121, 90, 0.22)',
              border: '1px solid rgba(52, 211, 153, 0.35)',
              padding: '10px 22px',
              borderRadius: '999px',
              fontSize: '20px',
              fontWeight: 600,
              color: '#a7f3d0',
            }}
          >
            <div
              style={{
                width: '11px',
                height: '11px',
                borderRadius: '999px',
                background: '#10b981',
              }}
            />
            <span>BUTEX Campus Chat</span>
          </div>
        </div>

        {/* Center Hero Headline & Stylized BUTEX Silhouette */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '40px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', maxWidth: '640px' }}>
            <div
              style={{
                fontSize: '54px',
                fontWeight: 800,
                lineHeight: 1.15,
                color: '#ffffff',
              }}
            >
              Anonymous Campus Hangout for BUTEX
            </div>
            <div
              style={{
                fontSize: '24px',
                color: '#cbd5e1',
                marginTop: '18px',
                lineHeight: 1.45,
              }}
            >
              Real-time ephemeral chat, mood matching, mini-games & zero message storage.
            </div>
          </div>

          {/* Stylized Iconic BUTEX Tower Block */}
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              gap: '10px',
              padding: '22px 26px 0 26px',
              borderRadius: '24px',
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(148, 179, 214, 0.2)',
              height: '290px',
            }}
          >
            {/* Left Wing */}
            <div
              style={{
                width: '110px',
                height: '180px',
                background: '#cbd5e1',
                borderRadius: '6px 6px 0 0',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                padding: '12px 10px',
              }}
            >
              <div style={{ height: '14px', background: '#1e293b', borderRadius: '2px' }} />
              <div style={{ height: '14px', background: '#ffd875', borderRadius: '2px' }} />
              <div style={{ height: '14px', background: '#1e293b', borderRadius: '2px' }} />
              <div style={{ height: '14px', background: '#1e293b', borderRadius: '2px' }} />
              <div style={{ height: '14px', background: '#ffd875', borderRadius: '2px' }} />
            </div>

            {/* Blue Glass Curtain Wall */}
            <div
              style={{
                width: '54px',
                height: '246px',
                background: 'linear-gradient(180deg, #38bdf8 0%, #0369a1 100%)',
                borderRadius: '6px 6px 0 0',
                border: '3px solid #f1f5f9',
                borderBottom: 'none',
              }}
            />

            {/* Right Tower with BUTEX Sign */}
            <div
              style={{
                width: '106px',
                height: '240px',
                background: '#e2e8f0',
                borderRadius: '6px 6px 0 0',
                display: 'flex',
                flexDirection: 'column',
                padding: '10px',
                gap: '10px',
              }}
            >
              <div
                style={{
                  background: '#ffffff',
                  color: '#154b9e',
                  fontWeight: 900,
                  fontSize: '21px',
                  textAlign: 'center',
                  padding: '8px 4px',
                  borderRadius: '4px',
                  display: 'flex',
                  justifyContent: 'center',
                }}
              >
                BUTEX
              </div>
              <div style={{ height: '16px', background: '#1e293b', borderRadius: '2px' }} />
              <div style={{ height: '16px', background: '#ffd875', borderRadius: '2px' }} />
              <div style={{ height: '16px', background: '#1e293b', borderRadius: '2px' }} />
              <div style={{ height: '16px', background: '#1e293b', borderRadius: '2px' }} />
            </div>
          </div>
        </div>

        {/* Bottom Strip */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(148, 179, 214, 0.22)',
            paddingTop: '20px',
            fontSize: '19px',
            color: '#94a3b8',
          }}
        >
          <span>100% Ephemeral • Verified BUTEX & Guest Rooms • Live Mini-Games</span>
          <span style={{ color: '#e2e8f0', fontWeight: 600 }}>Tejgaon, Dhaka</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
