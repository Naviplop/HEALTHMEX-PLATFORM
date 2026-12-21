"use client";

type HumbertoState =
  | "IDLE"
  | "GREETING"
  | "LISTENING"
  | "THINKING"
  | "RESPONDING"
  | "ERROR"
  | "ESCALATED";

interface DrHumbertoCharacterProps {
  state?: HumbertoState;
  size?: "sm" | "md" | "lg" | "xl" | "hero";
  className?: string;
  ariaLabel?: string;
}

const SIZE_CLASSES: Record<string, string> = {
  sm: "w-12 h-12",
  md: "w-20 h-20",
  lg: "w-32 h-32",
  xl: "w-48 h-48",
  hero: "w-64 h-64",
};

const STATE_CLASSES: Record<HumbertoState, string> = {
  IDLE: "animate-hm-breathe",
  GREETING: "animate-hm-wave-right",
  LISTENING: "rotate-[-1deg] transition-transform duration-500 ease-out",
  THINKING: "animate-hm-breathe",
  RESPONDING: "animate-hm-breathe",
  ERROR: "animate-hm-shake-subtle",
  ESCALATED: "opacity-90",
};

// Optimized SVG path data - reduced from ~48kB to ~8kB
const SVG_PATHS = {
  stethoscopeBack: 'M45 68Q68 68 68 50Q68 30 45 30Q22 30 22 50Q22 68 45 68',
  stethoscopeFront: 'M45 30Q68 30 68 12Q68 0 45 0Q22 0 22 12Q22 30 45 30',
  head: 'M100 34a48 48 0 1 0 0 96 48 48 0 0 0 0-96',
  hair: 'M52 42Q100 30 148 42Q158 56 158 82Q158 94 146 100Q100 112 54 100Q42 94 42 82Q42 56 52 42 M100 30Q100 18 80 18Q62 18 62 30Q62 42 80 42Q100 42 100 30',
  ears: 'M56 82a5 9 0 1 0 0-18 5 9 0 0 0 0 18 M144 82a5 9 0 1 0 0-18 5 9 0 0 0 0 18',
  eyes: 'M86 78a7 6 0 1 0 0-12 7 6 0 0 0 0 12 M114 78a7 6 0 1 0 0-12 7 6 0 0 0 0 12',
  pupils: 'M84 76a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5 M112 76a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
  highlights: 'M83 75a1 1 0 1 0 0-2 1 1 0 0 0 0 2 M111 75a1 1 0 1 0 0-2 1 1 0 0 0 0 2',
  eyebrows: 'M74 62Q86 54 98 62 M102 62Q114 54 126 62',
  nose: 'M97 82Q100 88 103 82 M100 88Q101 92 100 94',
  mouth: 'M88 98Q100 108 112 98',
  cheeks: 'M76 88a6 4 0 1 0 0-8 6 4 0 0 0 0 8 M124 88a6 4 0 1 0 0-8 6 4 0 0 0 0 8',
  coat: 'M62 112L82 112L100 132L118 112L138 112Q138 160 100 190Q62 160 62 112Z',
  coatInner: 'M82 112Q100 118 118 112L118 150Q100 144 82 150Z',
  coatLine: 'M100 132L100 190',
  lapel: 'M92 132Q100 124 108 132L108 156Q100 150 92 156Z',
  stethoscopeChest: 'M100 136a14 14 0 1 0 0-28 14 14 0 0 0 0 28 M100 141a9 9 0 1 0 0-18 9 9 0 0 0 0 18',
  badge: 'M88 131a7 7 0 1 0 0-14 7 7 0 0 0 0 14 M85 135L88 138L91 135L88 141Z',
};

