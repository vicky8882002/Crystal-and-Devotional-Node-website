import type {ActiveFestivalTheme} from '../lib/storeTypes.ts';

interface FestivalBackdropProps {
  theme: ActiveFestivalTheme;
}

const PARTICLE_SEEDS = [
  {left: '4%', delay: '0s', dur: '11s', size: 15},
  {left: '9%', delay: '2.4s', dur: '14s', size: 11},
  {left: '15%', delay: '4.1s', dur: '10.5s', size: 16},
  {left: '21%', delay: '1.2s', dur: '13s', size: 12},
  {left: '28%', delay: '5.5s', dur: '12s', size: 14},
  {left: '34%', delay: '0.8s', dur: '15s', size: 10},
  {left: '41%', delay: '3.3s', dur: '11.5s', size: 15},
  {left: '48%', delay: '6.2s', dur: '13.5s', size: 12},
  {left: '55%', delay: '1.9s', dur: '10s', size: 16},
  {left: '62%', delay: '4.8s', dur: '14.5s', size: 11},
  {left: '69%', delay: '0.4s', dur: '12.5s', size: 15},
  {left: '76%', delay: '3.6s', dur: '11s', size: 13},
  {left: '83%', delay: '5.1s', dur: '13.8s', size: 14},
  {left: '89%', delay: '2.1s', dur: '10.8s', size: 12},
  {left: '95%', delay: '4.4s', dur: '12.2s', size: 15},
];

function ClayDiyaSvg({mirrored = false}: {mirrored?: boolean}) {
  return (
    <svg
      viewBox="0 0 110 72"
      className={`w-20 sm:w-24 h-14 sm:h-16 drop-shadow-[0_6px_14px_rgba(245,158,11,0.38)] ${
        mirrored ? '-scale-x-100' : ''
      }`}
      fill="none"
      aria-hidden="true"
    >
      {/* Warm Radial Aura */}
      <ellipse cx="32" cy="24" rx="22" ry="18" fill="#FDE68A" fillOpacity="0.28" />
      {/* Flickering Sacred Flame */}
      <g className="animate-diya-flame">
        <path
          d="M32 6C26 16 25 23 32 28C39 23 38 16 32 6Z"
          fill="#F59E0B"
        />
        <path
          d="M32 12C29 18 29 22 32 25.5C35 22 35 18 32 12Z"
          fill="#FEF3C7"
        />
      </g>
      {/* Earthen Terracotta Clay Bowl (Mitti ka Diya) */}
      <path
        d="M14 34C22 34 26 28 32 28C45 30 78 30 92 34C87 52 72 60 52 60C32 60 18 49 14 34Z"
        fill="#9A3412"
        stroke="#7C2D12"
        strokeWidth="1.5"
      />
      <path
        d="M24 38C36 42 66 42 84 37"
        stroke="#FDBA74"
        strokeWidth="1.3"
        strokeOpacity="0.65"
        strokeLinecap="round"
      />
      <ellipse cx="53" cy="61" rx="20" ry="3.5" fill="#451A03" fillOpacity="0.25" />
    </svg>
  );
}

