export interface ConsoleInfo {
  label: string;
  core: string;
  color: string;
  bios: boolean;
}

export type ConsoleKey =
  | 'atari2600' | 'atari7800' | 'lynx'
  | 'nes' | 'snes' | 'n64' | 'gb' | 'gba'
  | 'segaMS' | 'segaMD' | 'segaGG' | 'segaCD'
  | 'pce' | 'psx' | 'arcade';

export const CONSOLES: Record<ConsoleKey, ConsoleInfo> = {
  atari2600: { label: 'Atari 2600', core: 'atari2600', color: '#E5533C', bios: false },
  atari7800: { label: 'Atari 7800', core: 'atari7800', color: '#E5533C', bios: false },
  lynx: { label: 'Atari Lynx', core: 'lynx', color: '#E5533C', bios: true },
  nes: { label: 'NES', core: 'nes', color: '#E4000F', bios: false },
  snes: { label: 'Super Nintendo', core: 'snes', color: '#8B5CF6', bios: false },
  n64: { label: 'Nintendo 64', core: 'n64', color: '#16A34A', bios: false },
  gb: { label: 'Game Boy', core: 'gb', color: '#9BBC0F', bios: false },
  gba: { label: 'Game Boy Advance', core: 'gba', color: '#4F46E5', bios: false },
  segaMS: { label: 'Master System', core: 'segaMS', color: '#1565C0', bios: false },
  segaMD: { label: 'Mega Drive', core: 'segaMD', color: '#1565C0', bios: false },
  segaGG: { label: 'Game Gear', core: 'segaGG', color: '#1565C0', bios: false },
  segaCD: { label: 'Sega CD', core: 'segaCD', color: '#1565C0', bios: true },
  pce: { label: 'PC Engine', core: 'pce', color: '#F59E0B', bios: false },
  psx: { label: 'PlayStation', core: 'psx', color: '#22D3EE', bios: true },
  arcade: { label: 'Arcade', core: 'arcade', color: '#FF3E7F', bios: false },
};
