// B&T OPS — paint splats, drawn as SVG at build time. Each seed gives the same splat every build. Pixel Code.
function rng(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }

// A splat: a wobbly blob with spikes, a few flung drops and one or two drips. viewBox 200×200.
export function splat(seed = 1, { cls = '', drips = true, label = '' } = {}) {
  const r = rng(seed), n = 22, pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, spike = r() < .28;
    const rad = spike ? 62 + r() * 26 : 40 + r() * 14;
    pts.push([100 + Math.cos(a) * rad, 100 + Math.sin(a) * rad]);
  }
  let d = '';
  pts.forEach((p, i) => { const q = pts[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; d += (i ? ` Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ` : `M${m[0].toFixed(1)} ${m[1].toFixed(1)} Q${p[0].toFixed(1)} ${p[1].toFixed(1)} `) + `${m[0].toFixed(1)} ${m[1].toFixed(1)}`; });
  d += 'Z';
  let drops = '';
  for (let i = 0; i < 7; i++) {
    const a = r() * Math.PI * 2, dist = 74 + r() * 22, rr = 2 + r() * 5;
    drops += `<circle cx="${(100 + Math.cos(a) * dist).toFixed(1)}" cy="${(100 + Math.sin(a) * dist).toFixed(1)}" r="${rr.toFixed(1)}"/>`;
  }
  let dr = '';
  if (drips) for (let i = 0; i < 2; i++) {
    const x = 78 + r() * 44, len = 28 + r() * 40, w = 3 + r() * 4;
    dr += `<path d="M${(x - w).toFixed(1)} 130 L${(x - w * .7).toFixed(1)} ${(130 + len).toFixed(1)} A${w.toFixed(1)} ${w.toFixed(1)} 0 0 0 ${(x + w * .7).toFixed(1)} ${(130 + len).toFixed(1)} L${(x + w).toFixed(1)} 130Z"/>`;
  }
  return `<svg class="splat ${cls}" viewBox="-10 -10 220 240" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} focusable="false"><g fill="currentColor"><path d="${d}"/>${drops}${dr}</g><ellipse cx="82" cy="80" rx="16" ry="9" fill="#fff" opacity=".22" transform="rotate(-30 82 80)"/></svg>`;
}
