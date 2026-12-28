// The city plan as plain numbers, traced from N. N. Voronin's plan of 12th-13th century Vladimir (1961, fig. 34).
// Distances between places are squeezed to roughly a third (more at the far eastern end); buildings, walls and people keep their full size.
'use strict';
const LAND = {x0:-176, x1:478, z0:-272, z1:214, base:-37};
const GATE = {x0:-12.5, x1:5, half:7.1, pass:2.75, deck:16.75, lower:8.9};   // block 17.5 m deep, 14.2 m wide, passage 5.5 m (Voronin figs. 40, 44, 45)
// the rampart line bends gently east away from the gate (more so to the south, where the Kozlov rampart turns)
const wallX = z => z > 7 ? 5 * Math.pow((z - 7) / 59, 2) : z < -7 ? 1.6 * Math.pow((-z - 7) / 59, 2) : 0;
const FRONT = 66;   // the stretch |z| < 66 either side of the Golden Gate is built in full detail

// wall lines: [x, z] corners. bank = height of the earth rampart under the timber wall; ditch = depth of the ditch outside it.
// Every line is listed so that OUTSIDE lies to its left when you walk along it.
const westRun = []; for (let z = 66; z >= -66; z -= 6) westRun.push([wallX(z), z]);
const LINES = {
  south:  {bank:7, ditch:0, pts:[[52, 111], [38, 104], [24, 92], [12, 79], [5, 66]], kozlov:true},      // the Kozlov rampart, south-west corner
  west:   {bank:9, ditch:8, pts:westRun, front:true},
  north:  {bank:7, ditch:0, pts:[[1.6, -66], [3, -80], [7, -98], [14, -124], [32, -144], [62, -149], [94, -150], [122, -160]]},   // past the Orinin Gate, then along the edge above the Lybed to the Copper Gate
  volga:  {bank:0, ditch:0, pts:[[176, 58], [170, 84], [163, 108], [150, 125], [118, 130], [84, 124], [52, 111]]},                // down the bluff and across the mouth of the hollow: timber wall only
  midWest:{bank:6, ditch:6, pts:[[176, 58], [160, 14], [143, -46], [130, -106], [122, -160]]},          // the older rampart of Monomakh's town, with its own ditch
  midSouth:{bank:5, ditch:0, pts:[[304, -106], [302, -84], [276, -62], [254, -34], [222, 20], [200, 46], [176, 58]]},
  midNorth:{bank:5, ditch:0, pts:[[122, -160], [185, -173], [250, -178]]},
  midEast:{bank:5, ditch:5, pts:[[250, -178], [282, -136], [304, -106]]},
  eastNorth:{bank:5, ditch:0, pts:[[250, -178], [330, -204], [404, -221], [428, -216]]},
  eastSouth:{bank:5, ditch:0, pts:[[428, -216], [424, -200], [374, -154], [304, -106]]},
};
const CITADEL = [[149, -24], [178, -35], [212, -64], [240, -72], [264, -50]];   // white stone wall of 1194-96, from the west rampart to the bluff
// gates: where the wall opens. ry = direction you face when leaving the city (0 = east, + toward north)
const GATES = {
  orinin: {name:'Orinin Gate', x:6.4, z:-96, line:'north'}, copper:{name:'Copper Gate', x:110, z:-156, line:'north'}, volga:{name:'Volga Gate', x:136, z:127.3, line:'volga'},
  trade:  {name:'Trade Gate', x:142, z:-50, line:'midWest'}, ivan:{name:'Ivan Gate', x:289, z:-126.5, line:'midEast'}, silver:{name:'Silver Gate', x:426.5, z:-209, line:'eastSouth', stone:true},
};
// ground plan sizes: w across the nave, d along it (without apses). ry = how far the altar end is turned north of east
const DEG = Math.PI / 180;
const SITES = {
  saviour:   {name:'Church of the Saviour', x:47, z:37, w:13, d:13.5, ry:20 * DEG, clear:14},
  george:    {name:'Church of St George', x:76, z:13, w:14, d:14, ry:20 * DEG, clear:15},
  dormition: {name:'Dormition Cathedral', x:189, z:-3, w:31.3, d:32.5, ry:37 * DEG, clear:27},
  demetrius: {name:'Cathedral of St Demetrius', x:229, z:-42, w:14.8, d:16, ry:30 * DEG, clear:18},
  nativity:  {name:'Nativity Monastery', x:277, z:-91, w:15.2, d:17, ry:30 * DEG, clear:16},
  convent:   {name:"Princess's Convent", x:46, z:-124, w:15, d:17, ry:20 * DEG, clear:15},
  market:    {name:'Church of the Exaltation, market', x:196, z:-112, w:9, d:9, ry:20 * DEG, clear:20},
};
const STREETS = [   // half-width first. Only the long street through the four gates is certain
  {w:3.2, pts:[[5, 0], [56, 0], [98, -22], [142, -50], [200, -86], [245, -108], [289, -126.5], [350, -168], [426, -209]]},
  {w:2.4, pts:[[110, -156], [104, -100], [112, -30], [116, 20], [124, 70], [136, 127]]},                   // along the old town ditch, from the Copper Gate down to the Volga Gate
  {w:2.0, pts:[[60, -2], [40, -50], [22, -80], [6, -96]]}, {w:2, pts:[[178, -35], [186, -76]]}, {w:2, pts:[[196, -84], [204, -140], [196, -160]]},
];
const KLYAZMA = {half:19, y:-26, pts:[[-40, 300], [40, 240], [98, 200], [160, 176], [250, 126], [340, 72], [420, 22], [520, -44]]};
const LYBED = {half:6, y0:-15, y1:-26, pts:[[-200, -212], [-60, -198], [30, -188], [122, -200], [250, -215], [330, -246], [396, -261], [448, -254], [470, -212], [471, -140], [462, -70], [456, 0]]};
// the edge of the high ground: outside this outline the land falls away to the two rivers
const PLATEAU = [[-260, 130], [-120, 128], [-62, 122], [-40, 140], [-30, 172], [-8, 182], [8, 168], [4, 140], [-4, 116], [8, 100], [20, 108], [36, 118], [48, 122], [58, 108], [62, 84], [78, 58], [104, 46], [134, 52], [152, 62], [172, 72],
  [192, 62], [212, 44], [234, 24], [264, -26], [286, -54], [312, -78], [316, -102], [382, -142], [434, -190], [444, -212], [430, -230], [402, -233], [326, -216], [250, -190], [184, -185], [120, -174], [94, -164], [60, -163], [26, -158], [2, -134], [-8, -108], [-24, -112], [-40, -150], [-70, -168], [-260, -178]];

