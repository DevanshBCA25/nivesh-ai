/** Hand-drawn SVG illustration for each learn guide (no image files, sharp at any size). */
const THEMES: Record<string, [string, string, string]> = {
  banking: ["#6366f1", "#0ea5e9", "#e0f2fe"],
  loans: ["#f59e0b", "#f43f5e", "#fff7ed"],
  "credit-cards": ["#8b5cf6", "#ec4899", "#fdf4ff"],
  insurance: ["#10b981", "#0ea5e9", "#ecfdf5"],
  taxes: ["#f97316", "#8b5cf6", "#fff7ed"],
  investing: ["#10b981", "#6366f1", "#f0fdf4"],
  "mutual-funds": ["#0ea5e9", "#8b5cf6", "#eff6ff"],
  "stock-market": ["#6366f1", "#10b981", "#eef2ff"],
};

function Icon({ slug, gid }: { slug: string; gid: string }) {
  const w = { fill: "white", stroke: "none" };
  switch (slug) {
    case "banking":
      return (<g><path d="M150 52 L210 82 H90 Z" {...w} /><rect x="96" y="88" width="108" height="8" rx="2" {...w} />
        {[104, 128, 152, 176].map((x) => <rect key={x} x={x} y="100" width="14" height="44" rx="3" {...w} opacity=".92" />)}
        <rect x="88" y="148" width="124" height="10" rx="3" {...w} /><circle cx="150" cy="72" r="6" fill={`url(#${gid})`} /></g>);
    case "loans":
      return (<g><path d="M100 104 L150 64 L200 104" stroke="white" strokeWidth="10" fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <rect x="112" y="100" width="76" height="56" rx="6" {...w} /><rect x="140" y="122" width="20" height="34" rx="3" fill={`url(#${gid})`} />
        <circle cx="214" cy="64" r="20" {...w} /><text x="214" y="71" textAnchor="middle" fontSize="20" fontWeight="700" fill={`url(#${gid})`}>₹</text></g>);
    case "credit-cards":
      return (<g><rect x="96" y="76" width="112" height="70" rx="10" {...w} opacity=".55" transform="rotate(-10 152 111)" />
        <rect x="100" y="70" width="112" height="70" rx="10" {...w} /><rect x="100" y="86" width="112" height="12" fill={`url(#${gid})`} opacity=".8" />
        <rect x="112" y="110" width="22" height="16" rx="3" fill={`url(#${gid})`} /><rect x="144" y="118" width="54" height="6" rx="3" fill={`url(#${gid})`} opacity=".5" /></g>);
    case "insurance":
      return (<g><path d="M150 54 L196 70 V104 C196 132 176 150 150 160 C124 150 104 132 104 104 V70 Z" {...w} />
        <path d="M130 106 L145 121 L172 92" stroke={`url(#${gid})`} strokeWidth="10" fill="none" strokeLinecap="round" strokeLinejoin="round" /></g>);
    case "taxes":
      return (<g><rect x="108" y="54" width="84" height="104" rx="8" {...w} />{[74, 88, 102].map((y) => <rect key={y} x="120" y={y} width="60" height="6" rx="3" fill={`url(#${gid})`} opacity=".55" />)}
        <circle cx="196" cy="130" r="24" {...w} /><text x="196" y="138" textAnchor="middle" fontSize="22" fontWeight="700" fill={`url(#${gid})`}>%</text></g>);
    case "investing":
      return (<g><path d="M150 158 V104" stroke="white" strokeWidth="8" strokeLinecap="round" /><path d="M150 112 C150 84 126 74 104 78 C104 102 124 114 150 112 Z" {...w} />
        <path d="M150 100 C150 70 176 58 200 62 C200 90 176 102 150 100 Z" {...w} /><ellipse cx="150" cy="160" rx="44" ry="8" {...w} opacity=".7" />
        {[0, 1, 2].map((i) => <circle key={i} cx={214 + i * 2} cy={140 - i * 22} r={8 - i} {...w} opacity={0.9 - i * 0.2} />)}</g>);
    case "mutual-funds":
      return (<g><circle cx="150" cy="106" r="48" {...w} /><path d="M150 106 L150 58 A48 48 0 0 1 196 118 Z" fill={`url(#${gid})`} />
        <path d="M150 106 L196 118 A48 48 0 0 1 122 145 Z" fill={`url(#${gid})`} opacity=".55" /><circle cx="150" cy="106" r="18" {...w} /></g>);
    default:
      return (<g><polyline points="96,148 126,118 148,130 178,88 204,100" stroke="white" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {[[96, 160, 20], [126, 160, 44], [156, 160, 34], [186, 160, 62]].map(([x, y, h]) => <rect key={x} x={x} y={y - h} width="18" height={h} rx="3" {...w} opacity=".55" />)}
        <circle cx="204" cy="100" r="9" fill={`url(#${gid})`} stroke="white" strokeWidth="4" /></g>);
  }
}

export default function GuideArt({ slug, className = "" }: { slug: string; className?: string }) {
  const [a, b, bg] = THEMES[slug] ?? THEMES["stock-market"];
  const id = `ga-${slug}`;
  return (
    <svg viewBox="0 0 300 200" className={className} role="img" aria-label={`Illustration for ${slug.replace("-", " ")}`}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
        <linearGradient id={`${id}-i`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
      </defs>
      <rect width="300" height="200" fill={bg} />
      <circle cx="240" cy="30" r="70" fill={b} opacity=".18" /><circle cx="40" cy="190" r="80" fill={a} opacity=".16" />
      <rect x="70" y="36" width="160" height="140" rx="36" fill={`url(#${id})`} transform="rotate(-6 150 106)" opacity=".95" />
      <rect x="70" y="36" width="160" height="140" rx="36" fill="white" opacity=".08" transform="rotate(4 150 106)" />
      <Icon slug={slug} gid={`${id}-i`} />
      <circle cx="58" cy="52" r="7" fill={a} opacity=".5" /><circle cx="252" cy="160" r="5" fill={b} opacity=".6" />
    </svg>
  );
}
