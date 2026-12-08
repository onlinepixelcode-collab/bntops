// B&T OPS — the "Kit" technical drawing: a paintball marker (side view), a mask (front view) and a paint pod,
// with numbered callouts, a dimension line and a title block. Every stroke gets pathLength=1 and an order --o,
// so motion.js can draw the whole thing in as the section scrolls through the screen. viewBox 1200×540. Pixel Code.

let n = 0, k = 0;
const parts = [];
// one drawn element; `o` is its place in the drawing order (0 → 1)
const el = (tag, attrs, cls = '') => { parts.push({ tag, attrs, cls, i: n++, k }); };
const rect = (x, y, w, h, rx = 0, cls) => el('rect', `x="${x}" y="${y}" width="${w}" height="${h}"${rx ? ` rx="${rx}"` : ''}`, cls);
const path = (d, cls) => el('path', `d="${d}"`, cls);
const circ = (cx, cy, r, cls) => el('circle', `cx="${cx}" cy="${cy}" r="${r}"`, cls);

/* ---- marker: barrel ---- */
k = 2;
rect(60, 236, 22, 28, 3);                                   // muzzle crown
rect(82, 241, 250, 18, 2);                                  // barrel tube
for (let x = 98; x <= 206; x += 18) circ(x, 250, 3);        // porting
path('M300 241v18M308 241v18M316 241v18M324 241v18');       // thread
rect(82, 246, 60, 8, 0, 'hl');                              // accent tip band
/* ---- shroud + foregrip ---- */
k = 3;
rect(330, 224, 142, 54, 5);
for (let x = 344; x <= 448; x += 26) rect(x, 238, 16, 26, 3);
path('M382 278l-8 92q-1 12 11 12h24q12 0 11-12l-6-92');
path('M386 300h26M385 318h28M384 336h30M383 354h31');
/* ---- receiver ---- */
k = 0;
path('M472 212H762L792 240V300L772 320H642L616 340H546L524 320H472Z');
rect(480, 196, 276, 16, 2);                                 // top rail
path(Array.from({ length: 22 }, (_, i) => `M${488 + i * 12} 196v16`).join(''));
rect(492, 232, 112, 38, 6, 'hatch');                        // milled pocket
rect(624, 236, 62, 22, 4);                                  // bolt window
path('M630 247h50');
circ(706, 266, 7); circ(706, 266, 2.5, 'hl-f');             // eye pipe
[[500, 302], [744, 228], [756, 298], [610, 300]].forEach(([x, y]) => { circ(x, y, 5); path(`M${x - 3} ${y}h6M${x} ${y - 3}v6`); });
/* ---- feedneck + hopper ---- */
k = 1;
rect(588, 158, 44, 38, 2);
rect(580, 170, 60, 12, 3);
circ(646, 176, 5);
path('M520 158C508 92 556 58 612 56C684 54 724 92 712 158Z');
path('M538 140C536 100 566 76 604 72', 'thin');
[[556, 128], [580, 114], [604, 124], [628, 106], [652, 118], [676, 130], [566, 148], [590, 142], [614, 146], [638, 140], [662, 148], [686, 150], [600, 96], [640, 84]].forEach(([x, y]) => circ(x, y, 10, 'ball'));
/* ---- trigger guard + trigger ---- */
k = 4;
path('M546 340Q546 378 590 382H640Q658 382 652 344');
path('M590 320Q604 344 588 362', 'hl');
/* ---- grip ---- */
k = 5;
path('M642 320L628 432Q626 448 642 448H686Q700 448 702 434L718 320');
rect(646, 340, 46, 86, 6, 'dots');
/* ---- ASA, tank, gauge ---- */
k = 6;
rect(704, 320, 44, 26, 3);
rect(744, 330, 210, 58, 29, 'hatch-hl');
path('M790 330v58M800 330v58');
circ(772, 359, 15); path('M772 359l8-8', 'hl'); path('M760 359h4M772 347v4M784 359h-4');
/* ---- stock ---- */
k = 7;
rect(792, 228, 132, 64, 6);
rect(806, 240, 34, 40, 5); rect(850, 240, 34, 40, 5);
rect(924, 214, 18, 92, 5);
path('M928 226h10M928 242h10M928 258h10M928 274h10M928 290h10');

