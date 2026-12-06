/* ==========================================================================
   McFit Coach – 2D-Übungsgrafik-Engine (1 · Ausgangsposition | 2 · Endbewegung)
   Zeichnet für jede Übung ein klares 2-Phasen-Schaubild (Start/Dehnung -> Kontraktion)
   mit anatomischem Glieder-Männchen, Studio-Gerät und Bewegungsvektor.
   ========================================================================== */

function stickFigure({
  head,
  shoulder,
  elbow,
  hand,
  hip,
  knee,
  ankle,
  foot,
  accentColor = '#38bdf8',
  highlightSegment = 'torso'
}) {
  const isHi = (seg) => highlightSegment === seg || (Array.isArray(highlightSegment) && highlightSegment.includes(seg));
  const baseBody = '#e2e8f0';
  const limbCol = (seg) => (isHi(seg) ? accentColor : baseBody);
  const limbW = (seg) => (isHi(seg) ? 5.5 : 4.2);

  const footLine = foot
    ? `<line x1="${ankle[0]}" y1="${ankle[1]}" x2="${foot[0]}" y2="${foot[1]}" stroke="${baseBody}" stroke-width="4" stroke-linecap="round"/>`
    : `<line x1="${ankle[0]}" y1="${ankle[1]}" x2="${ankle[0] + 10}" y2="${ankle[1]}" stroke="${baseBody}" stroke-width="4" stroke-linecap="round"/>`;

  return `
    <!-- Unterschenkel & Fuß -->
    <line x1="${knee[0]}" y1="${knee[1]}" x2="${ankle[0]}" y2="${ankle[1]}" stroke="${limbCol('calves')}" stroke-width="${limbW('calves')}" stroke-linecap="round"/>
    ${footLine}
    <!-- Oberschenkel -->
    <line x1="${hip[0]}" y1="${hip[1]}" x2="${knee[0]}" y2="${knee[1]}" stroke="${limbCol('legs')}" stroke-width="${limbW('legs')}" stroke-linecap="round"/>
    <!-- Rumpf / Wirbelsäule -->
    <line x1="${hip[0]}" y1="${hip[1]}" x2="${shoulder[0]}" y2="${shoulder[1]}" stroke="${limbCol('torso')}" stroke-width="${limbW('torso') + 1}" stroke-linecap="round"/>
    <!-- Oberarm -->
    <line x1="${shoulder[0]}" y1="${shoulder[1]}" x2="${elbow[0]}" y2="${elbow[1]}" stroke="${limbCol('upperarm')}" stroke-width="${limbW('upperarm')}" stroke-linecap="round"/>
    <!-- Unterarm -->
    <line x1="${elbow[0]}" y1="${elbow[1]}" x2="${hand[0]}" y2="${hand[1]}" stroke="${limbCol('forearm')}" stroke-width="${limbW('forearm')}" stroke-linecap="round"/>
    <!-- Gelenkpunkte -->
    <circle cx="${hip[0]}" cy="${hip[1]}" r="3.8" fill="${isHi('hips') ? accentColor : '#94a3b8'}"/>
    <circle cx="${knee[0]}" cy="${knee[1]}" r="3.4" fill="#94a3b8"/>
    <circle cx="${shoulder[0]}" cy="${shoulder[1]}" r="4" fill="${isHi('shoulders') ? accentColor : '#94a3b8'}"/>
    <circle cx="${elbow[0]}" cy="${elbow[1]}" r="3.2" fill="#94a3b8"/>
    <!-- Kopf -->
    <circle cx="${head[0]}" cy="${head[1]}" r="9.5" fill="#1e293b" stroke="${baseBody}" stroke-width="3"/>
  `;
}

function barbellIcon(x, y, radius = 9) {
  return `
    <circle cx="${x}" cy="${y}" r="${radius}" fill="#1d4ed8" stroke="#93c5fd" stroke-width="2"/>
    <circle cx="${x}" cy="${y}" r="3" fill="#f8fafc"/>
  `;
}

function dumbbellIcon(x, y) {
  return `
    <rect x="${x - 8}" y="${y - 4}" width="16" height="8" rx="2" fill="#475569" stroke="#cbd5e1" stroke-width="1.5"/>
  `;
}

