interface PookalamMotifProps {
  className?: string;
  size?: number;
}

/**
 * A stylized concentric-ring flower motif inspired by the pookalam
 * (flower rangoli) laid at the center of every Onam celebration. Used
 * sparingly as the site's one signature visual element — in the hero and
 * as a section divider — never as generic per-card decoration.
 */
export function PookalamMotif({ className = "", size = 420 }: PookalamMotifProps) {
  const rings = [
    { r: 200, color: "var(--color-leaf-light)", petals: 20 },
    { r: 160, color: "var(--color-gold)", petals: 16 },
    { r: 120, color: "var(--color-areca)", petals: 14 },
    { r: 80, color: "var(--color-gold-light)", petals: 10 },
    { r: 40, color: "var(--color-kerala-green)", petals: 8 },
  ];
  const c = 210;

  return (
    <svg
      viewBox="0 0 420 420"
      width={size}
      height={size}
      className={className}
      aria-hidden="true"
      role="presentation"
    >
      {rings.map((ring, i) => (
        <g key={i}>
          {Array.from({ length: ring.petals }).map((_, p) => {
            const angle = (p / ring.petals) * Math.PI * 2;
            const x = c + Math.cos(angle) * ring.r;
            const y = c + Math.sin(angle) * ring.r;
            const petalLen = ring.r * 0.22;
            return (
              <ellipse
                key={p}
                cx={x}
                cy={y}
                rx={petalLen}
                ry={petalLen * 0.55}
                fill={ring.color}
                opacity={0.85}
                transform={`rotate(${(angle * 180) / Math.PI} ${x} ${y})`}
              />
            );
          })}
          <circle cx={c} cy={c} r={ring.r} fill="none" stroke={ring.color} strokeOpacity={0.25} />
        </g>
      ))}
      <circle cx={c} cy={c} r={18} fill="var(--color-areca)" />
      <circle cx={c} cy={c} r={9} fill="var(--color-gold-light)" />
    </svg>
  );
}
