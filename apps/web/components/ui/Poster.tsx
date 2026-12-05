/** Poster statique : fond de page avant la scène, et seul décor si WebGL ne démarre pas. */
export function Poster() {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <defs>
          <linearGradient id="poster-wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f3f3f1" />
            <stop offset="0.62" stopColor="#ececea" />
            <stop offset="1" stopColor="#dededb" />
          </linearGradient>
          <linearGradient id="poster-floor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#d8d8d5" />
            <stop offset="0.28" stopColor="#e6e6e3" />
            <stop offset="1" stopColor="#eaeae8" />
          </linearGradient>
          <radialGradient id="poster-niche" cx="0.5" cy="0.22" r="0.9">
            <stop offset="0" stopColor="#efefed" />
            <stop offset="1" stopColor="#d2d2cf" />
          </radialGradient>
          <radialGradient id="poster-shadow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#000000" stopOpacity="0.16" />
            <stop offset="1" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="1600" height="900" fill="#f1f1ef" />
        <rect y="120" width="1600" height="660" fill="url(#poster-wall)" />
        <rect y="780" width="1600" height="120" fill="url(#poster-floor)" />

        {/* Plafond et bandes lumineuses. */}
        <rect y="70" width="1600" height="50" fill="#f7f7f5" />
        <rect y="116" width="1600" height="4" fill="#e2e2df" />
        <rect x="0" y="96" width="1600" height="5" fill="#ffffff" />
        <rect x="0" y="150" width="1600" height="16" fill="#f5f5f3" />
        <rect x="0" y="162" width="1600" height="3" fill="#cececb" />

        {/* Niches : bibliothèque, statue, miroir. */}
        <g>
          <rect x="150" y="286" width="250" height="392" fill="#c8c8c5" />
          <rect x="164" y="300" width="222" height="364" fill="url(#poster-niche)" />
          {[0, 1, 2, 3].map((row) => (
            <rect key={row} x="164" y={372 + row * 74} width="222" height="6" fill="#f4f4f2" />
          ))}
          {Array.from({ length: 22 }).map((_, index) => (
            <rect
              key={index}
              x={172 + (index % 11) * 19}
              y={338 + Math.floor(index / 11) * 74}
              width={12 + (index % 3) * 3}
              height={26 + (index % 4) * 5}
              fill={["#c6c6c3", "#d9d9d6", "#b6b6b3", "#e2e2df"][index % 4]}
            />
          ))}
        </g>

        <g>
          <rect x="620" y="268" width="220" height="410" fill="#c9c9c6" />
          <rect x="634" y="282" width="192" height="382" fill="url(#poster-niche)" />
          <rect x="672" y="566" width="116" height="72" fill="#dededb" />
          <rect x="694" y="596" width="72" height="42" fill="#cbcbc8" />
          <circle cx="730" cy="500" r="20" fill="#cececb" />
          <path d="M718 522h24l10 46h-44z" fill="#c6c6c3" />
          <circle cx="730" cy="492" r="52" fill="none" stroke="#b5b5b2" strokeWidth="2" />
        </g>

        <g>
          <rect x="1110" y="316" width="230" height="330" fill="#e7e7e4" />
          <circle cx="1225" cy="430" r="78" fill="#dadad7" stroke="#f7f7f5" strokeWidth="7" />
          <circle cx="1225" cy="430" r="66" fill="#efefed" />
          <rect x="1156" y="512" width="138" height="6" fill="#c9c9c6" />
          <rect x="1166" y="518" width="6" height="70" fill="#d3d3d0" />
          <rect x="1278" y="518" width="6" height="70" fill="#d3d3d0" />
        </g>

        {/* Piles et pilastres, premier plan. */}
        {[60, 470, 900, 1330, 1560].map((x) => (
          <g key={x}>
            <rect x={x} y="120" width="34" height="660" fill="#f5f5f3" />
            <rect x={x + 30} y="120" width="5" height="660" fill="#d6d6d3" />
            <rect x={x - 8} y="120" width="50" height="22" fill="#e4e4e1" />
            <rect x={x - 8} y="758" width="50" height="22" fill="#d9d9d6" />
            <rect x={x + 14} y="360" width="3" height="120" fill="#ffffff" />
          </g>
        ))}

        {/* Ombres de contact, superposées. */}
        <ellipse cx="300" cy="790" rx="180" ry="34" fill="url(#poster-shadow)" />
        <ellipse cx="730" cy="782" rx="120" ry="28" fill="url(#poster-shadow)" />
        <ellipse cx="1225" cy="782" rx="90" ry="22" fill="url(#poster-shadow)" />
        <rect y="776" width="1600" height="6" fill="#cfcfcc" />
        <rect y="196" width="1600" height="2" fill="#dcdcd9" />
      </svg>
    </div>
  );
}
