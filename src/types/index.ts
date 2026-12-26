export type PageId = 'home' | 'radio' | 'generator' | 'library' | 'playlists' | 'favorites' | 'settings';

export type RepeatMode = 'off' | 'all' | 'one';

export type AutoSwitchMinutes = 0 | 15 | 30 | 60;

export type StationCategory = 'nordic' | 'downtempo' | 'ambient' | 'chillout' | 'custom';

export type StationVisual = 'biomes' | 'nordic-hearth' | 'nordic-mountains' | 'nordic-ruins';

export interface Station {
  id: string;
  name: string;
  description: string;
  streamUrl: string;
  streamFallbackUrls?: string[];
  metadataUrl?: string;
  provider?: string;
  category: StationCategory;
  accent: string;
  artwork?: string;
  visual?: StationVisual;
  isBuiltIn: boolean;
}

export interface Track {
  id: string;
  path: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  trackNumber?: number;
  year?: number;
  cover?: string;
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: string;
}

export type GeneratorTab = 'lofi' | 'adaptive';

export type PlayingItem =
  | { kind: 'generator'; id: GeneratorTab }
  | { kind: 'station'; id: string }
  | { kind: 'track'; id: string };

export interface PlaybackSettings {
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
}

export interface UpdateState {
  status: 'idle' | 'checking' | 'available' | 'downloading' | 'ready' | 'up-to-date' | 'error';
  currentVersion: string;
  availableVersion?: string;
  notes?: string;
  progress: number;
  message?: string;
}

export interface ScannedLibrary {
  folder: string;
  tracks: Track[];
  skipped: number;
}