const POSE_LIBRARY = {
  squat: {
    startLabel: '1 · Unten (Tiefe Hocke)',
    endLabel: '2 · Oben (Aufrecht gestreckt)',
    drawStart: (col) => `
      <line x1="25" y1="152" x2="175" y2="152" stroke="#334155" stroke-width="3"/>
      <line x1="42" y1="35" x2="42" y2="152" stroke="#475569" stroke-width="4"/>
      ${stickFigure({
        head: [104, 66],
        shoulder: [96, 82],
        elbow: [82, 92],
        hand: [92, 80],
        hip: [68, 118],
        knee: [112, 118],
        ankle: [92, 150],
        accentColor: col,
        highlightSegment: ['legs', 'hips']
      })}
      ${barbellIcon(93, 80, 9)}
    `,
    drawEnd: (col) => `
      <line x1="25" y1="152" x2="175" y2="152" stroke="#334155" stroke-width="3"/>
      <line x1="42" y1="35" x2="42" y2="152" stroke="#475569" stroke-width="4"/>
      <path d="M138,118 L138,68" stroke="${col}" stroke-width="2" stroke-dasharray="3 2" marker-end="url(#arrow-end)"/>
      ${stickFigure({
        head: [100, 42],
        shoulder: [96, 58],
        elbow: [86, 72],
        hand: [94, 58],
        hip: [94, 98],
        knee: [98, 124],
        ankle: [94, 150],
        accentColor: col,
        highlightSegment: ['legs', 'hips']
      })}
      ${barbellIcon(93, 58, 9)}
    `
  },

  hack_squat: {
    startLabel: '1 · Unten am Rückenpolster',
    endLabel: '2 · Durchgedrückt am Schlitten',
    drawStart: (col) => `
      <line x1="45" y1="55" x2="95" y2="125" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      <line x1="110" y1="148" x2="158" y2="122" stroke="#64748b" stroke-width="5" stroke-linecap="round"/>
      ${stickFigure({
        head: [60, 56],
        shoulder: [68, 72],
        elbow: [80, 82],
        hand: [78, 68],
        hip: [88, 104],
        knee: [122, 92],
        ankle: [134, 132],
        foot: [145, 126],
        accentColor: col,
        highlightSegment: ['legs']
      })}
    `,
    drawEnd: (col) => `
      <line x1="35" y1="42" x2="85" y2="112" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      <line x1="110" y1="148" x2="158" y2="122" stroke="#64748b" stroke-width="5" stroke-linecap="round"/>
      ${stickFigure({
        head: [50, 42],
        shoulder: [58, 58],
        elbow: [70, 68],
        hand: [68, 55],
        hip: [82, 92],
        knee: [108, 112],
        ankle: [134, 132],
        foot: [145, 126],
        accentColor: col,
        highlightSegment: ['legs']
      })}
    `
  },

  leg_press: {
    startLabel: '1 · Schlitten tief gebeugt',
    endLabel: '2 · Beine auf 45° gestreckt',
    drawStart: (col) => `
      <polyline points="38,118 68,142 105,142" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      <line x1="108" y1="68" x2="138" y2="108" stroke="#64748b" stroke-width="6" stroke-linecap="round"/>
      ${stickFigure({
        head: [45, 96],
        shoulder: [54, 112],
        elbow: [66, 128],
        hand: [75, 136],
        hip: [72, 136],
        knee: [84, 96],
        ankle: [118, 90],
        foot: [126, 100],
        accentColor: col,
        highlightSegment: ['legs', 'hips']
      })}
    `,
    drawEnd: (col) => `
      <polyline points="38,118 68,142 105,142" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      <line x1="132" y1="52" x2="162" y2="92" stroke="#64748b" stroke-width="6" stroke-linecap="round"/>
      ${stickFigure({
        head: [45, 96],
        shoulder: [54, 112],
        elbow: [66, 128],
        hand: [75, 136],
        hip: [72, 136],
        knee: [108, 106],
        ankle: [142, 74],
        foot: [150, 84],
        accentColor: col,
        highlightSegment: ['legs', 'hips']
      })}
    `
  },

  bench_flat: {
    startLabel: '1 · Unten an der Brust',
    endLabel: '2 · Oben durchgedrückt',
    drawStart: (col) => `
      <line x1="25" y1="152" x2="175" y2="152" stroke="#334155" stroke-width="3"/>
      <line x1="38" y1="118" x2="128" y2="118" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      <line x1="55" y1="118" x2="55" y2="152" stroke="#475569" stroke-width="4"/>
      <line x1="115" y1="118" x2="115" y2="152" stroke="#475569" stroke-width="4"/>
      ${stickFigure({
        head: [48, 106],
        shoulder: [68, 108],
        elbow: [74, 128],
        hand: [76, 98],
        hip: [114, 110],
        knee: [142, 116],
        ankle: [144, 150],
        accentColor: col,
        highlightSegment: ['torso', 'upperarm']
      })}
      ${barbellIcon(76, 95, 9)}
    `,
    drawEnd: (col) => `
      <line x1="25" y1="152" x2="175" y2="152" stroke="#334155" stroke-width="3"/>
      <line x1="38" y1="118" x2="128" y2="118" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      <line x1="55" y1="118" x2="55" y2="152" stroke="#475569" stroke-width="4"/>
      <line x1="115" y1="118" x2="115" y2="152" stroke="#475569" stroke-width="4"/>
      <path d="M98,100 L98,64" stroke="${col}" stroke-width="2" stroke-dasharray="3 2" marker-end="url(#arrow-end)"/>
      ${stickFigure({
        head: [48, 106],
        shoulder: [68, 108],
        elbow: [69, 84],
        hand: [70, 60],
        hip: [114, 110],
        knee: [142, 116],
        ankle: [144, 150],
        accentColor: col,
        highlightSegment: ['torso', 'upperarm', 'forearm']
      })}
      ${barbellIcon(70, 56, 9)}
    `
  },

  bench_incline: {
    startLabel: '1 · Tief an oberer Brust (30°)',
    endLabel: '2 · Senkrecht ausgedrückt',
    drawStart: (col) => `
      <line x1="25" y1="152" x2="175" y2="152" stroke="#334155" stroke-width="3"/>
      <polyline points="44,86 104,126 128,120" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      ${stickFigure({
        head: [54, 76],
        shoulder: [68, 92],
        elbow: [72, 116],
        hand: [74, 86],
        hip: [104, 120],
        knee: [136, 118],
        ankle: [142, 150],
        accentColor: col,
        highlightSegment: ['torso', 'shoulders']
      })}
      ${dumbbellIcon(74, 83)}
    `,
    drawEnd: (col) => `
      <line x1="25" y1="152" x2="175" y2="152" stroke="#334155" stroke-width="3"/>
      <polyline points="44,86 104,126 128,120" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      ${stickFigure({
        head: [54, 76],
        shoulder: [68, 92],
        elbow: [69, 68],
        hand: [70, 44],
        hip: [104, 120],
        knee: [136, 118],
        ankle: [142, 150],
        accentColor: col,
        highlightSegment: ['torso', 'shoulders', 'upperarm']
      })}
      ${dumbbellIcon(70, 41)}
    `
  },

  chest_press: {
    startLabel: '1 · Griffe auf Brusthöhe',
    endLabel: '2 · Nach vorne ausgedrückt',
    drawStart: (col) => `
      <polyline points="56,54 56,120 92,120" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      ${stickFigure({
        head: [68, 56],
        shoulder: [68, 76],
        elbow: [54, 88],
        hand: [82, 82],
        hip: [68, 114],
        knee: [104, 116],
        ankle: [108, 150],
        accentColor: col,
        highlightSegment: ['torso', 'upperarm']
      })}
    `,
    drawEnd: (col) => `
      <polyline points="56,54 56,120 92,120" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      <path d="M88,66 L128,66" stroke="${col}" stroke-width="2" stroke-dasharray="3 2" marker-end="url(#arrow-end)"/>
      ${stickFigure({
        head: [68, 56],
        shoulder: [68, 76],
        elbow: [98, 78],
        hand: [128, 78],
        hip: [68, 114],
        knee: [104, 116],
        ankle: [108, 150],
        accentColor: col,
        highlightSegment: ['torso', 'upperarm', 'forearm']
      })}
    `
  },

  shoulder_press: {
    startLabel: '1 · Auf Kinnhöhe (75° Bank)',
    endLabel: '2 · Über Kopf gestreckt',
    drawStart: (col) => `
      <polyline points="58,64 68,122 102,122" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      ${stickFigure({
        head: [72, 62],
        shoulder: [74, 80],
        elbow: [80, 102],
        hand: [84, 74],
        hip: [76, 116],
        knee: [110, 118],
        ankle: [114, 150],
        accentColor: col,
        highlightSegment: ['shoulders', 'upperarm']
      })}
      ${dumbbellIcon(84, 70)}
    `,
    drawEnd: (col) => `
      <polyline points="58,64 68,122 102,122" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      ${stickFigure({
        head: [72, 62],
        shoulder: [74, 80],
        elbow: [76, 54],
        hand: [78, 28],
        hip: [76, 116],
        knee: [110, 118],
        ankle: [114, 150],
        accentColor: col,
        highlightSegment: ['shoulders', 'upperarm']
      })}
      ${dumbbellIcon(78, 25)}
    `
  },

  lat_pulldown: {
    startLabel: '1 · Oben voller Lat-Stretch',
    endLabel: '2 · Unten am Brustbein',
    drawStart: (col) => `
      <line x1="126" y1="20" x2="126" y2="152" stroke="#475569" stroke-width="5"/>
      <line x1="88" y1="22" x2="126" y2="22" stroke="#475569" stroke-width="5"/>
      <line x1="88" y1="22" x2="88" y2="38" stroke="#38bdf8" stroke-width="2"/>
      <line x1="66" y1="122" x2="106" y2="122" stroke="#475569" stroke-width="5"/>
      ${stickFigure({
        head: [82, 68],
        shoulder: [82, 84],
        elbow: [85, 60],
        hand: [88, 38],
        hip: [82, 116],
        knee: [110, 116],
        ankle: [110, 150],
        accentColor: col,
        highlightSegment: ['torso']
      })}
    `,
    drawEnd: (col) => `
      <line x1="126" y1="20" x2="126" y2="152" stroke="#475569" stroke-width="5"/>
      <line x1="88" y1="22" x2="126" y2="22" stroke="#475569" stroke-width="5"/>
      <line x1="88" y1="22" x2="88" y2="78" stroke="#38bdf8" stroke-width="2"/>
      <line x1="66" y1="122" x2="106" y2="122" stroke="#475569" stroke-width="5"/>
      ${stickFigure({
        head: [76, 68],
        shoulder: [78, 84],
        elbow: [74, 106],
        hand: [88, 80],
        hip: [82, 116],
        knee: [110, 116],
        ankle: [110, 150],
        accentColor: col,
        highlightSegment: ['torso', 'upperarm']
      })}
    `
  },

  row_seated: {
    startLabel: '1 · Schulterblätter gedehnt',
    endLabel: '2 · Ellbogen eng am Rumpf',
    drawStart: (col) => `
      <line x1="146" y1="35" x2="146" y2="152" stroke="#475569" stroke-width="5"/>
      <line x1="112" y1="94" x2="146" y2="94" stroke="#38bdf8" stroke-width="2"/>
      <line x1="48" y1="124" x2="146" y2="124" stroke="#475569" stroke-width="4"/>
      ${stickFigure({
        head: [66, 64],
        shoulder: [66, 82],
        elbow: [90, 88],
        hand: [112, 94],
        hip: [62, 118],
        knee: [104, 114],
        ankle: [140, 120],
        accentColor: col,
        highlightSegment: ['torso']
      })}
    `,
    drawEnd: (col) => `
      <line x1="146" y1="35" x2="146" y2="152" stroke="#475569" stroke-width="5"/>
      <line x1="74" y1="98" x2="146" y2="94" stroke="#38bdf8" stroke-width="2"/>
      <line x1="48" y1="124" x2="146" y2="124" stroke="#475569" stroke-width="4"/>
      ${stickFigure({
        head: [58, 64],
        shoulder: [60, 82],
        elbow: [48, 102],
        hand: [74, 98],
        hip: [62, 118],
        knee: [104, 114],
        ankle: [140, 120],
        accentColor: col,
        highlightSegment: ['torso', 'upperarm']
      })}
    `
  },

  row_bent: {
    startLabel: '1 · Arm unten ausgehängt',
    endLabel: '2 · Zur Hüfte gezogen',
    drawStart: (col) => `
      <line x1="78" y1="122" x2="142" y2="122" stroke="#475569" stroke-width="5"/>
      ${stickFigure({
        head: [122, 74],
        shoulder: [106, 82],
        elbow: [106, 108],
        hand: [106, 134],
        hip: [66, 90],
        knee: [68, 122],
        ankle: [64, 150],
        accentColor: col,
        highlightSegment: ['torso']
      })}
      ${dumbbellIcon(106, 138)}
    `,
    drawEnd: (col) => `
      <line x1="78" y1="122" x2="142" y2="122" stroke="#475569" stroke-width="5"/>
      ${stickFigure({
        head: [122, 74],
        shoulder: [106, 82],
        elbow: [82, 68],
        hand: [88, 96],
        hip: [66, 90],
        knee: [68, 122],
        ankle: [64, 150],
        accentColor: col,
        highlightSegment: ['torso', 'upperarm']
      })}
      ${dumbbellIcon(88, 100)}
    `
  },

  hinge_rdl: {
    startLabel: '1 · Hüfte weit hinten (Stretch)',
    endLabel: '2 · Aufrecht gestreckt',
    drawStart: (col) => `
      <line x1="25" y1="152" x2="175" y2="152" stroke="#334155" stroke-width="3"/>
      ${stickFigure({
        head: [126, 74],
        shoulder: [110, 82],
        elbow: [108, 106],
        hand: [106, 128],
        hip: [62, 92],
        knee: [82, 122],
        ankle: [86, 150],
        accentColor: col,
        highlightSegment: ['legs', 'hips', 'torso']
      })}
      ${barbellIcon(106, 132, 10)}
    `,
    drawEnd: (col) => `
      <line x1="25" y1="152" x2="175" y2="152" stroke="#334155" stroke-width="3"/>
      <path d="M68,84 Q80,62 92,62" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="3 2"/>
      ${stickFigure({
        head: [96, 42],
        shoulder: [94, 58],
        elbow: [94, 80],
        hand: [96, 102],
        hip: [92, 96],
        knee: [94, 124],
        ankle: [92, 150],
        accentColor: col,
        highlightSegment: ['hips', 'legs']
      })}
      ${barbellIcon(98, 104, 10)}
    `
  },

  hip_thrust: {
    startLabel: '1 · Becken abgesenkt',
    endLabel: '2 · Volle Hüftstreckung (Brücke)',
    drawStart: (col) => `
      <rect x="30" y="108" width="32" height="44" rx="4" fill="#334155"/>
      <line x1="25" y1="152" x2="175" y2="152" stroke="#334155" stroke-width="3"/>
      ${stickFigure({
        head: [48, 92],
        shoulder: [58, 108],
        elbow: [74, 120],
        hand: [88, 128],
        hip: [90, 134],
        knee: [124, 108],
        ankle: [130, 150],
        accentColor: col,
        highlightSegment: ['hips', 'legs']
      })}
      ${barbellIcon(90, 126, 8)}
    `,
    drawEnd: (col) => `
      <rect x="30" y="108" width="32" height="44" rx="4" fill="#334155"/>
      <line x1="25" y1="152" x2="175" y2="152" stroke="#334155" stroke-width="3"/>
      ${stickFigure({
        head: [50, 96],
        shoulder: [60, 108],
        elbow: [78, 108],
        hand: [94, 106],
        hip: [96, 108],
        knee: [132, 108],
        ankle: [132, 150],
        accentColor: col,
        highlightSegment: ['hips', 'legs']
      })}
      ${barbellIcon(96, 100, 8)}
    `
  },

  leg_curl_seated: {
    startLabel: '1 · Beine vorne gestreckt',
    endLabel: '2 · Fersen unter Sitz gezogen',
    drawStart: (col) => `
      <polyline points="56,62 56,118 96,118" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      ${stickFigure({
        head: [68, 60],
        shoulder: [68, 78],
        elbow: [76, 98],
        hand: [92, 108],
        hip: [68, 112],
        knee: [104, 112],
        ankle: [144, 110],
        accentColor: col,
        highlightSegment: ['legs', 'calves']
      })}
      <circle cx="142" cy="116" r="5" fill="#f59e0b"/>
    `,
    drawEnd: (col) => `
      <polyline points="56,62 56,118 96,118" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      ${stickFigure({
        head: [68, 60],
        shoulder: [68, 78],
        elbow: [76, 98],
        hand: [92, 108],
        hip: [68, 112],
        knee: [104, 112],
        ankle: [92, 146],
        accentColor: col,
        highlightSegment: ['legs', 'calves']
      })}
      <circle cx="88" cy="144" r="5" fill="#22c55e"/>
    `
  },

  leg_curl_lying: {
    startLabel: '1 · Beine gestreckt liegend',
    endLabel: '2 · Fersen zum Gesäß gebeugt',
    drawStart: (col) => `
      <polyline points="42,118 88,110 132,120" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      ${stickFigure({
        head: [44, 104],
        shoulder: [60, 106],
        elbow: [52, 124],
        hand: [40, 124],
        hip: [92, 104],
        knee: [124, 112],
        ankle: [156, 120],
        accentColor: col,
        highlightSegment: ['legs', 'calves']
      })}
    `,
    drawEnd: (col) => `
      <polyline points="42,118 88,110 132,120" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      ${stickFigure({
        head: [44, 104],
        shoulder: [60, 106],
        elbow: [52, 124],
        hand: [40, 124],
        hip: [92, 104],
        knee: [124, 112],
        ankle: [110, 80],
        accentColor: col,
        highlightSegment: ['legs', 'calves']
      })}
    `
  },

  leg_extension: {
    startLabel: '1 · Knie tief gebeugt',
    endLabel: '2 · Beine voll durchgestreckt',
    drawStart: (col) => `
      <polyline points="54,62 62,118 102,118" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      ${stickFigure({
        head: [66, 60],
        shoulder: [68, 78],
        elbow: [68, 100],
        hand: [76, 116],
        hip: [70, 112],
        knee: [106, 112],
        ankle: [100, 148],
        accentColor: col,
        highlightSegment: ['legs']
      })}
      <circle cx="105" cy="142" r="5" fill="#38bdf8"/>
    `,
    drawEnd: (col) => `
      <polyline points="54,62 62,118 102,118" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      ${stickFigure({
        head: [66, 60],
        shoulder: [68, 78],
        elbow: [68, 100],
        hand: [76, 116],
        hip: [70, 112],
        knee: [106, 112],
        ankle: [148, 108],
        accentColor: col,
        highlightSegment: ['legs']
      })}
      <circle cx="144" cy="103" r="5" fill="#22c55e"/>
    `
  },

  split_squat: {
    startLabel: '1 · Tiefer Einbein-Ausfallschritt',
    endLabel: '2 · Vorderes Bein gestreckt',
    drawStart: (col) => `
      <rect x="34" y="120" width="28" height="32" rx="3" fill="#475569"/>
      <line x1="25" y1="152" x2="175" y2="152" stroke="#334155" stroke-width="3"/>
      <line x1="88" y1="112" x2="52" y2="122" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/>
      ${stickFigure({
        head: [102, 62],
        shoulder: [96, 78],
        elbow: [94, 100],
        hand: [96, 120],
        hip: [88, 112],
        knee: [122, 116],
        ankle: [116, 150],
        accentColor: col,
        highlightSegment: ['legs', 'hips']
      })}
      ${dumbbellIcon(96, 124)}
    `,
    drawEnd: (col) => `
      <rect x="34" y="120" width="28" height="32" rx="3" fill="#475569"/>
      <line x1="25" y1="152" x2="175" y2="152" stroke="#334155" stroke-width="3"/>
      <line x1="98" y1="94" x2="52" y2="120" stroke="#94a3b8" stroke-width="4" stroke-linecap="round"/>
      ${stickFigure({
        head: [104, 44],
        shoulder: [102, 60],
        elbow: [102, 82],
        hand: [102, 104],
        hip: [98, 94],
        knee: [110, 122],
        ankle: [116, 150],
        accentColor: col,
        highlightSegment: ['legs', 'hips']
      })}
      ${dumbbellIcon(102, 108)}
    `
  },

  lateral_raise: {
    startLabel: '1 · Arme tief neben Körper',
    endLabel: '2 · Bis Schulterhöhe gehoben',
    drawStart: (col) => `
      <line x1="50" y1="152" x2="150" y2="152" stroke="#334155" stroke-width="3"/>
      <line x1="100" y1="62" x2="84" y2="104" stroke="${col}" stroke-width="4.5" stroke-linecap="round"/>
      ${dumbbellIcon(82, 108)}
      ${stickFigure({
        head: [100, 44],
        shoulder: [100, 62],
        elbow: [112, 84],
        hand: [116, 104],
        hip: [100, 98],
        knee: [100, 124],
        ankle: [100, 150],
        accentColor: col,
        highlightSegment: ['shoulders', 'upperarm']
      })}
      ${dumbbellIcon(118, 108)}
    `,
    drawEnd: (col) => `
      <line x1="50" y1="152" x2="150" y2="152" stroke="#334155" stroke-width="3"/>
      <line x1="100" y1="62" x2="54" y2="64" stroke="${col}" stroke-width="5" stroke-linecap="round"/>
      ${dumbbellIcon(50, 64)}
      ${stickFigure({
        head: [100, 44],
        shoulder: [100, 62],
        elbow: [124, 63],
        hand: [146, 64],
        hip: [100, 98],
        knee: [100, 124],
        ankle: [100, 150],
        accentColor: col,
        highlightSegment: ['shoulders', 'upperarm', 'forearm']
      })}
      ${dumbbellIcon(150, 64)}
    `
  },

  face_pull: {
    startLabel: '1 · Arme zum hohen Seil gestreckt',
    endLabel: '2 · Neben Ohren außenrotiert',
    drawStart: (col) => `
      <line x1="152" y1="30" x2="152" y2="152" stroke="#475569" stroke-width="5"/>
      <line x1="118" y1="64" x2="152" y2="54" stroke="#38bdf8" stroke-width="2"/>
      ${stickFigure({
        head: [76, 48],
        shoulder: [76, 66],
        elbow: [98, 66],
        hand: [118, 64],
        hip: [74, 102],
        knee: [78, 126],
        ankle: [74, 150],
        accentColor: col,
        highlightSegment: ['shoulders']
      })}
    `,
    drawEnd: (col) => `
      <line x1="152" y1="30" x2="152" y2="152" stroke="#475569" stroke-width="5"/>
      <line x1="72" y1="50" x2="152" y2="54" stroke="#38bdf8" stroke-width="2"/>
      ${stickFigure({
        head: [72, 48],
        shoulder: [72, 66],
        elbow: [58, 68],
        hand: [72, 50],
        hip: [74, 102],
        knee: [78, 126],
        ankle: [74, 150],
        accentColor: col,
        highlightSegment: ['shoulders', 'upperarm']
      })}
    `
  },

  curl_standing: {
    startLabel: '1 · Arm unten voll gestreckt',
    endLabel: '2 · Unterarm hochgebeugt',
    drawStart: (col) => `
      <line x1="142" y1="35" x2="142" y2="152" stroke="#475569" stroke-width="5"/>
      <line x1="98" y1="108" x2="142" y2="144" stroke="#38bdf8" stroke-width="2"/>
      ${stickFigure({
        head: [84, 44],
        shoulder: [84, 62],
        elbow: [86, 86],
        hand: [98, 108],
        hip: [82, 98],
        knee: [84, 124],
        ankle: [82, 150],
        accentColor: col,
        highlightSegment: ['upperarm']
      })}
    `,
    drawEnd: (col) => `
      <line x1="142" y1="35" x2="142" y2="152" stroke="#475569" stroke-width="5"/>
      <line x1="98" y1="64" x2="142" y2="144" stroke="#38bdf8" stroke-width="2"/>
      ${stickFigure({
        head: [84, 44],
        shoulder: [84, 62],
        elbow: [86, 86],
        hand: [98, 64],
        hip: [82, 98],
        knee: [84, 124],
        ankle: [82, 150],
        accentColor: col,
        highlightSegment: ['upperarm', 'forearm']
      })}
    `
  },

  curl_incline: {
    startLabel: '1 · Arme hängen hinter Rumpf',
    endLabel: '2 · Nach oben gecurlt',
    drawStart: (col) => `
      <polyline points="52,72 94,118 122,116" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      ${stickFigure({
        head: [60, 62],
        shoulder: [70, 78],
        elbow: [66, 104],
        hand: [66, 130],
        hip: [94, 112],
        knee: [128, 114],
        ankle: [134, 150],
        accentColor: col,
        highlightSegment: ['upperarm']
      })}
      ${dumbbellIcon(66, 134)}
    `,
    drawEnd: (col) => `
      <polyline points="52,72 94,118 122,116" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
      ${stickFigure({
        head: [60, 62],
        shoulder: [70, 78],
        elbow: [68, 104],
        hand: [88, 80],
        hip: [94, 112],
        knee: [128, 114],
        ankle: [134, 150],
        accentColor: col,
        highlightSegment: ['upperarm', 'forearm']
      })}
      ${dumbbellIcon(90, 76)}
    `
  },

  triceps_overhead: {
    startLabel: '1 · Seil tief hinter dem Kopf',
    endLabel: '2 · Über Kopf durchgestreckt',
    drawStart: (col) => `
      <line x1="42" y1="35" x2="42" y2="152" stroke="#475569" stroke-width="5"/>
      <line x1="42" y1="138" x2="80" y2="62" stroke="#38bdf8" stroke-width="2"/>
      ${stickFigure({
        head: [96, 52],
        shoulder: [94, 68],
        elbow: [102, 44],
        hand: [80, 62],
        hip: [90, 102],
        knee: [98, 126],
        ankle: [92, 150],
        accentColor: col,
        highlightSegment: ['upperarm']
      })}
    `,
    drawEnd: (col) => `
      <line x1="42" y1="35" x2="42" y2="152" stroke="#475569" stroke-width="5"/>
      <line x1="42" y1="138" x2="122" y2="28" stroke="#38bdf8" stroke-width="2"/>
      ${stickFigure({
        head: [96, 52],
        shoulder: [94, 68],
        elbow: [104, 46],
        hand: [122, 28],
        hip: [90, 102],
        knee: [98, 126],
        ankle: [92, 150],
        accentColor: col,
        highlightSegment: ['upperarm', 'forearm']
      })}
    `
  },

  triceps_pushdown: {
    startLabel: '1 · Unterarm oben gebeugt',
    endLabel: '2 · Nach unten durchgedrückt',
    drawStart: (col) => `
      <line x1="142" y1="25" x2="142" y2="152" stroke="#475569" stroke-width="5"/>
      <line x1="106" y1="70" x2="142" y2="30" stroke="#38bdf8" stroke-width="2"/>
      ${stickFigure({
        head: [86, 44],
        shoulder: [84, 62],
        elbow: [86, 86],
        hand: [106, 70],
        hip: [80, 98],
        knee: [84, 124],
        ankle: [82, 150],
        accentColor: col,
        highlightSegment: ['upperarm']
      })}
    `,
    drawEnd: (col) => `
      <line x1="142" y1="25" x2="142" y2="152" stroke="#475569" stroke-width="5"/>
      <line x1="92" y1="112" x2="142" y2="30" stroke="#38bdf8" stroke-width="2"/>
      ${stickFigure({
        head: [86, 44],
        shoulder: [84, 62],
        elbow: [86, 86],
        hand: [92, 112],
        hip: [80, 98],
        knee: [84, 124],
        ankle: [82, 150],
        accentColor: col,
        highlightSegment: ['upperarm', 'forearm']
      })}
    `
  },

  calf_raise: {
    startLabel: '1 · Ferse tief abgesenkt',
    endLabel: '2 · Hoch auf Zehenballen',
    drawStart: (col) => `
      <rect x="88" y="140" width="32" height="12" rx="2" fill="#475569"/>
      ${stickFigure({
        head: [96, 44],
        shoulder: [96, 62],
        elbow: [96, 84],
        hand: [98, 102],
        hip: [96, 98],
        knee: [96, 124],
        ankle: [88, 148],
        foot: [108, 140],
        accentColor: col,
        highlightSegment: ['calves']
      })}
    `,
    drawEnd: (col) => `
      <rect x="88" y="140" width="32" height="12" rx="2" fill="#475569"/>
      ${stickFigure({
        head: [98, 34],
        shoulder: [98, 52],
        elbow: [98, 74],
        hand: [100, 92],
        hip: [98, 88],
        knee: [98, 114],
        ankle: [100, 132],
        foot: [108, 140],
        accentColor: col,
        highlightSegment: ['calves']
      })}
    `
  },

  core_crunch: {
    startLabel: '1 · Bauchdecke lang gestreckt',
    endLabel: '2 · Wirbelsäule aktiv eingerollt',
    drawStart: (col) => `
      <line x1="42" y1="25" x2="42" y2="152" stroke="#475569" stroke-width="5"/>
      <line x1="42" y1="32" x2="90" y2="66" stroke="#38bdf8" stroke-width="2"/>
      <line x1="25" y1="152" x2="165" y2="152" stroke="#334155" stroke-width="3"/>
      ${stickFigure({
        head: [94, 62],
        shoulder: [96, 78],
        elbow: [84, 74],
        hand: [90, 64],
        hip: [102, 116],
        knee: [102, 150],
        ankle: [134, 150],
        accentColor: col,
        highlightSegment: ['torso']
      })}
    `,
    drawEnd: (col) => `
      <line x1="42" y1="25" x2="42" y2="152" stroke="#475569" stroke-width="5"/>
      <line x1="42" y1="32" x2="72" y2="98" stroke="#38bdf8" stroke-width="2"/>
      <line x1="25" y1="152" x2="165" y2="152" stroke="#334155" stroke-width="3"/>
      ${stickFigure({
        head: [70, 96],
        shoulder: [78, 102],
        elbow: [66, 108],
        hand: [72, 98],
        hip: [106, 116],
        knee: [102, 150],
        ankle: [134, 150],
        accentColor: col,
        highlightSegment: ['torso']
      })}
    `
  }
};

