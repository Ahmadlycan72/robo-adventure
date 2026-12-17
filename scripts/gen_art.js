/* Generates all Robo illustrations (hero, episode covers, icons) as SVG -> WebP/PNG using sharp. */
const path = require("path");
const fs = require("fs");
const sharp = require(process.env.SHARP_PATH || "sharp");

const ROOT = path.resolve(__dirname, "..");
const ASSETS = path.join(ROOT, "assets");
const EP_DIR = path.join(ASSETS, "sample-episodes");
const ICON_DIR = path.join(ASSETS, "icons");
fs.mkdirSync(EP_DIR, { recursive: true });
fs.mkdirSync(ICON_DIR, { recursive: true });

const PALETTES = [
  { a: "#1b1446", b: "#3a1e7a", c: "#0f8f9e", accent: "#27e0d0", glow: "#7b4dff" },
  { a: "#101a4a", b: "#0f5b78", c: "#3a1e7a", accent: "#ffd15c", glow: "#27e0d0" },
  { a: "#2a145c", b: "#5a2a9a", c: "#124b7a", accent: "#27e0d0", glow: "#ffd15c" },
  { a: "#0e2148", b: "#155e75", c: "#4c1d95", accent: "#ffd15c", glow: "#27e0d0" },
];

function stars(seed, w, h, count = 26) {
  let s = seed;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  let out = "";
  for (let i = 0; i < count; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = 1 + rnd() * 3.2;
    const o = 0.25 + rnd() * 0.55;
    const col = rnd() > 0.72 ? "#ffd15c" : "#9ff7ef";
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" opacity="${o.toFixed(2)}"/>`;
  }
  // a few 4-point sparkles
  for (let i = 0; i < 4; i++) {
    const x = 60 + rnd() * (w - 120);
    const y = 40 + rnd() * (h - 80);
    const r = 10 + rnd() * 16;
    out += `<path d="M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r} Z" fill="#fff" opacity="${(0.35 + rnd() * 0.35).toFixed(2)}"/>`;
  }
  return out;
}

function defs(p) {
  return `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${p.a}"/><stop offset=".55" stop-color="${p.b}"/><stop offset="1" stop-color="${p.c}"/>
    </linearGradient>
    <radialGradient id="glowA" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="${p.accent}" stop-opacity=".55"/><stop offset="1" stop-color="${p.accent}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowB" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="${p.glow}" stop-opacity=".55"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="bodyGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#5ff5e8"/><stop offset="1" stop-color="#0ea5c4"/>
    </linearGradient>
    <linearGradient id="headGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d6e4ff"/>
    </linearGradient>
    <linearGradient id="purpleGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#9b6bff"/><stop offset="1" stop-color="#5b2be0"/>
    </linearGradient>
    <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffe58f"/><stop offset="1" stop-color="#f5a623"/>
    </linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity=".28"/><stop offset="1" stop-color="#ffffff" stop-opacity=".08"/>
    </linearGradient>
    <filter id="soft" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="16"/>
    </filter>
    <filter id="soft6" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="6"/>
    </filter>
  </defs>`;
}

