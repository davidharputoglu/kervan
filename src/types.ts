export type TransportMode =
  | 'train' | 'bus' | 'truck' | 'taxi' | 'bike' | 'plane'
  | 'ship' | 'hovercraft' | 'tram' | 'airship' | 'monorail';

export type NetType = 'rail' | 'road' | 'bike' | 'tram' | 'monorail' | 'canal';

export type StationType =
  | 'train_station' | 'bus_stop' | 'truck_stop' | 'taxi_rank' | 'bike_stop'
  | 'tram_stop' | 'monorail_stop' | 'airport' | 'port' | 'airship_dock';

export type CargoId =
  | 'passengers' | 'mail' | 'coal' | 'iron_ore' | 'steel' | 'goods' | 'wood'
  | 'planks' | 'furniture' | 'grain' | 'livestock' | 'food' | 'oil' | 'fuel';

export type IndustryType =
  | 'coal_mine' | 'iron_mine' | 'steel_mill' | 'factory' | 'forest' | 'sawmill'
  | 'furniture_factory' | 'farm' | 'food_plant' | 'oil_well' | 'refinery';

export type Climate = 'temperate' | 'subarctic' | 'subtropical' | 'industrial';
export type Landform = 'original' | 'continental' | 'archipelago' | 'plateau';
export type Relief = 'very_flat' | 'flat' | 'hilly' | 'mountainous' | 'alpine';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type EngineKind = '3d' | 'iso' | 'classic';
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type Lang =
  | 'fr' | 'en' | 'es' | 'it' | 'pt' | 'ar' | 'de'
  // Langues turciques
  | 'tr' | 'az' | 'tk' | 'uz' | 'kk' | 'ky' | 'tt' | 'ba' | 'ug' | 'sah' | 'cv'
  | 'crh' | 'gag' | 'kaa' | 'kum' | 'krc' | 'nog' | 'tyv' | 'kjh' | 'alt';
export type Currency = 'EUR' | 'GBP' | 'USD' | 'TRY' | 'JPY' | 'CHF' | 'BRL';

export interface Company {
  name: string;
  ceoName: string;
  gender: 'male' | 'female';
  colorId: number; // 0..15 OpenTTD palette
  cash: number;
  loan: number;
  hqBuilt: boolean;
  hq?: { x: number; y: number };
  portrait: PortraitConfig;
}

export interface PortraitConfig {
  skin: number;       // 0..4
  jaw: number;        // 0..3
  hairStyle: number;  // 0..5
  hairColor: number;  // 0..6
  eyeShape: number;   // 0..3
  irisColor: number;  // 0..4
  nose: number;       // 0..3
  mouth: number;      // 0..4
  facialHair: number; // 0..5
  glasses: number;    // 0..4
  suit: number;       // 0..3
  tie: number;        // 0..5
}

export interface VehicleModel {
  id: string;
  mode: TransportMode;
  name: string;
  introYear: number;
  speed: number;      // km/h
  capacity: number;
  kind: 'passengers' | 'freight';
  price: number;
  runCost: number;    // par jour
  color?: string;
}

export interface Town {
  id: number;
  name: string;
  x: number;
  y: number;
  population: number;
  radius: number;
  served: number;
}

export interface Industry {
  id: number;
  type: IndustryType;
  name: string;
  x: number;
  y: number;
  inputs: CargoId[];
  outputs: CargoId[];
  stock: Partial<Record<CargoId, number>>;
  produced: number;
  productionRate: number;
}

export interface Station {
  id: number;
  name: string;
  type: StationType;
  x: number;
  y: number;
  radius: number;
  cargo: Partial<Record<CargoId, number>>;
  ownerColorId: number;
}

export interface Depot {
  id: number;
  x: number;
  y: number;
  mode: TransportMode;
}

export interface Vehicle {
  id: number;
  modelId: string;
  name: string;
  orders: number[];     // ids de gares
  orderIndex: number;
  path: number[];       // indices de tuiles
  pathPos: number;      // position flottante le long du chemin (en tuiles)
  cargo: Partial<Record<CargoId, number>>;
  loadAmount: number;
  dwell: number;
  state: 'idle' | 'moving' | 'loading' | 'breakdown';
  breakdownDays: number;
  netVersion: number;
  x: number;            // position monde (pour rendu)
  z: number;
  heading: number;
  revenueTotal: number;
  age: number;          // en jours
  cargoId?: CargoId;    // dernier type chargé
}

export interface FinanceEntry {
  month: number;
  year: number;
  income: number;
  expenses: number;
  profit: number;
  cash: number;
}

export interface GameDate {
  year: number;
  month: number; // 1..12
  day: number;   // 1..30
}

export interface GameSettings {
  themeId: string;
  lang: Lang;
  currency: Currency;
  difficulty: Difficulty;
  engine: EngineKind;
  grid: boolean;
  contours: boolean;
  volume: number;
  uiScale: number;
  reduceMotion: boolean;
  quality: GraphicsQuality;
  autosaveOnExit: boolean;
  pauseOnBlur: boolean;
}

export type ToolId =
  | null
  | { kind: 'net'; net: NetType }
  | { kind: 'station'; station: StationType }
  | { kind: 'depot'; mode: TransportMode }
  | { kind: 'hq' }
  | { kind: 'bulldoze' }
  | { kind: 'raise' }
  | { kind: 'lower' };

export interface MapGenOptions {
  size: number;
  seed: number;
  climate: Climate;
  landform: Landform;
  relief: Relief;
  rivers: boolean;
  waterRatio: number;
  townDensity: number;      // 0..5
  industryDensity: number;  // 0..5 (0 = aucune)
  startYear?: number;
}

export interface Scenario extends MapGenOptions {
  id: string;
  name: string;
  description: string;
  startYear: number;
  cash: number;
}

export interface GameState {
  version: number;
  seed: number;
  size: number;
  climate: Climate;
  landform: Landform;
  relief: Relief;
  heights: number[]; // 0 = eau, 1..20 = terre
  trees: number[];   // 0/1
  network: number[]; // 0 aucun, 1 rail, 2 route, 3 vélo, 4 tram, 5 monorail, 6 canal
  occupied: number[];// 0 libre, 1 ville, 2 industrie, 3 gare, 4 dépôt, 5 siège
  towns: Town[];
  industries: Industry[];
  stations: Station[];
  depots: Depot[];
  vehicles: Vehicle[];
  company: Company;
  date: GameDate;
  difficulty: Difficulty;
  netVersion: number;
  nextId: number;
  finance: FinanceEntry[];
  monthIncome: number;
  monthExpenses: number;
  messages: { id: number; text: string; kind: 'info' | 'good' | 'bad' }[];
  mode: 'game' | 'editor';
  dirty: number;
}

export interface SaveSlot {
  id: string;
  name: string;
  date: string;
  year: number;
  cash: number;
  company: string;
  state: GameState;
}

export interface NetInfo {
  value: number;
  net: NetType;
  label: string;
  color: string;
  cost: number;
  netMap: 1 | 2 | 3 | 4 | 5 | 6;
}