export function inferPoseKey(ex) {
  if (ex.pose && POSE_LIBRARY[ex.pose]) return ex.pose;
  const id = (ex.id || '').toLowerCase();
  if (id.includes('hack')) return 'hack_squat';
  if (id.includes('press_45') || id.includes('leg_press')) return 'leg_press';
  if (id.includes('split')) return 'split_squat';
  if (id.includes('squat')) return 'squat';
  if (id.includes('incline') && id.includes('curl')) return 'curl_incline';
  if (id.includes('incline')) return 'bench_incline';
  if (id.includes('chest_press') || id.includes('fly')) return 'chest_press';
  if (id.includes('bench') || id.includes('dip')) return 'bench_flat';
  if (id.includes('shoulder_press') || id.includes('ohp')) return 'shoulder_press';
  if (id.includes('pulldown') || id.includes('pullup')) return 'lat_pulldown';
  if (id.includes('db_row')) return 'row_bent';
  if (id.includes('row')) return 'row_seated';
  if (id.includes('thrust')) return 'hip_thrust';
  if (id.includes('rdl') || id.includes('deadlift') || id.includes('back_ext')) return 'hinge_rdl';
  if (id.includes('curl_lying')) return 'leg_curl_lying';
  if (id.includes('leg_curl')) return 'leg_curl_seated';
  if (id.includes('leg_ext')) return 'leg_extension';
  if (id.includes('face_pull') || id.includes('reverse') || id.includes('rear')) return 'face_pull';
  if (id.includes('lateral')) return 'lateral_raise';
  if (id.includes('oh_triceps') || id.includes('overhead_triceps')) return 'triceps_overhead';
  if (id.includes('triceps')) return 'triceps_pushdown';
  if (id.includes('curl')) return 'curl_standing';
  if (id.includes('calf')) return 'calf_raise';
  if (id.includes('crunch') || id.includes('ab') || id.includes('core')) return 'core_crunch';
  return 'squat';
}