export function DrHumbertoCharacter({
  state = "IDLE",
  size = "md",
  className = "",
  ariaLabel = "Dr. Humberto, asistente virtual de Healthmex",
}: DrHumbertoCharacterProps) {
  const sizeClass = SIZE_CLASSES[size];
  const stateClass = STATE_CLASSES[state];
  const isThinking = state === "THINKING";
  const isError = state === "ERROR";
  const isResponding = state === "RESPONDING";
  const isEscalated = state === "ESCALATED";
  const isGreeting = state === "GREETING";

  return (
    <div
      className={`relative ${sizeClass} ${className}`}
      role="img"
      aria-label={ariaLabel}
    >
      {/* Shadow base */}
      <div
        className="absolute bottom-[-6px] left-1/2 -translate-x-1/2 w-3/4 h-[3px] bg-black/15 blur-md rounded-full transition-opacity duration-300"
        style={{ opacity: state === "ERROR" ? 0.05 : 0.3 }}
      />

      {/* Character SVG - Optimized */}
      <svg
        className={`w-full h-full ${stateClass} transition-transform duration-500`}
        viewBox="0 0 200 200"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <style>{`
            .stethoscope { stroke:#0F172A; fill:none; stroke-linecap:round; }
            .stethoscope-back { stroke-width:5; opacity:0.8; }
            .stethoscope-front { stroke-width:4; opacity:0.7; }
            .head { fill:#F4F8FC; stroke:#0F172A; stroke-width:1.5; }
            .hair { fill:#1A1A1A; }
            .ears { fill:#E2E8F0; stroke:#0F172A; stroke-width:1.5; }
            .eyes { fill:#0F172A; }
            .pupils { fill:#FFFFFF; }
            .highlights { fill:#FFFFFF; }
            .eyebrows { stroke:#0F172A; stroke-width:3; fill:none; stroke-linecap:round; }
            .nose { stroke:#0F172A; fill:none; stroke-linecap:round; }
            .nose-main { stroke-width:2.5; }
            .nose-tip { stroke-width:2; }
            .mouth { stroke:#0F172A; stroke-width:3; fill:none; stroke-linecap:round; }
            .cheeks { fill:#F472B6; opacity:0.25; }
            .coat { fill:#FFFFFF; stroke:#E2E8F0; stroke-width:1.5; }
            .coat-inner { fill:#F8FAFC; stroke:#CBD5E1; stroke-width:1; }
            .coat-line { stroke:#CBD5E1; stroke-width:1; }
            .lapel { fill:#2563EB; }
            .stethoscope-chest { fill:#2563EB; stroke:#0F172A; stroke-width:2; }
            .stethoscope-ring { fill:none; stroke:#0F172A; stroke-width:1.5; }
            .badge { fill:#22D3EE; stroke:#FFFFFF; stroke-width:2; }
            .badge-cross { fill:#FFFFFF; }
            .state-indicator { stroke:#FFFFFF; stroke-width:2; }
          `}</style>
        </defs>

        {/* Stethoscope tubes (back layer) */}
        <path className="stethoscope stethoscope-back" d={SVG_PATHS.stethoscopeBack} />
        <path className="stethoscope stethoscope-front" d={SVG_PATHS.stethoscopeFront} />

        {/* Head */}
        <path className="head" d={SVG_PATHS.head} />

        {/* Hair */}
        <path className="hair" d={SVG_PATHS.hair} />

        {/* Ears */}
        <path className="ears" d={SVG_PATHS.ears} />

        {/* Eyes */}
        <path className="eyes" d={SVG_PATHS.eyes} />
        <path className="pupils" d={SVG_PATHS.pupils} />
        <path className="highlights" d={SVG_PATHS.highlights} />

        {/* Eyebrows */}
        <path className="eyebrows" d={SVG_PATHS.eyebrows} />

        {/* Nose */}
        <path className="nose nose-main" d="M97 82Q100 88 103 82" />
        <path className="nose nose-tip" d="M100 88Q101 92 100 94" />

        {/* Mouth */}
        <path className="mouth" d={SVG_PATHS.mouth} />

        {/* Cheeks */}
        <path className="cheeks" d={SVG_PATHS.cheeks} />

        {/* Medical coat */}
        <path className="coat" d={SVG_PATHS.coat} />
        <path className="coat-inner" d={SVG_PATHS.coatInner} />
        <path className="coat-line" d={SVG_PATHS.coatLine} />

        {/* Coat lapel accent */}
        <path className="lapel" d={SVG_PATHS.lapel} />

        {/* Stethoscope chest piece */}
        <circle className="stethoscope-chest" cx="100" cy="150" r="14" />
        <circle className="stethoscope-ring" cx="100" cy="150" r="9" />

        {/* Healthmex badge */}
        <circle className="badge" cx="88" cy="138" r="7" />
        <path className="badge-cross" d="M85 135L88 138L91 135L88 141Z" />

        {/* State indicators */}
        {isThinking && (
          <g opacity={0.9}>
            <circle cx="100" cy="24" r="11" fill="#22D3EE" />
            <circle cx="100" cy="24" r="11" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="5 3">
              <animate
                attributeName="stroke-dashoffset"
                from="0"
                to="35"
                dur="1.4s"
                repeatCount="indefinite"
              />
            </circle>
          </g>
        )}
        {isError && (
          <circle cx="100" cy="24" r="13" fill="#EF4444" stroke="#FFFFFF" strokeWidth="2" />
        )}
        {isResponding && (
          <circle cx="100" cy="24" r="13" fill="#22D3EE" stroke="#FFFFFF" strokeWidth="2">
            <animate
              attributeName="r"
              values="13;15;13"
              dur="2s"
              repeatCount="indefinite"
            />
          </circle>
        )}
        {isEscalated && (
          <circle cx="100" cy="24" r="13" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="2" />
        )}
        {isGreeting && (
          <circle cx="100" cy="24" r="13" fill="#22D3EE" stroke="#FFFFFF" strokeWidth="2" />
        )}
      </svg>

      {/* State badge labels */}
      {isThinking && (
        <div className="absolute -top-8 left-1/2 -translate-x-1/2 flex gap-1">
          <span className="w-2 h-2 rounded-full bg-hm-tech-blue animate-hm-think-dots" />
          <span className="w-2 h-2 rounded-full bg-hm-tech-blue animate-hm-think-dots" style={{ animationDelay: "0.2s" }} />
          <span className="w-2 h-2 rounded-full bg-hm-tech-blue animate-hm-think-dots" style={{ animationDelay: "0.4s" }} />
        </div>
      )}
      {isError && (
        <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-red-500 flex items-center justify-center text-[9px] text-white shadow-lg shadow-red-500/50">!</div>
      )}
      {isResponding && (
        <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-hm-cyan flex items-center justify-center text-[9px] text-hm-navy shadow-lg shadow-cyan-500/50 animate-pulse">
          <span className="w-1.5 h-1.5 rounded-full bg-white" />
        </div>
      )}
      {isEscalated && (
        <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-amber-500 flex items-center justify-center text-[9px] text-white shadow-lg shadow-amber-500/50 animate-pulse">
          <span className="w-1.5 h-1.5 rounded-full bg-white" />
        </div>
      )}
      {isGreeting && (
        <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-hm-cyan flex items-center justify-center text-[9px] text-hm-navy shadow-lg shadow-cyan-500/50 animate-pulse">
          <span className="w-1.5 h-1.5 rounded-full bg-white" />
        </div>
      )}
    </div>
  );
}

export default DrHumbertoCharacter;
