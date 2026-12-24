import { memo } from 'react';

// Circular sections along a (2,3) torus knot. Draw the far sections first.
const rings = Array.from({ length: 210 }, (_, i) => {
  const t = 2 * Math.PI * i / 210;
  const s = Math.sin, c = Math.cos;
  const x = s(t) + 2 * s(2 * t), y = c(t) - 2 * c(2 * t), z = -s(3 * t);
  const dx = c(t) + 4 * c(2 * t), dy = -s(t) + 4 * s(2 * t), dz = -3 * c(3 * t);
  const tilt = Math.abs(dz) / Math.hypot(dx, dy, dz);
  return { x: 212 + 55 * x, y: 128 - 43 * y, z, tilt, angle: Math.atan2(-dy, dx) * 180 / Math.PI };
}).sort((a, b) => a.z - b.z);

export const Figure = memo(function Figure() {
  return (
    <svg aria-hidden="true" viewBox="0 0 424 304" fill="none" className="specimen">
      <g transform="rotate(-14 212 152)">
        {rings.map(({ x, y, z, tilt, angle }, i) => (
          <ellipse key={i} cx={x} cy={y} rx={29 * tilt + 0.3} ry={29} transform={'rotate(' + angle + ' ' + x + ' ' + y + ')'}
            fill="var(--bg-canvas)" stroke="currentColor" strokeWidth="1.45" strokeOpacity={0.65 + 0.34 * z} />
        ))}
      </g>
    </svg>
  );
});
