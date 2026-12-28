// The four palettes of the typewriter design. fill: bone, void, hot, metal, machine, rubber, paper, cupboard, shredder,
// floor, small keys, section keys, the key that is down, stripe on the paper. dark and light are the sheet's colours.

export interface Palette {
  card: string;
  cink: string;
  tape: string;
  bright?: boolean;
  wall: string;
  ink: string;
  top: string;
  glow: string;
  kt: string;
  kl: string;
  fill: string[];
  dark: Sheet;
  light: Sheet;
}

export interface Sheet {
  paper: string;
  bar: string;
  ink: string;
  soft: string;
  /** A post's tags. */
  tag: string;
  /** Words on a red ground (a blog strip under the pointer, the phone's reading bar). */
  rink: string;
  red: string;
  line: string;
}

export const PALS: Record<"x-ray" | "green bar" | "green bar, pink" | "carbon copy", Palette> = {
  'x-ray': { card: '#c5ceff', cink: '#0a1c2c', tape: '#7fe0d4', wall: '#07101d', ink: '#07101d', top: '#f1fcff', glow: '#ff8fb8', kt: '#07101d', kl: '#07101d',
    fill: ['#d3f4ff', '#07101d', '#ff8fb8', '#a9c6dc', '#3d87b3', '#2a5878', '', '#6a7fd6', '#2fa3a0', '#16324c', '#9fe0f5', '#e4f8ff', '#ff8fb8'],
    dark: { paper: '#0f2438', bar: '#122b43', ink: '#f1fcff', soft: '#b9c4ff', tag: '#7fe0d4', rink: '#1c0a1c', red: '#ffa6c8', line: '#4d8fb0' }, light: { paper: '#f4fcff', bar: '#e3f3fa', ink: '#0a1c2c', soft: '#3f4a9c', tag: '#0b615d', rink: '#f4fcff', red: '#a8174f', line: '#34708f' } },
  'green bar': { card: '#ffe08f', cink: '#241a04', tape: '#e0a93a', bright: true, wall: '#2c6b57', ink: '#0c241b', top: '#f8f7ea', glow: '#ff6a45', kt: '#0c241b', kl: '#fff8ee',
    fill: ['#faf8ea', '#0c241b', '#ff6a45', '#d8d4bd', '#e6dcbc', '#57705f', '', '#e0a93a', '#86bfa6', '#1d4f3f', '#fffdf2', '#fffdf2', '#c8371b'],
    dark: { paper: '#0f2c21', bar: '#133326', ink: '#f8f7ea', soft: '#bfe0c8', tag: '#ffd97a', rink: '#241a04', red: '#ffb65c', line: '#6fa588' }, light: { paper: '#fbfcf4', bar: '#e7f2e2', ink: '#10261b', soft: '#3c5a48', tag: '#6b4d00', rink: '#fbfcf4', red: '#a82c12', line: '#5f8a70' } },
  'green bar, pink': { card: '#ffd166', cink: '#241a04', tape: '#f2a9bb', bright: true, wall: '#f2a9bb', ink: '#0d2a20', top: '#fffaf0', glow: '#f0502f', kt: '#0d2a20', kl: '#fff8ee',
    fill: ['#fffaf0', '#0d2a20', '#f0502f', '#d6d8c6', '#2f8566', '#1f5743', '', '#ffd166', '#5b7fd1', '#dc8aa0', '#fffdf6', '#fffdf6', '#c8371b'],
    dark: { paper: '#0f2c21', bar: '#133326', ink: '#fffaf0', soft: '#bfe0c8', tag: '#ffd97a', rink: '#241a04', red: '#ffb0c2', line: '#6fa588' }, light: { paper: '#fbfcf4', bar: '#e5f2e2', ink: '#0d2a20', soft: '#37584a', tag: '#6b4d00', rink: '#fbfcf4', red: '#a82c12', line: '#5f8a70' } },
  'carbon copy': { card: '#ffc2da', cink: '#1c1250', tape: '#8f86e0', bright: true, wall: '#8f86e0', ink: '#1c1250', top: '#fbf9ff', glow: '#e8336f', kt: '#1c1250', kl: '#fff0f6',
    fill: ['#fffaf0', '#1c1250', '#f0447f', '#d9d2f4', '#5b4cc0', '#3a2d8c', '', '#f3b6cf', '#b7e0e6', '#7065d0', '#ffffff', '#ffffff', '#c2185b'],
    dark: { paper: '#1e1458', bar: '#231863', ink: '#fbf9ff', soft: '#cfc7f8', tag: '#a8e6ee', rink: '#1c1250', red: '#ffa3ca', line: '#8378d8' }, light: { paper: '#fcfbff', bar: '#ece8fb', ink: '#1c1250', soft: '#463988', tag: '#0b5f6b', rink: '#fcfbff', red: '#a3124f', line: '#6a60b8' } },
};
export type PalName = keyof typeof PALS;
export const PAL_NAMES = Object.keys(PALS) as PalName[];
