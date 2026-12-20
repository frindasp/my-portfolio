import { cn } from "@/lib/utils";

const palettes = [
  { wall: "#d9cfc4", side: "#b9aa9b", floor: "#8a6a50", sky: "#f7d9b5", main: "#5f6b5a", accent: "#c9793f", dark: "#2e2723" },
  { wall: "#3b3d52", side: "#292a3c", floor: "#4b3a3a", sky: "#8e8bd8", main: "#b9b2cf", accent: "#f0b878", dark: "#15151f" },
  { wall: "#c8b39d", side: "#a78d75", floor: "#6b4a35", sky: "#fbe9cf", main: "#7c3f2c", accent: "#e2b15b", dark: "#2b1d16" },
  { wall: "#e6e7e6", side: "#cacdce", floor: "#b7a58f", sky: "#c4dcea", main: "#8f989c", accent: "#4d6a72", dark: "#33383b" },
];

/** Illustrated interior, shown until a project has a real cover image. */
export function RoomScene({ variant = 0, className }: { variant?: number; className?: string }) {
  const v = variant % palettes.length;
  const c = palettes[v];

  return (
    <svg
      viewBox="0 0 800 450"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={cn("h-full w-full", className)}>
      {/* Shell */}
      <rect width="800" height="450" fill={c.wall} />
      <path d="M0 0L150 50V320L0 420Z" fill={c.side} />
      <path d="M800 0L650 50V320L800 420Z" fill={c.side} />
      <path d="M0 0H800L650 50H150Z" fill="#fff" opacity=".45" />
      <path d="M150 320H650L800 420V450H0V420Z" fill={c.floor} />
      <path d="M250 320L130 450M350 320L310 450M450 320L490 450M550 320L670 450" stroke={c.dark} opacity=".18" />
      {/* Window and the light it throws */}
      <rect x="400" y="85" width="200" height="165" fill={c.sky} />
      <path d="M400 215Q450 175 500 208T600 190V250H400Z" fill={c.main} opacity=".45" />
      <path d="M467 85V250M533 85V250M400 85H600V250H400Z" fill="none" stroke={c.dark} strokeWidth="4" />
      <path d="M380 70H412V285H376ZM588 70H620L624 285H588Z" fill="#fff" opacity=".55" />
      <path d="M400 335H585L500 440H240Z" fill={c.sky} opacity=".28" />

      {v === 0 && (
        <>
          <ellipse cx="350" cy="385" rx="230" ry="38" fill={c.wall} opacity=".7" />
          <rect x="205" y="110" width="110" height="80" fill="#f4efe8" stroke={c.dark} strokeWidth="3" />
          <path d="M220 175Q250 120 270 155T305 135V180H220Z" fill={c.accent} />
          <rect x="185" y="245" width="290" height="75" rx="16" fill={c.main} />
          <rect x="168" y="280" width="324" height="70" rx="14" fill={c.main} />
          <path d="M330 255V318M190 318H470" stroke={c.dark} opacity=".35" strokeWidth="2" />
          <rect x="212" y="262" width="52" height="48" rx="8" fill={c.accent} transform="rotate(-8 238 286)" />
          <ellipse cx="350" cy="380" rx="85" ry="16" fill={c.dark} />
          <path d="M295 385V415M405 385V415" stroke={c.dark} strokeWidth="5" />
          <path d="M570 355V190" stroke={c.dark} strokeWidth="4" />
          <path d="M540 195L555 150H588L603 195Z" fill="#fff3d6" />
        </>
      )}
      {v === 1 && (
        <>
          <rect x="165" y="165" width="215" height="130" rx="8" fill={c.side} />
          <path d="M210 165V295M255 165V295M300 165V295M345 165V295" stroke={c.dark} opacity=".5" />
          <path d="M175 290H385L440 375H130Z" fill="#e9e5f2" />
          <path d="M155 330H410L440 375V400H130V375Z" fill={c.main} />
          <rect x="195" y="262" width="75" height="36" rx="11" fill="#fff" />
          <rect x="288" y="262" width="75" height="36" rx="11" fill="#fff" />
          <path d="M400 50V175" stroke={c.dark} strokeWidth="3" />
          <circle cx="400" cy="190" r="19" fill={c.accent} />
          <circle cx="400" cy="190" r="62" fill={c.accent} opacity=".18" />
          <rect x="500" y="285" width="130" height="9" fill={c.accent} />
          <path d="M512 294V350M618 294V350" stroke={c.dark} strokeWidth="5" />
          <rect x="532" y="300" width="58" height="58" rx="10" fill={c.main} />
        </>
      )}
      {v === 2 && (
        <>
          {[250, 350, 450].map((x) => (
            <g key={x}>
              <path d={`M${x} 48V140`} stroke={c.dark} strokeWidth="3" />
              <path d={`M${x - 30} 168Q${x} 115 ${x + 30} 168Z`} fill={c.accent} />
              <path d={`M${x - 30} 168H${x + 30}L${x + 70} 300H${x - 70}Z`} fill="#ffe9b8" opacity=".13" />
            </g>
          ))}
          {[205, 305, 405, 505].map((x) => (
            <path key={x} d={`M${x - 24} 305V250Q${x} 232 ${x + 24} 250V305Z`} fill={c.main} />
          ))}
          <path d="M165 300H545L580 330H130Z" fill="#a9744b" />
          <path d="M130 330H580V342H130Z" fill={c.dark} />
          <path d="M175 342V415M535 342V415" stroke={c.dark} strokeWidth="10" />
          <path d="M335 305Q330 275 345 270H365Q380 275 375 305Z" fill="#f4e8d6" />
          <path d="M355 270Q335 230 322 225M355 270Q360 225 372 215M355 270Q385 240 396 240" stroke={c.main} strokeWidth="5" fill="none" />
        </>
      )}
      {v === 3 && (
        <>
          <rect x="165" y="265" width="190" height="55" fill="#f7f7f5" />
          <path d="M260 265V320" stroke={c.side} strokeWidth="2" />
          <rect x="175" y="130" width="160" height="7" fill={c.floor} />
          <rect x="205" y="185" width="130" height="7" fill={c.floor} />
          <path d="M190 130V98H202V130M206 130V90H216V130M220 130V104H234V130M290 185Q280 150 305 150T320 185Z" fill={c.accent} />
          <ellipse cx="430" cy="392" rx="180" ry="30" fill="#fff" opacity=".55" />
          <path d="M385 265Q380 240 410 240H480Q505 240 500 265L492 335H395Z" fill={c.main} />
          <path d="M370 315Q372 290 395 296V330H492V296Q515 290 517 315L508 365H380Z" fill={c.accent} />
          <path d="M392 365L382 402M496 365L506 402" stroke={c.dark} strokeWidth="5" />
          <path d="M600 345L592 300H638L630 345Z" fill="#fff" />
          <path d="M615 300Q590 240 565 232M615 300Q612 225 625 195M615 300Q645 245 668 240" stroke="#5f7d62" strokeWidth="11" strokeLinecap="round" fill="none" />
        </>
      )}
    </svg>
  );
}

export function FloorPlan({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 150" aria-hidden="true" className={className} fill="none" stroke="currentColor">
      <path d="M20 20H220V130H150M120 130H20V20M110 20V60M110 85V130M110 75H150M180 75H220" strokeWidth="4" />
      <path d="M120 130A30 30 0 0 1 150 100V130M110 60A25 25 0 0 1 135 85H110M30 30H70V55H30ZM30 92H85V120H30ZM165 30H208V60H165ZM180 95H205V118H180Z" opacity=".6" />
      <path d="M20 8H220M20 4V12M110 4V12M220 4V12M232 20V130M228 20H236M228 130H236" opacity=".45" />
    </svg>
  );
}
