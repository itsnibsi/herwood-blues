/**
 * Scene rendering for areas - ported from original monolithic code.
 * All SVG builders are pure.
 */

export function buildSceneSVG(key: string): string {
  const common = 'viewBox="0 0 600 230" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg"';
  if (key === "duo") {
    return '<svg ' + common + '>' +
      '<rect width="600" height="230" fill="#3a3d44"/>' +
      '<rect y="150" width="600" height="80" fill="#2b2d32"/>' +
      '<rect x="40" y="40" width="240" height="115" fill="#4a4d55"/>' +
      '<rect x="40" y="40" width="240" height="10" fill="#22957a"/>' +
      '<text x="52" y="35" fill="#e4e2d8" font-family="Oswald, sans-serif" font-size="20" letter-spacing="2">DUO</text>' +
      genWindows(52, 60, 220, 70, 26, 18, 5, 4) +
      '<line x1="0" y1="188" x2="600" y2="188" stroke="#6b6e76" stroke-width="3"/>' +
      '<line x1="0" y1="196" x2="600" y2="196" stroke="#6b6e76" stroke-width="3"/>' +
      '<g class="tram-move"><rect x="330" y="150" width="120" height="34" rx="4" fill="#22957a"/>' +
      '<rect x="342" y="158" width="26" height="16" fill="#dfeee9"/><rect x="378" y="158" width="26" height="16" fill="#dfeee9"/><rect x="414" y="158" width="26" height="16" fill="#dfeee9"/>' +
      '<circle cx="350" cy="186" r="6" fill="#1b1c20"/><circle cx="430" cy="186" r="6" fill="#1b1c20"/></g>' +
      '<rect x="20" y="176" width="26" height="30" rx="3" fill="#585b62"/><rect x="20" y="176" width="26" height="6" fill="#3d3f44"/>' +
      benchSVG(470, 182) +
      birchSVG(505, 60, 0.85) +
      '</svg>';
  }
  if (key === "juoppopenkit") {
    return '<svg ' + common + '>' +
      '<rect width="600" height="230" fill="#41444b"/>' +
      '<rect y="148" width="600" height="82" fill="#2b2d32"/>' +
      '<rect x="30" y="52" width="190" height="96" fill="#54575f"/>' +
      '<rect x="30" y="52" width="190" height="8" fill="#166857"/>' +
      genWindows(44, 68, 160, 54, 22, 16, 5, 2) +
      benchSVG(260, 178) + benchSVG(390, 188) +
      '<rect x="92" y="178" width="18" height="26" rx="3" fill="#77756f"/><rect x="96" y="172" width="10" height="8" fill="#d9a441"/>' +
      '<circle cx="345" cy="198" r="4" fill="#d9a441"/><circle cx="356" cy="202" r="3" fill="#c0503f"/>' +
      birchSVG(520, 95, 0.75) +
      '</svg>';
  }
  if (key === "kaarmekallio") {
    return '<svg ' + common + '>' +
      '<rect width="600" height="130" fill="#4a5560"/>' +
      '<rect y="130" width="600" height="100" fill="#3e4d3b"/>' +
      '<polygon points="0,210 100,120 220,210" fill="#55585f"/>' +
      '<polygon points="150,220 320,105 470,220" fill="#4a4d55"/>' +
      '<polygon points="360,214 500,125 620,214" fill="#5b5d63"/>' +
      '<path d="M40 190 C160 160 280 186 420 150 S560 170 600 145" stroke="#8a6a45" stroke-width="8" fill="none" opacity="0.75"/>' +
      reedsSVG(80, 185) + reedsSVG(510, 190) + birchSVG(70, 95, 0.8) + birchSVG(500, 85, 0.7) +
      '</svg>';
  }
  if (key === "laituri") {
    return '<svg ' + common + '>' +
      '<rect width="600" height="110" fill="#525f6a"/>' +
      '<rect y="110" width="600" height="120" fill="#345a68"/>' +
      waveLines() +
      pierSVG() +
      birchSVG(60, 90, 0.7) +
      '</svg>';
  }
  if (key === "ibiza") {
    return '<svg ' + common + '>' +
      '<rect width="600" height="90" fill="#6fa9c9"/>' +
      '<circle cx="500" cy="45" r="26" fill="#e9c15a"/>' +
      '<rect y="90" width="600" height="20" fill="#3b7d95"/>' +
      '<rect y="110" width="600" height="120" fill="#d8c48f"/>' +
      umbrellaSVG(120, 150, "#c0503f") + umbrellaSVG(240, 175, "#22957a") + umbrellaSVG(370, 155, "#d9a441") +
      '<rect x="60" y="200" width="60" height="14" rx="3" fill="#ece3cc" opacity="0.8"/>' +
      '<rect x="440" y="205" width="70" height="14" rx="3" fill="#ece3cc" opacity="0.7"/>' +
      '</svg>';
  }
  if (key === "prisma") {
    return '<svg ' + common + '>' +
      '<rect width="600" height="230" fill="#3c4249"/>' +
      '<rect x="55" y="42" width="320" height="118" fill="#526d77"/>' +
      '<rect x="55" y="42" width="320" height="18" fill="#d9a441"/>' +
      '<text x="74" y="35" fill="#e4e2d8" font-family="Oswald, sans-serif" font-size="19" letter-spacing="1">KALEVAN PRISMA</text>' +
      genWindows(78, 72, 260, 58, 28, 20, 6, 2, "#a9d3de") +
      '<rect y="170" width="600" height="60" fill="#2b2d32"/>' +
      vendingMachineSVG(430, 142) +
      '<rect x="142" y="180" width="42" height="24" rx="3" fill="#77756f"/><circle cx="150" cy="207" r="4" fill="#1b1c20"/><circle cx="178" cy="207" r="4" fill="#1b1c20"/>' +
      birchSVG(510, 110, 0.72) +
      '</svg>';
  }
  if (key === "asema") {
    return '<svg ' + common + '>' +
      '<rect width="600" height="230" fill="#454850"/>' +
      '<rect x="60" y="40" width="310" height="100" fill="#6b4d3f"/>' +
      '<rect x="60" y="40" width="310" height="12" fill="#c9c4b2"/>' +
      '<text x="88" y="34" fill="#e4e2d8" font-family="Oswald, sans-serif" font-size="18" letter-spacing="1">RAUTATIEASEMA</text>' +
      genWindows(82, 62, 250, 48, 24, 18, 7, 2, "#2b2d32") +
      '<rect y="150" width="600" height="80" fill="#2b2d32"/>' +
      '<line x1="0" y1="190" x2="600" y2="190" stroke="#77756f" stroke-width="4"/>' +
      '<line x1="0" y1="204" x2="600" y2="204" stroke="#77756f" stroke-width="4"/>' +
      '<rect x="410" y="152" width="120" height="28" rx="4" fill="#d9a441"/><rect x="426" y="158" width="24" height="12" fill="#2b2d32"/><rect x="462" y="158" width="24" height="12" fill="#2b2d32"/><circle cx="430" cy="182" r="5" fill="#1b1c20"/><circle cx="510" cy="182" r="5" fill="#1b1c20"/>' +
      '</svg>';
  }
  if (key === "koskipuisto") {
    return '<svg ' + common + '>' +
      '<rect width="600" height="110" fill="#454850"/>' +
      '<rect x="60" y="30" width="220" height="90" fill="#6b3a32"/>' +
      genWindows(72, 44, 200, 60, 18, 14, 7, 3) +
      chimneySVG(260, 0) +
      '<rect y="110" width="600" height="60" fill="#2e6470"/>' +
      rapidsSVG() +
      '<rect y="168" width="600" height="62" fill="#4d5940"/>' +
      benchSVG(420, 196) +
      birchSVG(90, 150, 0.9) + birchSVG(500, 155, 0.75) +
      '</svg>';
  }
  if (key === "ratina") {
    return '<svg ' + common + '>' +
      '<rect width="600" height="230" fill="#3a3d44"/>' +
      '<rect x="60" y="30" width="300" height="130" fill="#3d5a63"/>' +
      genWindows(72, 44, 280, 110, 24, 20, 8, 4, "#a9d3de") +
      '<line x1="0" y1="188" x2="600" y2="188" stroke="#6b6e76" stroke-width="3"/>' +
      '<line x1="0" y1="196" x2="600" y2="196" stroke="#6b6e76" stroke-width="3"/>' +
      '<rect y="196" width="600" height="34" fill="#2b2d32"/>' +
      vendingMachineSVG(440, 150) +
      birchSVG(30, 120, 0.7) +
      '</svg>';
  }
  if (key === "keskustori") {
    return '<svg ' + common + '>' +
      '<rect width="600" height="230" fill="#454850"/>' +
      '<rect y="140" width="600" height="90" fill="#5b5d63"/>' +
      '<rect x="30" y="40" width="200" height="115" fill="#7a4a3a"/>' +
      '<rect x="30" y="40" width="200" height="10" fill="#d9a441"/>' +
      genWindows(42, 58, 180, 70, 22, 16, 6, 4) +
      flagSVG(260, 50) + flagSVG(285, 45) + flagSVG(310, 52) +
      fountainSVG(440, 170) +
      '<circle cx="120" cy="200" r="3" fill="#77756f"/><circle cx="132" cy="204" r="3" fill="#77756f"/><circle cx="108" cy="206" r="3" fill="#77756f"/>' +
      '</svg>';
  }
  // finlayson
  return '<svg ' + common + '>' +
    '<rect width="600" height="230" fill="#4a3f3a"/>' +
    '<rect x="20" y="50" width="360" height="110" fill="#7a4a3a"/>' +
    genWindows(34, 64, 336, 70, 20, 44, 10, 1) +
    chimneySVG(400, 0) +
    '<rect y="160" width="600" height="70" fill="#3a3530"/>' +
    lightsSVG() +
    cafeTableSVG(120, 196) + cafeTableSVG(220, 204) + cafeTableSVG(320, 192) +
    '</svg>';
}