/* Cute friendly robot "Robo". Local coordinate system roughly x:-160..160, y:-190..185. */
function robo({ x = 0, y = 0, s = 1, tilt = 0, wave = true, happy = true, colors = {} } = {}) {
  const body = colors.body || "url(#bodyGrad)";
  const scarf = colors.scarf || "url(#purpleGrad)";
  const gold = colors.gold || "url(#goldGrad)";
  const armWave = wave
    ? `<path d="M-74,22 Q-126,4 -152,-48" stroke="${body}" stroke-width="26" stroke-linecap="round" fill="none"/>
       <circle cx="-154" cy="-56" r="19" fill="#f7fbff" stroke="#27e0d0" stroke-width="5"/>`
    : `<path d="M-74,26 Q-122,46 -130,92" stroke="${body}" stroke-width="26" stroke-linecap="round" fill="none"/>
       <circle cx="-131" cy="100" r="19" fill="#f7fbff" stroke="#27e0d0" stroke-width="5"/>`;
  const smile = happy
    ? `<path d="M-18,-58 Q0,-38 18,-58" stroke="#39f2e6" stroke-width="6" fill="none" stroke-linecap="round"/>`
    : `<path d="M-16,-48 Q0,-58 16,-48" stroke="#39f2e6" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  return `
  <g transform="translate(${x},${y}) rotate(${tilt}) scale(${s})">
    <ellipse cx="0" cy="172" rx="126" ry="24" fill="#05061a" opacity=".45" filter="url(#soft6)"/>
    <!-- legs -->
    <rect x="-62" y="112" width="44" height="50" rx="18" fill="url(#purpleGrad)"/>
    <rect x="18" y="112" width="44" height="50" rx="18" fill="url(#purpleGrad)"/>
    <rect x="-72" y="144" width="62" height="28" rx="14" fill="${gold}"/>
    <rect x="10" y="144" width="62" height="28" rx="14" fill="${gold}"/>
    <!-- arms behind body -->
    ${armWave}
    <path d="M74,28 Q118,52 124,98" stroke="${body}" stroke-width="26" stroke-linecap="round" fill="none"/>
    <circle cx="125" cy="106" r="19" fill="#f7fbff" stroke="#27e0d0" stroke-width="5"/>
    <!-- body -->
    <rect x="-80" y="-10" width="160" height="140" rx="48" fill="${body}"/>
    <rect x="-52" y="20" width="104" height="78" rx="28" fill="#f7fbff" opacity=".96"/>
    <path d="M0 38 L7.6 54 L25 56.3 L12.5 68.4 L15.4 85.8 L0 77.5 L-15.4 85.8 L-12.5 68.4 L-25 56.3 L-7.6 54 Z" fill="${gold}"/>
    <!-- scarf -->
    <path d="M-64,12 Q-112,30 -132,70 Q-94,64 -68,44 Z" fill="#6a3df0"/>
    <path d="M-82,-8 Q0,20 82,-8 L76,18 Q0,46 -76,18 Z" fill="${scarf}"/>
    <circle cx="58" cy="13" r="10" fill="#ffd15c"/>
    <!-- ears -->
    <rect x="-114" y="-110" width="26" height="58" rx="13" fill="${gold}"/>
    <rect x="88" y="-110" width="26" height="58" rx="13" fill="${gold}"/>
    <!-- antenna -->
    <path d="M0,-150 L0,-178" stroke="#9b8cff" stroke-width="7" stroke-linecap="round"/>
    <circle cx="0" cy="-188" r="14" fill="${gold}"/>
    <circle cx="-4" cy="-192" r="4" fill="#fff" opacity=".8"/>
    <!-- head -->
    <rect x="-96" y="-152" width="192" height="152" rx="56" fill="url(#headGrad)" stroke="#9b8cff" stroke-width="5"/>
    <rect x="-74" y="-128" width="148" height="106" rx="36" fill="#0e1238" stroke="#22d3cf" stroke-width="4"/>
    <rect x="-48" y="-100" width="28" height="38" rx="14" fill="#39f2e6"/>
    <rect x="20" y="-100" width="28" height="38" rx="14" fill="#39f2e6"/>
    <circle cx="-33" cy="-88" r="6.5" fill="#fff" opacity=".95"/>
    <circle cx="35" cy="-88" r="6.5" fill="#fff" opacity=".95"/>
    <circle cx="-58" cy="-52" r="8" fill="#ff8fb1" opacity=".6"/>
    <circle cx="58" cy="-52" r="8" fill="#ff8fb1" opacity=".6"/>
    ${smile}
    <path d="M-70,-142 Q-18,-152 34,-145" stroke="#fff" stroke-width="6" opacity=".45" fill="none" stroke-linecap="round"/>
  </g>`;
}

/* Simple topic icons centered at 0,0 (approx 140x140). */
function icon(name, main = "#ffffff", accent = "#ffd15c") {
  const S = `stroke="${main}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"`;
  const SW = (w) => S.replace('stroke-width="7"', `stroke-width="${w}"`);
  switch (name) {
    case "sparkles":
      return `<path d="M-30 -48 Q-26 -18 0 -12 Q-26 -6 -30 24 Q-34 -6 -60 -12 Q-34 -18 -30 -48 Z" fill="${accent}" stroke="none"/>
        <path d="M30 -10 Q33 14 52 19 Q33 24 30 48 Q27 24 8 19 Q27 14 30 -10 Z" fill="${main}" stroke="none"/>
        <circle cx="-8" cy="44" r="8" fill="${accent}"/>`;
    case "network":
      return `<line x1="-42" y1="30" x2="-6" y2="-28" fill="none" ${S}/><line x1="-6" y1="-28" x2="44" y2="4" fill="none" ${S}/>
        <line x1="-6" y1="-28" x2="-10" y2="34" fill="none" ${S}/><line x1="-10" y1="34" x2="44" y2="4" fill="none" ${S}/>
        <circle cx="-42" cy="30" r="13" fill="${accent}"/><circle cx="-6" cy="-28" r="15" fill="${main}"/>
        <circle cx="44" cy="4" r="13" fill="${accent}"/><circle cx="-10" cy="34" r="11" fill="${main}"/>`;
    case "chat":
      return `<path d="M-52 -38 h104 a16 16 0 0 1 16 16 v54 a16 16 0 0 1 -16 16 h-58 l-26 24 v-24 h-20 a16 16 0 0 1 -16 -16 v-54 a16 16 0 0 1 16 -16 z" fill="none" ${S}/>
        <circle cx="-26" cy="2" r="7" fill="${main}"/><circle cx="0" cy="2" r="7" fill="${accent}"/><circle cx="26" cy="2" r="7" fill="${main}"/>`;
    case "book":
      return `<path d="M0 -38 Q-28 -54 -58 -46 V40 Q-28 32 0 48 Q28 32 58 40 V-46 Q28 -54 0 -38 Z" fill="${main}" fill-opacity=".16" ${S}/>
        <path d="M0 -38 V48" fill="none" ${S}/><path d="M-42 -24 Q-24 -28 -10 -20 M-42 -4 Q-24 -8 -10 0 M10 -20 Q24 -28 42 -24 M10 0 Q24 -8 42 -4" fill="none" ${SW(5)}/>
        <path d="M34 -68 L40 -54 L55 -52 L44 -42 L47 -27 L34 -34 L21 -27 L24 -42 L13 -52 L28 -54 Z" fill="${accent}" stroke="none"/>`;
    case "film":
      return `<rect x="-56" y="-34" width="112" height="76" rx="12" fill="none" ${S}/>
        <path d="M-56 -14 H56 M-34 -34 L-22 -14 M-4 -34 L8 -14 M26 -34 L38 -14" fill="none" ${S}/>
        <path d="M-6 4 L22 22 L-6 40 Z" fill="${accent}" stroke="none"/>
        <path d="M-58 -56 L52 -76 L58 -58 L-52 -38 Z" fill="${accent}" opacity=".9" stroke="none"/>`;
    case "brush":
      return `<path d="M-50 46 Q-38 8 -4 -18 L12 -2 Q-14 32 -50 46 Z" fill="${main}" fill-opacity=".2" ${S}/>
        <path d="M10 -4 L42 -56 Q56 -72 68 -58 Q74 -46 58 -32 L26 -12 Z" fill="${accent}" ${S}/>
        <path d="M-48 48 Q-64 36 -56 20 Q-40 26 -36 40 Z" fill="${accent}" stroke="none"/>`;
    case "poster":
      return `<rect x="-48" y="-58" width="96" height="116" rx="12" fill="${main}" fill-opacity=".14" ${S}/>
        <path d="M0 -28 L9 -8 L31 -5 L15 9 L19 31 L0 20 L-19 31 L-15 9 L-31 -5 L-9 -8 Z" fill="${accent}" stroke="none"/>
        <path d="M-28 44 H28" fill="none" ${SW(6)}/>`;
    case "note":
      return `<path d="M-18 34 V-42 L46 -56 V20" fill="none" ${SW(8)}/>
        <ellipse cx="-36" cy="38" rx="20" ry="15" fill="${accent}" transform="rotate(-14 -36 38)"/>
        <ellipse cx="28" cy="24" rx="20" ry="15" fill="${main}" transform="rotate(-14 28 24)"/>
        <path d="M-18 -16 L46 -30" fill="none" ${SW(6)}/>`;
    case "mic":
      return `<rect x="-24" y="-62" width="48" height="76" rx="24" fill="${main}" fill-opacity=".18" ${S}/>
        <path d="M-42 -8 Q-42 30 0 30 Q42 30 42 -8 M0 30 V54 M-24 54 H24" fill="none" ${S}/>`;
    case "puzzle":
      return `<path d="M-48 -44 h34 a14 14 0 0 1 28 0 h34 v34 a14 14 0 0 1 0 28 v34 h-34 a14 14 0 0 0 -28 0 h-34 v-34 a14 14 0 0 0 0 -28 z" fill="${main}" fill-opacity=".16" ${S}/>
        <circle cx="10" cy="12" r="9" fill="${accent}"/>`;
    case "dice":
      return `<rect x="-48" y="-48" width="96" height="96" rx="22" fill="${main}" fill-opacity=".16" ${S}/>
        <circle cx="-22" cy="-22" r="8" fill="${accent}"/><circle cx="22" cy="22" r="8" fill="${accent}"/>
        <circle cx="0" cy="0" r="8" fill="${main}"/><circle cx="22" cy="-22" r="8" fill="${main}"/><circle cx="-22" cy="22" r="8" fill="${main}"/>`;
    case "magnifier":
      return `<circle cx="-12" cy="-12" r="42" fill="${main}" fill-opacity=".14" ${SW(9)}/>
        <path d="M20 20 L56 56" fill="none" ${SW(12)}/>
        <path d="M-30 -12 L-16 2 L6 -24" fill="none" stroke="${accent}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`;
    case "warning":
      return `<path d="M0 -58 L58 48 H-58 Z" fill="${main}" fill-opacity=".16" ${SW(8)}/>
        <path d="M0 -22 V14" fill="none" stroke="${accent}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><circle cx="0" cy="32" r="7" fill="${accent}"/>`;
    case "image":
      return `<rect x="-58" y="-46" width="116" height="92" rx="16" fill="${main}" fill-opacity=".14" ${S}/>
        <circle cx="28" cy="-20" r="10" fill="${accent}"/>
        <path d="M-48 32 L-14 -6 L12 22 L26 10 L50 34" fill="none" ${S}/>`;
    case "video":
      return `<rect x="-58" y="-36" width="84" height="72" rx="14" fill="${main}" fill-opacity=".14" ${S}/>
        <path d="M26 -10 L58 -28 V28 L26 10 Z" fill="${accent}" ${S}/>
        <path d="M-44 44 L48 -48" stroke="#ff7a90" stroke-width="9" stroke-linecap="round"/>`;
    case "lock":
      return `<rect x="-42" y="-8" width="84" height="66" rx="16" fill="${main}" fill-opacity=".16" ${S}/>
        <path d="M-24 -8 V-26 A24 24 0 0 1 24 -26 V-8" fill="none" ${SW(8)}/>
        <circle cx="0" cy="22" r="9" fill="${accent}"/><path d="M0 30 V42" stroke="${accent}" stroke-width="7" stroke-linecap="round"/>`;
    case "heart":
      return `<path d="M0 48 C-64 6 -52 -44 -20 -44 C-6 -44 0 -32 0 -24 C0 -32 6 -44 20 -44 C52 -44 64 6 0 48 Z" fill="${main}" fill-opacity=".18" ${S}/>
        <path d="M-36 -22 Q-32 -34 -20 -34" fill="none" stroke="${accent}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
    case "pencil":
      return `<path d="M-46 46 L-34 12 L30 -52 L52 -30 L-12 34 Z" fill="${main}" fill-opacity=".16" ${S}/>
        <path d="M-34 12 L-12 34 M22 -44 L44 -22" fill="none" ${SW(6)}/><path d="M-46 46 L-40 30 L-30 40 Z" fill="${accent}"/>`;
    case "bulb":
      return `<path d="M0 -58 A38 38 0 0 1 22 -8 Q12 4 12 16 H-12 Q-12 4 -22 -8 A38 38 0 0 1 0 -58 Z" fill="${main}" fill-opacity=".16" ${S}/>
        <path d="M-12 28 H12 M-8 40 H8" fill="none" ${S}/><path d="M0 14 V-2" fill="none" stroke="${accent}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M-48 -46 L-58 -58 M48 -46 L58 -58 M0 -68 V-80" fill="none" stroke="${accent}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
    case "trophy":
      return `<path d="M-36 -50 H36 V-10 A36 36 0 0 1 -36 -10 Z" fill="${main}" fill-opacity=".18" ${S}/>
        <path d="M-36 -38 H-58 Q-58 -6 -36 -6 M36 -38 H58 Q58 -6 36 -6 M0 26 V48 M-26 50 H26" fill="none" ${S}/>
        <path d="M0 -34 L7 -20 L22 -18 L11 -7 L14 8 L0 0 L-14 8 L-11 -7 L-22 -18 L-7 -20 Z" fill="${accent}" stroke="none"/>`;
    case "play":
      return `<circle cx="0" cy="0" r="54" fill="${main}" fill-opacity=".16" ${S}/><path d="M-16 -26 L30 0 L-16 26 Z" fill="${accent}"/>`;
    case "home":
      return `<path d="M-52 0 L0 -48 L52 0 M-38 -8 V46 H38 V-8" fill="none" ${S}/><path d="M-10 46 V16 H10 V46" fill="none" ${S}/>`;
    default:
      return `<circle cx="0" cy="0" r="44" fill="${accent}"/>`;
  }
}