export function renderExercise2DIllustration(ex) {
  const key = inferPoseKey(ex);
  const tmpl = POSE_LIBRARY[key] || POSE_LIBRARY.squat;

  return `
    <svg viewBox="0 0 436 184" class="ex-2d-svg" role="img" aria-label="2D-Bewegungsablauf für ${ex.name}: Startposition links und Endposition rechts">
      <title>2D-Übungsausführung ${ex.name}: ${tmpl.startLabel} zu ${tmpl.endLabel}</title>
      <defs>
        <marker id="arrow-end" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="#22c55e"/>
        </marker>
      </defs>

      <!-- Linkes Panel: 1. Start / Dehnung -->
      <rect x="4" y="4" width="198" height="176" rx="12" fill="#0b1220" stroke="#263449"/>
      <text x="103" y="21" text-anchor="middle" fill="#38bdf8" font-size="10.5" font-weight="800">${tmpl.startLabel}</text>
      <g transform="translate(3, 6)">
        ${tmpl.drawStart('#38bdf8')}
      </g>

      <!-- Übergangs-Pfeil in der Mitte -->
      <circle cx="218" cy="92" r="12" fill="#172133" stroke="#3b4f6e"/>
      <text x="218" y="96" text-anchor="middle" fill="#22c55e" font-size="13" font-weight="900">→</text>

      <!-- Rechtes Panel: 2. Ende / Kontraktion -->
      <rect x="234" y="4" width="198" height="176" rx="12" fill="#0b1220" stroke="#22c55e" stroke-opacity="0.45"/>
      <text x="333" y="21" text-anchor="middle" fill="#4ade80" font-size="10.5" font-weight="800">${tmpl.endLabel}</text>
      <g transform="translate(233, 6)">
        ${tmpl.drawEnd('#22c55e')}
      </g>
    </svg>
  `;
}