function genWindows(x: number, y: number, w: number, h: number, cw: number, ch: number, cols: number, rows: number, color?: string) {
  let s = "";
  const gx = (w - cols * cw) / (cols + 1);
  const gy = (h - rows * ch) / (rows + 1);
  const fill = color || "#2b2d32";
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = x + gx + (cw + gx) * c;
      const wy = y + gy + (ch + gy) * r;
      s += '<rect x="' + wx + '" y="' + wy + '" width="' + cw + '" height="' + ch + '" fill="' + fill + '"/>';
    }
  }
  return s;
}
function benchSVG(x: number, y: number) {
  return '<g><rect x="' + x + '" y="' + y + '" width="70" height="6" fill="#8a6a45"/>' +
    '<rect x="' + x + '" y="' + (y + 12) + '" width="70" height="6" fill="#8a6a45"/>' +
    '<rect x="' + x + '" y="' + y + '" width="6" height="26" fill="#555"/>' +
    '<rect x="' + (x + 64) + '" y="' + y + '" width="6" height="26" fill="#555"/></g>';
}
function birchSVG(x: number, y: number, scale: number) {
  return '<g class="sway" transform="translate(' + x + ',' + y + ') scale(' + scale + ')">' +
    '<rect x="-3" y="0" width="6" height="90" fill="#cfc9b8"/>' +
    '<rect x="-3" y="20" width="6" height="6" fill="#2b2d32"/><rect x="-3" y="45" width="6" height="6" fill="#2b2d32"/>' +
    '<ellipse cx="-18" cy="-6" rx="30" ry="22" fill="#7f9457" opacity="0.9"/>' +
    '<ellipse cx="16" cy="-16" rx="26" ry="20" fill="#8fa864" opacity="0.9"/>' +
    '<ellipse cx="0" cy="-28" rx="22" ry="18" fill="#7f9457" opacity="0.85"/>' +
    '</g>';
}
function waveLines() {
  let s = "";
  for (let i = 0; i < 5; i++) {
    s += '<path d="M0 ' + (140 + i * 18) + ' Q 30 ' + (134 + i * 18) + ' 60 ' + (140 + i * 18) + ' T 120 ' + (140 + i * 18) + ' T 180 ' + (140 + i * 18) + ' T 240 ' + (140 + i * 18) + ' T 300 ' + (140 + i * 18) + ' T 360 ' + (140 + i * 18) + ' T 420 ' + (140 + i * 18) + ' T 480 ' + (140 + i * 18) + ' T 540 ' + (140 + i * 18) + ' T 600 ' + (140 + i * 18) + '" stroke="#dfeef0" stroke-width="1.5" fill="none" opacity="0.25"/>';
  }
  return s;
}
function reedsSVG(x: number, y: number) {
  let s = '<g class="sway" transform="translate(' + x + ',' + y + ')">';
  for (let i = 0; i < 7; i++) {
    s += '<rect x="' + (i * 6) + '" y="0" width="2.5" height="' + (30 + (i % 3) * 8) + '" fill="#5c6b3f" transform="translate(0,' + (-((i % 3) * 8)) + ')"/>';
  }
  s += '</g>';
  return s;
}
function pierSVG() {
  let s = '<g>';
  s += '<polygon points="220,150 380,150 420,230 180,230" fill="#7a5a38"/>';
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const xTop = 220 + t * 160;
    const xBot = 180 + t * 240;
    s += '<line x1="' + xTop + '" y1="150" x2="' + xBot + '" y2="230" stroke="#5c4126" stroke-width="2"/>';
  }
  s += '</g>';
  return s;
}
function umbrellaSVG(x: number, y: number, color: string) {
  return '<g transform="translate(' + x + ',' + y + ')">' +
    '<rect x="-2" y="0" width="4" height="40" fill="#efe6cf"/>' +
    '<path d="M -36 0 Q 0 -34 36 0 Z" fill="' + color + '"/>' +
    '</g>';
}
function flagSVG(x: number, y: number) {
  return '<g transform="translate(' + x + ',' + y + ')">' +
    '<rect x="0" y="0" width="2" height="70" fill="#8a8a8a"/>' +
    '<polygon points="2,4 26,10 2,16" fill="#22957a" class="sway"/>' +
    '</g>';
}
function fountainSVG(x: number, y: number) {
  return '<g transform="translate(' + x + ',' + y + ')">' +
    '<ellipse cx="0" cy="0" rx="40" ry="12" fill="#6b6e76"/>' +
    '<ellipse cx="0" cy="-3" rx="34" ry="9" fill="#3f7d8c"/>' +
    '<path d="M0 -3 L0 -30" stroke="#dfeef0" stroke-width="2" opacity="0.6"/>' +
    '<path d="M0 -20 L-10 -3" stroke="#dfeef0" stroke-width="1.5" opacity="0.5"/>' +
    '<path d="M0 -20 L10 -3" stroke="#dfeef0" stroke-width="1.5" opacity="0.5"/>' +
    '</g>';
}
function chimneySVG(x: number, yOffset: number) {
  return '<g transform="translate(' + x + ',' + (yOffset || 0) + ')">' +
    '<rect x="0" y="0" width="20" height="90" fill="#5c3a30"/>' +
    '<rect x="-3" y="0" width="26" height="8" fill="#3a2620"/>' +
    '</g>';
}
function rapidsSVG() {
  let s = "";
  for (let i = 0; i < 6; i++) {
    s += '<path d="M0 ' + (120 + i * 8) + ' Q 40 ' + (112 + i * 8) + ' 80 ' + (120 + i * 8) + ' T 160 ' + (120 + i * 8) + ' T 240 ' + (120 + i * 8) + ' T 320 ' + (120 + i * 8) + ' T 400 ' + (120 + i * 8) + ' T 480 ' + (120 + i * 8) + ' T 560 ' + (120 + i * 8) + ' T 600 ' + (120 + i * 8) + '" stroke="#eaf6f2" stroke-width="1.8" fill="none" opacity="0.35"/>';
  }
  return s;
}
function vendingMachineSVG(x: number, y: number) {
  return '<g transform="translate(' + x + ',' + y + ')">' +
    '<rect x="0" y="0" width="46" height="70" rx="3" fill="#c9c4b2"/>' +
    '<rect x="6" y="8" width="34" height="26" fill="#2b2d32"/>' +
    '<rect x="6" y="8" width="34" height="26" fill="#22957a" opacity="0.25"/>' +
    '<rect x="10" y="42" width="26" height="4" fill="#77756f"/>' +
    '<rect x="10" y="50" width="26" height="4" fill="#77756f"/>' +
    '<circle cx="38" cy="60" r="3" fill="#d9a441"/>' +
    '</g>';
}
function lightsSVG() {
  let s = '<g class="flicker">';
  for (let i = 0; i < 12; i++) {
    const cx = 30 + i * 48;
    s += '<circle cx="' + cx + '" cy="' + (150 + Math.sin(i) * 4) + '" r="3" fill="#e9c15a"/>';
  }
  s += '<path d="M0 150 Q 300 130 600 150" stroke="#3a3530" stroke-width="1.5" fill="none"/>';
  s += '</g>';
  return s;
}
function cafeTableSVG(x: number, y: number) {
  return '<g transform="translate(' + x + ',' + y + ')">' +
    '<ellipse cx="0" cy="18" rx="16" ry="4" fill="#22201c" opacity="0.4"/>' +
    '<rect x="-1.5" y="0" width="3" height="16" fill="#5c4126"/>' +
    '<ellipse cx="0" cy="0" rx="16" ry="6" fill="#7a5a38"/>' +
    '</g>';
}

export function renderScene(sceneBox: HTMLElement, areaKey: string, heatActive: boolean) {
  sceneBox.querySelector("svg")?.remove();
  const svg = buildSceneSVG(areaKey);
  sceneBox.insertAdjacentHTML("afterbegin", svg);

  const existingBadge = document.getElementById("heatBadge");
  if (existingBadge) existingBadge.remove();

  if (heatActive) {
    const b = document.createElement("div");
    b.id = "heatBadge";
    b.className = "heat-badge";
    b.textContent = "VARTIJA HERMOSTUNUT";
    sceneBox.appendChild(b);
  }
}
