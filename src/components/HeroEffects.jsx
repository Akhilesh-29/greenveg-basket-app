const FIREWORK_SPOTS = [
  { left: '16%', top: '20%', delay: '0s', color: '#FDE047' },
  { left: '78%', top: '18%', delay: '0.55s', color: '#FB923C' },
  { left: '48%', top: '34%', delay: '1.1s', color: '#F472B6' },
  { left: '25%', top: '62%', delay: '1.5s', color: '#67E8F9' },
  { left: '84%', top: '58%', delay: '0.85s', color: '#4ADE80' },
];

/**
 * Renders the theme's ambient background animation (particles, fireworks, stars, bokeh, aurora, etc.).
 */
export default function HeroEffects({ mode = 'auto', particles = [] }) {
  if (mode === 'none') return null;

  if (mode === 'aurora') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -inset-[40%] blur-[26px]"
          style={{
            background:
              'conic-gradient(from 120deg at 50% 50%, rgba(255,255,255,0) 0deg, rgba(253, 230, 138, 0.18) 65deg, rgba(255,255,255,0.12) 130deg, rgba(255,255,255,0) 210deg)',
            animation: 'gvb-aurora 12s linear infinite',
          }}
        />
      </div>
    );
  }

  if (mode === 'stars') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {Array.from({ length: 16 }).map((_, i) => (
          <span
            key={i}
            className="absolute h-1.5 w-1.5 rounded-full bg-[#FDE68A]"
            style={{
              left: `${(i * 11 + 5) % 94}%`,
              top: `${(i * 17 + 8) % 88}%`,
              boxShadow: '0 0 10px 2px rgba(253, 230, 138, 0.75)',
              animation: `gvb-twinkle 2.4s ease-in-out ${(i * 0.25) % 2.4}s infinite`,
            }}
          />
        ))}
      </div>
    );
  }

  if (mode === 'bokeh') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {Array.from({ length: 7 }).map((_, i) => {
          const size = 44 + (i % 4) * 24;
          return (
            <span
              key={i}
              className="absolute rounded-full"
              style={{
                width: `${size}px`,
                height: `${size}px`,
                left: `${(i * 13 + 2) % 85}%`,
                top: `${(i * 19 + 5) % 75}%`,
                background:
                  'radial-gradient(circle, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 70%)',
                animation: `gvb-bokeh 7s ease-in-out ${-(i * 0.9)}s infinite alternate`,
              }}
            />
          );
        })}
      </div>
    );
  }

  if (mode === 'goldrain') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {Array.from({ length: 14 }).map((_, i) => (
          <span
            key={i}
            className="absolute w-[1.5px] h-8"
            style={{
              left: `${(i * 7 + 4) % 98}%`,
              background:
                'linear-gradient(180deg, transparent, rgba(253, 230, 138, 0.75), transparent)',
              animation: `gvb-streak ${2.0 + (i % 4) * 0.4}s linear ${-(i * 0.35)}s infinite`,
            }}
          />
        ))}
      </div>
    );
  }

  if (mode === 'fireworks') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {FIREWORK_SPOTS.map((sp, idx) => (
          <div key={idx} className="absolute h-1.5 w-1.5" style={{ left: sp.left, top: sp.top }}>
            {Array.from({ length: 12 }).map((_, k) => (
              <span
                key={k}
                className="absolute top-0 left-0 h-3.5 w-1 origin-[50%_0%] rounded-full"
                style={{
                  '--ang': `${k * 30}deg`,
                  background: `linear-gradient(180deg, #fff 0%, ${sp.color} 100%)`,
                  boxShadow: `0 0 8px ${sp.color}`,
                  animation: `gvb-spark 2.2s ease-out ${sp.delay} infinite`,
                }}
              />
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (mode === 'spotlight') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-[30%] h-[170%] w-40 rotate-[22deg]"
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.14), transparent)',
            animation: 'gvb-beam 6s ease-in-out infinite alternate',
          }}
        />
      </div>
    );
  }

  if (mode === 'ripples') {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {[0, 1.2, 2.4].map((delay, i) => (
          <span
            key={i}
            className="absolute right-6 bottom-8 h-20 w-20 rounded-full border border-[#FDE68A]/45"
            style={{ animation: `gvb-halo 3.6s ease-out ${delay}s infinite` }}
          />
        ))}
      </div>
    );
  }

  const list =
    particles && particles.length > 0 ? particles : mode === 'auto' ? [] : ['✨', '🌿', '✨'];
  if (list.length === 0) return null;

  const animName = mode === 'up' ? 'gvb-rise' : 'gvb-float';
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {Array.from({ length: 12 }).map((_, i) => (
        <span
          key={i}
          className="absolute opacity-70"
          style={{
            left: `${(i * 8.5 + 3) % 95}%`,
            fontSize: `${10 + (i % 3) * 4}px`,
            animation: `${animName} ${4.5 + (i % 4) * 1.3}s linear ${-(i * 0.7)}s infinite`,
          }}
        >
          {list[i % list.length]}
        </span>
      ))}
    </div>
  );
}
