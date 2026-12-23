/* Fünf Beispielteile, je eines pro Leistung. Rot ist immer, was reprinted fertigt, die Umgebung bleibt grau.
   platz: Mitte (x, y) und Größe g im Anteil der freien Bühne; pfeil: Ankunft am Teil, in Teilradien, und Winkel; schild: Ort des Schilds, in Teilradien */
const WEISS = '#ffffff', ROT = '#d6001c', PURPUR = '#55263d', TINTE = '#2e1020';
export const TEILE = {
  drache: { grund: WEISS, tinte: TINTE, gegen: WEISS, schatten: '#8a6a70', schattenstark: .62, lagen: true, neige: .78, start: .35, mass: 1.12,
    platz: { x: .64, y: .53, g: .98 }, platzm: { x: .66, y: .56 }, pfeil: { von: 'unten', nach: [-1.03, .0], winkel: 18, sonst: { nach: [-.36, -.52], winkel: 74 } }, schild: [.56, .84],
    stoffe: { haupt: { color: ROT, roughness: .38 }, schwarz: { color: '#0d0a0c', roughness: .12 } } },
  adapter: { grund: PURPUR, tinte: WEISS, gegen: TINTE, dunkel: true, schatten: '#12050b', schattenstark: .8, lagen: true, rot: ['haupt'], zentrum: [0, 0, -.4], neige: .16, start: -.3, roll: 2.12, mass: 2.5, wiege: .2, tief: 1.15,
    platz: { x: .57, y: .56, g: .98 }, pfeil: { nach: [-.2, -.42], winkel: 72 }, schild: [.24, .5],
    stoffe: { haupt: { color: ROT }, schwarz: { color: '#8b7682', roughness: .6 }, weiss: { color: '#b7a7b0', roughness: .55 }, stahl: { color: '#a594a0', roughness: .45 } } },
  fernbedienung: { grund: '#f5e8cc', tinte: TINTE, gegen: WEISS, schatten: '#7d5a45', schattenstark: .55, lagen: true, rot: ['haupt'], neige: .8, start: -.4, mass: 1.08,
    platz: { x: .57, y: .62, g: .96 }, platzm: { x: .6, y: .66 }, pfeil: { nach: [.05, -.3], winkel: 80 }, schild: [.0, .56],
    stoffe: { haupt: { color: ROT }, gummi: { color: '#b3a68f', roughness: .62 }, schwarz: { color: '#8f8470' }, stahl: { color: '#cfc5b2', roughness: .5 }, gold: { color: '#c6b999', roughness: .5 }, zelle: { color: '#9a8d78', roughness: .5 }, schild: { color: '#c6baa4' }, zeile: { color: '#978b76' } } },
  pflanze: { grund: TINTE, tinte: WEISS, gegen: TINTE, dunkel: true, schatten: '#0a0307', schattenstark: .9, lagen: true, rot: ['haupt', 'licht', 'platine'], gruppen: { haupt: 'geraet', licht: 'geraet', platine: 'geraet' }, neige: .3, start: -.2, mass: 1.04, wiege: .26,
    platz: { x: .66, y: .52, g: 1.02 }, platzm: { x: .7 }, pfeil: { nach: [-.26, .2], winkel: 8 }, schild: [.1, .8],
    stoffe: { haupt: { color: ROT, roughness: .4 }, topf: { color: '#a08d98', roughness: .55 }, erde: { color: '#4f3643', roughness: .95 }, blatt: { color: '#7c6673', roughness: .5 }, rand: { color: '#a08c97', roughness: .5 }, platine: { color: '#1f1f23' }, licht: { color: '#fff0cc', emissive: '#ffcf7d', emissiveIntensity: 1 } } },
  butter: { grund: '#f8ddd6', tinte: TINTE, gegen: WEISS, schatten: '#94504e', schattenstark: .62, rot: ['haupt'], neige: .5, start: -.3, mass: 1.08, wiege: .22,
    platz: { x: .66, y: .55, g: .9 }, platzm: { x: .68, y: .6 }, pfeil: { von: 'unten', nach: [-.78, -.02], winkel: 14, sonst: { nach: [-.5, -.74], winkel: 68 } }, schild: [.3, -.92],
    stoffe: { haupt: { color: ROT, roughness: .4, sheen: .4, sheenRoughness: .5, sheenColor: '#ff9a90' }, butter: { color: '#ffe19a', roughness: .42, aomin: .62 } } }
};