// ---------- distances ----------
function segDist(x, z, a, b){ const dx = b[0] - a[0], dz = b[1] - a[1], u = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), px = x - a[0] - u * dx, pz = z - a[1] - u * dz; return {d:Math.hypot(px, pz), u, side:dz * px - dx * pz}; }   // side > 0: to the left, walking a to b with north up
function lineDist(x, z, pts, out){ let best = 1e9, side = 1, at = 0; for (let i = 0; i < pts.length - 1; i++) { const s = segDist(x, z, pts[i], pts[i + 1]); if (s.d < best - 1e-9) { best = s.d; side = s.side; at = i + s.u; } } if (out) { out.at = at; out.side = side; } return best; }
function inside(x, z, poly){ let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
const join = (...L) => L.reduce((a, l) => a.concat(l), []), rev = a => a.slice().reverse();
const TOWNS = {   // outlines of the three walled parts
  newTown: join(LINES.west.pts, LINES.north.pts, rev(LINES.midWest.pts), LINES.volga.pts, LINES.south.pts), middle: null, east: null };
TOWNS.middle = join(LINES.midNorth.pts, LINES.midEast.pts, LINES.midSouth.pts, LINES.midWest.pts); TOWNS.east = join(LINES.eastNorth.pts, LINES.eastSouth.pts, rev(LINES.midEast.pts));