export const POSE_OPTIONS = [
  ['squat', 'Kniebeuge / Squat'],
  ['hack_squat', 'Hackenschmidt'],
  ['leg_press', 'Beinpresse'],
  ['split_squat', 'Ausfallschritt / Split Squat'],
  ['hinge_rdl', 'Kreuzheben / RDL'],
  ['hip_thrust', 'Hip Thrust'],
  ['leg_curl_seated', 'Beinbeuger sitzend'],
  ['leg_curl_lying', 'Beinbeuger liegend'],
  ['leg_extension', 'Beinstrecker'],
  ['bench_flat', 'Flachbankdrücken'],
  ['bench_incline', 'Schrägbankdrücken'],
  ['chest_press', 'Brustpresse / Butterfly'],
  ['shoulder_press', 'Schulterdrücken'],
  ['lat_pulldown', 'Latzug / Klimmzug'],
  ['row_seated', 'Rudern sitzend'],
  ['row_bent', 'Rudern vorgebeugt / KH'],
  ['lateral_raise', 'Seitheben'],
  ['face_pull', 'Face Pulls / Reverse Flys'],
  ['curl_standing', 'Bizeps-Curls stehend'],
  ['curl_incline', 'Schrägbank-Curls'],
  ['triceps_overhead', 'Überkopf-Trizeps'],
  ['triceps_pushdown', 'Trizepsdrücken unten'],
  ['calf_raise', 'Wadenheben'],
  ['core_crunch', 'Bauch / Kabel-Crunch']
];