export function FestivalBackdrop({theme}: FestivalBackdropProps) {
  if (theme === 'off') return null;

  if (theme === 'christmas') {
    return (
      <div
        className="fixed inset-0 pointer-events-none z-10 overflow-hidden select-none"
        aria-hidden="true"
      >
        {/* Subtle winter frost vignette */}
        <div
          className="absolute inset-x-0 top-0 h-28"
          style={{
            background:
              'linear-gradient(to bottom, rgba(219, 234, 254, 0.28), rgba(250, 247, 242, 0))',
          }}
        />
        {/* Falling crystalline snowflakes & ice particles */}
        {PARTICLE_SEEDS.map((p, idx) => (
          <div
            key={`snow-${idx}`}
            className="animate-snow-fall absolute -top-8"
            style={
              {
                left: p.left,
                animationDelay: p.delay,
                '--fall-dur': p.dur,
              } as Record<string, string>
            }
          >
            <svg
              width={p.size}
              height={p.size}
              viewBox="0 0 24 24"
              fill="none"
              className="text-sky-700/35 drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]"
            >
              <path
                d="M12 2V22M2 12H22M4.9 4.9L19.1 19.1M19.1 4.9L4.9 19.1"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <circle cx="12" cy="12" r="2.2" fill="#E0F2FE" />
            </svg>
          </div>
        ))}
      </div>
    );
  }

  if (theme === 'diwali') {
    const lanternPositions = [6, 16, 26, 36, 46, 56, 66, 76, 86, 95];
    return (
      <div
        className="fixed inset-0 pointer-events-none z-10 overflow-hidden select-none"
        aria-hidden="true"
      >
        {/* Warm Festive Golden Canopy Glow */}
        <div
          className="absolute inset-x-0 top-0 h-24"
          style={{
            background:
              'linear-gradient(to bottom, rgba(245, 158, 11, 0.16), rgba(250, 247, 242, 0))',
          }}
        />
        {/* Hanging Temple Toran / String Lights */}
        <div className="absolute inset-x-0 top-0 flex justify-between px-4">
          {lanternPositions.map((pos, idx) => (
            <div
              key={`diwali-light-${pos}`}
              className="flex flex-col items-center"
              style={{marginTop: idx % 2 === 0 ? '0px' : '6px'}}
            >
              <span className="w-px h-4 sm:h-6 bg-amber-700/40 block" />
              <span
                className="w-2.5 h-2.5 rounded-full bg-amber-400 border border-amber-200 shadow-[0_0_14px_rgba(245,158,11,0.85)]"
              />
            </div>
          ))}
        </div>

        {/* Gentle rising golden embers */}
        {[12, 24, 52, 78, 88].map((leftPct, i) => (
          <span
            key={`ember-${leftPct}`}
            className="animate-ember-rise absolute bottom-10 w-1.5 h-1.5 rounded-full bg-amber-400/70"
            style={{
              left: `${leftPct}%`,
              animationDelay: `${i * 0.7}s`,
            }}
          />
        ))}

        {/* Bottom Left & Right Glowing Earthen Clay Diyas */}
        <div className="fixed bottom-3 left-3 sm:left-6 opacity-90">
          <ClayDiyaSvg />
        </div>
        <div className="fixed bottom-3 right-3 sm:right-6 opacity-90">
          <ClayDiyaSvg mirrored />
        </div>
      </div>
    );
  }

  // Holi / Navratri / Shivaratri / Summer — seasonal drifting botanical & petal motifs
  const paletteByTheme: Record<string, string[]> = {
    holi: ['#E11D48', '#F59E0B', '#9333EA', '#0EA5E9', '#EC4899'],
    navratri: ['#D97706', '#DC2626', '#F59E0B', '#B58938'],
    shivaratri: ['#15803D', '#0D9488', '#CBD5E1', '#64748B'],
    summer: ['#B58938', '#E5B869', '#D97706', '#FAF0DC'],
  };
  const colors = paletteByTheme[theme] || paletteByTheme.summer;

  return (
    <div
      className="fixed inset-0 pointer-events-none z-10 overflow-hidden select-none"
      aria-hidden="true"
    >
      {PARTICLE_SEEDS.slice(0, 12).map((p, idx) => {
        const fill = colors[idx % colors.length];
        return (
          <div
            key={`petal-${theme}-${idx}`}
            className="animate-petal-drift absolute -top-8"
            style={
              {
                left: p.left,
                animationDelay: p.delay,
                '--fall-dur': p.dur,
              } as Record<string, string>
            }
          >
            {theme === 'holi' ? (
              <span
                className="block rounded-full opacity-45"
                style={{width: p.size - 2, height: p.size - 2, backgroundColor: fill}}
              />
            ) : (
              <svg width={p.size} height={p.size} viewBox="0 0 20 20" fill="none">
                <path
                  d="M10 2C14 5.5 15 11.5 10 18C5 11.5 6 5.5 10 2Z"
                  fill={fill}
                  fillOpacity="0.38"
                />
              </svg>
            )}
          </div>
        );
      })}
    </div>
  );
}