/* ---- mask, front view ---- */
k = 8;
path('M992 92Q1070 52 1148 92L1158 196Q1150 276 1070 298Q990 276 982 196Z');
path('M998 124Q1070 102 1142 124L1138 178Q1070 196 1002 178Z', 'hatch');
path('M1010 132Q1040 122 1066 122', 'thin');
path('M982 150L960 146M1158 150L1180 146');               // strap
path('M1040 214h60M1036 230h68M1040 246h60M1048 262h44');  // vents
circ(1070, 206, 4, 'hl-f');
path('M1000 92Q1070 66 1140 92', 'thin');
/* ---- paint pod ---- */
k = 9;
rect(990, 396, 150, 46, 23);
rect(1132, 402, 26, 34, 6, 'hl');
[1014, 1040, 1066, 1092, 1118].forEach(x => circ(x, 419, 9, 'ball'));

/* ---- dimension line + title block ---- */
k = 0;
path('M60 488H942M60 478v20M942 478v20M60 488l12-5v10zM942 488l-12-5v10z', 'dim');
rect(980, 466, 200, 58, 0, 'thin');
path('M980 486h200M1080 486v38', 'thin');

const total = n;
const callouts = [
  [1, 'Hopper', 612, 62, 612, 22, 'Holds the paint and feeds it into the marker, one ball at a time.'],
  [2, 'Barrel', 160, 250, 160, 196, 'Points the shot. Keep the barrel cover on whenever you are off the field.'],
  [3, 'Foregrip', 398, 360, 330, 420, 'Your front hand goes here for a steady aim.'],
  [4, 'Trigger', 596, 352, 540, 420, 'Finger off it until you are on the field and ready to play.'],
  [5, 'Grip', 672, 440, 700, 474, 'Your shooting hand. Hold it firm and keep the marker pointed down range.'],
  [6, 'Air tank', 870, 388, 870, 438, 'Compressed air that fires the ball. The staff fill and check it for you.'],
  [7, 'Stock', 866, 228, 866, 178, 'Sits against your shoulder to keep the marker steady.'],
  [8, 'Mask', 1070, 296, 1070, 352, 'Full-face protection. It stays on for the whole game, no exceptions.'],
  [9, 'Paint pod', 1100, 396, 1100, 378, 'Spare paint for a quick reload in the middle of a game.'],
];
export const kitLegend = callouts.map(([k, t, , , , , d]) => [k, t, d]);

const drawn = parts.map(({ tag, attrs, cls, i, k }) => `<${tag} ${attrs} class="${[cls, k ? `k${k}` : 'k0'].filter(Boolean).join(' ')}"${k ? ` data-part="${k}"` : ''} pathLength="1" style="--o:${(i / total).toFixed(3)}"/>`).join('');
const marks = callouts.map(([k, , px, py, lx, ly], i) => `<g class="kit__cl c${k}" data-part="${k}" style="--o:${(i / callouts.length).toFixed(3)}"><path d="M${px} ${py}L${lx} ${ly}"/><circle class="kit__pt" cx="${px}" cy="${py}" r="3.5"/><circle class="kit__num" cx="${lx}" cy="${ly}" r="15"/><text x="${lx}" y="${ly + 5}" text-anchor="middle">${k}</text></g>`).join('');

export const marker = `<svg class="kit__svg" viewBox="0 0 1200 540" role="img" aria-labelledby="kit-t">
  <title id="kit-t">Technical drawing of the rental kit: a paintball marker with hopper, barrel, foregrip, trigger, grip, air tank and stock, a full-face mask and a paint pod</title>
  <defs>
    <pattern id="kg" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="currentColor" stroke-width=".5" opacity=".12"/></pattern>
    <pattern id="kh" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="currentColor" stroke-width="1" opacity=".5"/></pattern>
    <pattern id="khh" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="var(--accent)" stroke-width="1.4"/></pattern>
    <pattern id="kd" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".9" fill="currentColor" opacity=".6"/></pattern>
  </defs>
  <rect class="kit__grid" width="1200" height="540" fill="url(#kg)"/>
  <path class="kit__corners" d="M8 30V8h22M1170 8h22v22M1192 510v22h-22M30 532H8v-22"/>
  <line class="kit__scan" x1="0" y1="0" x2="0" y2="540"/>
  <g class="kit__draw">${drawn}</g>
  <g class="kit__cls">${marks}</g>
  <g class="kit__tb">
    <text x="440" y="514" text-anchor="middle">OVERALL LENGTH</text>
    <text x="992" y="480">B&amp;T OPS · RENTAL KIT</text>
    <text x="992" y="508">FIG. 01</text><text x="1092" y="508">NOT TO SCALE</text>
  </g>
</svg>`;
