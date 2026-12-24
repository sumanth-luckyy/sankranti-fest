/**
 * Rich custom vector artwork for each festival event card and About Sankranti visuals.
 * Zero broken stock URLs, razor-sharp at any DPI, lightweight for instant loading.
 */
export default function EventArtwork({ type = 'kite-battle', className = 'w-full h-44' }) {
  switch (type) {
    case 'kite-battle':
      return (
        <svg viewBox="0 0 400 210" className={className} preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="ea1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="55%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#fde68a" />
            </linearGradient>
          </defs>
          <rect width="400" height="210" fill="url(#ea1)" />
          <circle cx="315" cy="54" r="34" fill="#fef08a" opacity="0.9" />
          <path d="M0 165 Q100 130 220 168 T400 155 V210 H0Z" fill="#fff7ed" opacity="0.3" />
          {/* Left kite */}
          <g transform="translate(115,92) rotate(-18)">
            <polygon points="0,-46 40,0 0,52 -40,0" fill="#f97316" stroke="#fffdf7" strokeWidth="3" />
            <polygon points="0,-46 0,52 -40,0" fill="#be123c" />
            <line x1="0" y1="-46" x2="0" y2="52" stroke="#78350f" strokeWidth="2" />
            <path d="M-40 0 Q0 -16 40 0" fill="none" stroke="#78350f" strokeWidth="2" />
            <polygon points="0,52 -10,70 0,65 10,70" fill="#facc15" />
          </g>
          {/* Right kite */}
          <g transform="translate(262,102) rotate(22) scale(0.86)">
            <polygon points="0,-46 40,0 0,52 -40,0" fill="#0d9488" stroke="#fffdf7" strokeWidth="3" />
            <polygon points="0,-46 40,0 0,52" fill="#facc15" />
            <line x1="0" y1="-46" x2="0" y2="52" stroke="#0c2340" strokeWidth="2" />
            <polygon points="0,52 -10,70 0,65 10,70" fill="#f97316" />
          </g>
          {/* Crossed kite strings */}
          <path d="M115 92 Q190 135 200 210" fill="none" stroke="#fffdf7" strokeWidth="1.5" opacity="0.8" />
          <path d="M262 102 Q205 140 160 210" fill="none" stroke="#fef08a" strokeWidth="1.5" opacity="0.8" />
        </svg>
      );

    case 'kite-design':
      return (
        <svg viewBox="0 0 400 210" className={className} preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="ea2" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#22d3ee" />
            </linearGradient>
          </defs>
          <rect width="400" height="210" fill="url(#ea2)" />
          <circle cx="90" cy="40" r="65" fill="#fffdf7" opacity="0.16" />
          <g transform="translate(200,104) rotate(8)">
            <polygon points="0,-70 64,0 0,74 -64,0" fill="#facc15" stroke="#fffdf7" strokeWidth="4" />
            <polygon points="0,-70 0,74 -64,0" fill="#e11d48" />
            <polygon points="0,-36 32,0 0,38 -32,0" fill="#0c2340" opacity="0.85" />
            <circle cx="0" cy="0" r="14" fill="#fef08a" />
            <circle cx="0" cy="0" r="6" fill="#f97316" />
            <line x1="0" y1="-70" x2="0" y2="74" stroke="#fff7ed" strokeWidth="2.5" />
            <path d="M-64 0 Q0 -26 64 0" fill="none" stroke="#fff7ed" strokeWidth="2.5" />
          </g>
          {/* Paint swatches */}
          <circle cx="52" cy="156" r="12" fill="#f97316" stroke="#fff" strokeWidth="2" />
          <circle cx="80" cy="172" r="10" fill="#e11d48" stroke="#fff" strokeWidth="2" />
          <circle cx="348" cy="60" r="11" fill="#fde047" stroke="#fff" strokeWidth="2" />
        </svg>
      );

    case 'rangoli':
      return (
        <svg viewBox="0 0 400 210" className={className} preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="ea3" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#9f1239" />
              <stop offset="55%" stopColor="#e11d48" />
              <stop offset="100%" stopColor="#f97316" />
            </linearGradient>
          </defs>
          <rect width="400" height="210" fill="url(#ea3)" />
          <g transform="translate(200,105)">
            {[...Array(12)].map((_, i) => (
              <g key={i} transform={`rotate(${i * 30})`}>
                <ellipse cx="0" cy="-54" rx="14" ry="30" fill="#fde047" opacity="0.92" />
                <ellipse cx="0" cy="-48" rx="8" ry="18" fill="#f97316" />
              </g>
            ))}
            {[...Array(8)].map((_, i) => (
              <g key={i} transform={`rotate(${i * 45 + 22.5})`}>
                <circle cx="0" cy="-30" r="8" fill="#fffdf7" />
              </g>
            ))}
            <circle cx="0" cy="0" r="22" fill="#0c2340" stroke="#fef08a" strokeWidth="4" />
            <circle cx="0" cy="0" r="9" fill="#facc15" />
          </g>
        </svg>
      );

    case 'sunset-launch':
      return (
        <svg viewBox="0 0 400 210" className={className} preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="ea4" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7c2d12" />
              <stop offset="45%" stopColor="#ea580c" />
              <stop offset="85%" stopColor="#fbbf24" />
              <stop offset="100%" stopColor="#fef08a" />
            </linearGradient>
          </defs>
          <rect width="400" height="210" fill="url(#ea4)" />
          <circle cx="200" cy="150" r="68" fill="#fef9c3" opacity="0.92" />
          <path d="M0 175 Q110 156 200 172 T400 164 V210 H0Z" fill="#431407" opacity="0.88" />
          {[
            [92, 68, 0.55, -18],
            [156, 48, 0.42, 12],
            [248, 62, 0.62, -10],
            [316, 86, 0.48, 16],
            [204, 108, 0.34, 8],
          ].map(([x, y, s, r], i) => (
            <g key={i} transform={`translate(${x},${y}) rotate(${r}) scale(${s})`}>
              <polygon points="0,-32 28,0 0,36 -28,0" fill="#431407" stroke="#fef08a" strokeWidth="2" />
              <polygon points="0,36 -7,50 0,46 7,50" fill="#431407" />
            </g>
          ))}
        </svg>
      );

    case 'folk-music':
      return (
        <svg viewBox="0 0 400 210" className={className} preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="ea5" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="55%" stopColor="#4338ca" />
              <stop offset="100%" stopColor="#f59e0b" />
            </linearGradient>
          </defs>
          <rect width="400" height="210" fill="url(#ea5)" />
          <circle cx="200" cy="105" r="82" fill="#facc15" opacity="0.14" />
          {/* Stylized festive Dhol */}
          <g transform="translate(200,110) rotate(-10)">
            <ellipse cx="0" cy="0" rx="68" ry="38" fill="#b45309" stroke="#fde047" strokeWidth="3" />
            <ellipse cx="-62" cy="0" rx="14" ry="34" fill="#fffbeb" stroke="#78350f" strokeWidth="3" />
            <ellipse cx="62" cy="0" rx="14" ry="34" fill="#fffbeb" stroke="#78350f" strokeWidth="3" />
            <path d="M-54 -30 L-24 34 L4 -36 L32 34 L54 -28" fill="none" stroke="#fef08a" strokeWidth="2.5" />
          </g>
          {/* Floating music notes */}
          <text x="86" y="72" fill="#fde047" fontSize="34" fontWeight="700">♪</text>
          <text x="304" y="68" fill="#fff7ed" fontSize="28" fontWeight="700">♫</text>
        </svg>
      );

    case 'harvest-pot':
    default:
      return (
        <svg viewBox="0 0 400 210" className={className} preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="ea6" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#047857" />
              <stop offset="60%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
          </defs>
          <rect width="400" height="210" fill="url(#ea6)" />
          {/* Sugarcane stalks */}
          <rect x="92" y="28" width="9" height="162" rx="4" transform="rotate(-14 96 110)" fill="#fef08a" />
          <rect x="298" y="28" width="9" height="162" rx="4" transform="rotate(14 302 110)" fill="#fef08a" />
          {/* Pongal pot */}
          <g transform="translate(200,130)">
            <path d="M-32 -28 C-56 0 -46 44 0 48 C46 44 56 0 32 -28 Z" fill="#c2410c" stroke="#fff7ed" strokeWidth="3" />
            <ellipse cx="0" cy="-28" rx="34" ry="11" fill="#fffbeb" stroke="#78350f" strokeWidth="2.5" />
            {/* Overflowing sweet foam */}
            <path d="M-26 -28 Q-12 -46 0 -36 Q14 -50 26 -28" fill="#fffdf7" />
            <path d="M18 -24 Q24 -12 18 -2" fill="none" stroke="#fffdf7" strokeWidth="5" strokeLinecap="round" />
            <path d="M-40 6 Q0 24 40 6" fill="none" stroke="#fde047" strokeWidth="3" strokeDasharray="6 4" />
          </g>
        </svg>
      );
  }
}