function cover({ num, pal, iconName, tilt = -5, wave = true, prop = "" }) {
  const p = PALETTES[pal % PALETTES.length];
  const W = 1280, H = 800;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  ${defs(p)}
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <circle cx="930" cy="400" r="420" fill="url(#glowA)"/>
  <circle cx="190" cy="120" r="300" fill="url(#glowB)"/>
  <circle cx="1180" cy="720" r="260" fill="url(#glowB)" opacity=".8"/>
  ${stars(num * 37 + 11, W, H, 30)}
  <!-- big soft rings -->
  <circle cx="930" cy="410" r="300" fill="none" stroke="#ffffff" stroke-opacity=".08" stroke-width="2"/>
  <circle cx="930" cy="410" r="360" fill="none" stroke="#ffffff" stroke-opacity=".05" stroke-width="2"/>
  <circle cx="930" cy="410" r="250" fill="${p.accent}" opacity=".07"/>
  <!-- ground platform -->
  <ellipse cx="930" cy="690" rx="330" ry="60" fill="#05061a" opacity=".35"/>
  <ellipse cx="930" cy="682" rx="270" ry="42" fill="${p.accent}" opacity=".16"/>
  <!-- icon glass card -->
  <g transform="translate(250,300) rotate(-6)">
    <rect x="-128" y="-128" width="256" height="256" rx="58" fill="url(#glass)" stroke="#ffffff" stroke-opacity=".3" stroke-width="3"/>
    <rect x="-104" y="-104" width="208" height="208" rx="46" fill="#0b0e2c" opacity=".45"/>
    <g transform="scale(1.38)">${icon(iconName, "#ffffff", p.accent)}</g>
  </g>
  <!-- floating mini bubbles -->
  <g opacity=".85">
    <circle cx="520" cy="130" r="26" fill="${p.accent}" opacity=".85"/>
    <circle cx="520" cy="130" r="11" fill="#0e1238" opacity=".55"/>
    <circle cx="610" cy="660" r="18" fill="#ffd15c" opacity=".9"/>
    <circle cx="120" cy="590" r="12" fill="#9ff7ef" opacity=".8"/>
    <circle cx="1090" cy="130" r="14" fill="#ffd15c" opacity=".8"/>
    <path d="M560 520 l10 22 l22 10 l-22 10 l-10 22 l-10 -22 l-22 -10 l22 -10 z" fill="#fff" opacity=".5"/>
  </g>
  ${prop}
  ${robo({ x: 900, y: 430, s: 1.58, tilt, wave })}
  </svg>`;
}

const EPISODES = [
  ["sparkles", 0, -4, true],
  ["network", 1, 4, false],
  ["chat", 2, -5, true],
  ["book", 3, 3, false],
  ["film", 0, -3, true],
  ["brush", 1, 4, true],
  ["poster", 2, -4, false],
  ["note", 3, 3, true],
  ["mic", 0, -4, true],
  ["puzzle", 1, 4, false],
  ["dice", 2, -3, true],
  ["magnifier", 3, 3, true],
  ["warning", 0, -4, false],
  ["image", 1, 4, true],
  ["video", 2, -4, false],
  ["lock", 3, 3, true],
  ["heart", 0, -4, true],
  ["pencil", 1, 4, false],
  ["bulb", 2, -3, true],
  ["trophy", 3, 4, true],
];

async function main() {
  for (let i = 0; i < EPISODES.length; i++) {
    const [iconName, pal, tilt, wave] = EPISODES[i];
    const svg = cover({ num: i + 1, pal, iconName, tilt, wave });
    const out = path.join(EP_DIR, `ep${String(i + 1).padStart(2, "0")}.webp`);
    await sharp(Buffer.from(svg)).webp({ quality: 82, effort: 5 }).toFile(out);
  }

  // Hero image (wide)
  const hp = { a: "#15103f", b: "#3a1e7a", c: "#0d3b6e", accent: "#27e0d0", glow: "#7b4dff" };
  const hero = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="760" viewBox="0 0 1280 760">
    ${defs(hp)}
    <rect width="1280" height="760" fill="url(#bg)"/>
    <circle cx="300" cy="420" r="420" fill="url(#glowA)"/>
    <circle cx="1080" cy="120" r="360" fill="url(#glowB)"/>
    <circle cx="1100" cy="690" r="260" fill="url(#glowA)" opacity=".7"/>
    ${stars(777, 1280, 760, 34)}
    <circle cx="300" cy="420" r="290" fill="none" stroke="#fff" stroke-opacity=".08" stroke-width="2"/>
    <circle cx="300" cy="420" r="350" fill="none" stroke="#fff" stroke-opacity=".05" stroke-width="2"/>
    <ellipse cx="300" cy="688" rx="260" ry="44" fill="#05061a" opacity=".4"/>
    <g transform="translate(1010,210) rotate(8)">
      <rect x="-70" y="-70" width="140" height="140" rx="34" fill="url(#glass)" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>
      <g transform="scale(.72)">${icon("book", "#fff", "#27e0d0")}</g>
    </g>
    <g transform="translate(1010,520) rotate(-7)">
      <rect x="-70" y="-70" width="140" height="140" rx="34" fill="url(#glass)" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>
      <g transform="scale(.72)">${icon("bulb", "#fff", "#ffd15c")}</g>
    </g>
    <g transform="translate(760,130) rotate(-5)">
      <rect x="-56" y="-56" width="112" height="112" rx="28" fill="url(#glass)" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>
      <g transform="scale(.58)">${icon("puzzle", "#fff", "#27e0d0")}</g>
    </g>
    <g transform="translate(1180,370) rotate(5)">
      <rect x="-50" y="-50" width="100" height="100" rx="26" fill="url(#glass)" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>
      <g transform="scale(.52)">${icon("heart", "#fff", "#ffd15c")}</g>
    </g>
    ${robo({ x: 300, y: 420, s: 1.72, tilt: -3, wave: true })}
  </svg>`;
  await sharp(Buffer.from(hero)).webp({ quality: 84, effort: 5 }).toFile(path.join(ASSETS, "robo-hero.webp"));

  // Transparent mascot for header/UI (512x560)
  const mascot = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" viewBox="0 0 640 640">
    ${defs(hp)}
    ${robo({ x: 320, y: 330, s: 1.5, tilt: -2, wave: true })}
  </svg>`;
  await sharp(Buffer.from(mascot)).webp({ quality: 86, effort: 5 }).toFile(path.join(ASSETS, "robo-mascot.webp"));

  // App icon full (1024)
  const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    ${defs(hp)}
    <defs>
      <radialGradient id="iconBg" cx=".5" cy=".35" r=".85">
        <stop offset="0" stop-color="#3b1f86"/><stop offset=".55" stop-color="#1b1446"/><stop offset="1" stop-color="#0d0b26"/>
      </radialGradient>
    </defs>
    <rect width="1024" height="1024" fill="url(#iconBg)"/>
    <circle cx="512" cy="480" r="430" fill="url(#glowA)" opacity=".8"/>
    ${stars(99, 1024, 1024, 26)}
    <circle cx="512" cy="500" r="360" fill="none" stroke="#27e0d0" stroke-opacity=".25" stroke-width="6"/>
    ${robo({ x: 512, y: 560, s: 2.15, tilt: -2, wave: true })}
  </svg>`;
  await sharp(Buffer.from(iconSvg)).png().toFile(path.join(ICON_DIR, "icon-1024.png"));
  for (const size of [512, 192]) {
    await sharp(Buffer.from(iconSvg)).resize(size, size).png().toFile(path.join(ICON_DIR, `icon-${size}.png`));
  }
  // Maskable icon with safe zone
  const maskable = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 1024 1024">
    ${defs(hp)}
    <defs><radialGradient id="iconBg2" cx=".5" cy=".35" r=".85"><stop offset="0" stop-color="#3b1f86"/><stop offset=".55" stop-color="#1b1446"/><stop offset="1" stop-color="#0d0b26"/></radialGradient></defs>
    <rect width="1024" height="1024" fill="url(#iconBg2)"/>
    <circle cx="512" cy="470" r="420" fill="url(#glowA)" opacity=".8"/>
    ${stars(101, 1024, 1024, 22)}
    ${robo({ x: 512, y: 520, s: 1.62, tilt: -2, wave: true })}
  </svg>`;
  await sharp(Buffer.from(maskable)).resize(512, 512).png().toFile(path.join(ICON_DIR, "icon-maskable-512.png"));

  // Android adaptive foreground (transparent, safe zone)
  const fg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    ${defs(hp)}
    ${robo({ x: 512, y: 540, s: 1.72, tilt: -2, wave: true })}
  </svg>`;
  await sharp(Buffer.from(fg)).png().toFile(path.join(ICON_DIR, "robo-foreground.png"));

  // Small transparent robot mark for UI
  const mark = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    ${defs(hp)}
    ${robo({ x: 256, y: 300, s: 1.22, tilt: -2, wave: true })}
  </svg>`;
  await sharp(Buffer.from(mark)).webp({ quality: 88, effort: 5 }).toFile(path.join(ASSETS, "robo-mark.webp"));

  // Small robot face for parents/lock screens
  console.log("art generated");
}
main().catch((err) => { console.error(err); process.exit(1); });
