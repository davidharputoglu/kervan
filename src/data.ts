import type {
  CargoId, StationType, TransportMode, VehicleModel, IndustryType, Scenario,
  NetType, Currency, Difficulty, Lang,
} from './types';
import { t } from './i18n';

export const CURRENCIES: { id: Currency; symbol: string; rate: number; label: string }[] = [
  { id: 'EUR', symbol: '€', rate: 1, label: 'Euro (€)' },
  { id: 'GBP', symbol: '£', rate: 0.86, label: 'Livre sterling (£)' },
  { id: 'USD', symbol: '$', rate: 1.08, label: 'Dollar US ($)' },
  { id: 'TRY', symbol: '₺', rate: 36.5, label: 'Livre turque (₺)' },
  { id: 'JPY', symbol: '¥', rate: 165, label: 'Yen japonais (¥)' },
  { id: 'CHF', symbol: 'CHF', rate: 0.95, label: 'Franc suisse (CHF)' },
  { id: 'BRL', symbol: 'R$', rate: 5.9, label: 'Réal brésilien (R$)' },
];

export function formatMoney(amount: number, currency: Currency, compact = false): string {
  const c = CURRENCIES.find((x) => x.id === currency) || CURRENCIES[0];
  const v = amount * c.rate;
  const neg = v < 0;
  const abs = Math.abs(v);
  let body: string;
  if (compact && abs >= 1_000_000) body = (abs / 1_000_000).toFixed(abs >= 10_000_000 ? 1 : 2) + ' M';
  else if (compact && abs >= 10_000) body = (abs / 1000).toFixed(abs >= 100_000 ? 0 : 1) + ' k';
  else body = Math.round(abs).toLocaleString('fr-FR');
  return `${neg ? '−' : ''}${body} ${c.symbol}`;
}

// 16 couleurs officielles OpenTTD (approximations fidèles)
export const COMPANY_COLORS: { name: string; hex: string }[] = [
  { name: 'Bleu foncé', hex: '#2c3e9e' },
  { name: 'Vert pastel', hex: '#6ee7b7' },
  { name: 'Rose', hex: '#f472b6' },
  { name: 'Jaune', hex: '#facc15' },
  { name: 'Rouge', hex: '#ef4444' },
  { name: 'Bleu ciel', hex: '#38bdf8' },
  { name: 'Vert forêt', hex: '#15803d' },
  { name: 'Vert émeraude', hex: '#10b981' },
  { name: 'Bleu roi', hex: '#2563eb' },
  { name: 'Crème', hex: '#f5f0d0' },
  { name: 'Mauve', hex: '#c084fc' },
  { name: 'Pourpre', hex: '#9333ea' },
  { name: 'Orange', hex: '#f97316' },
  { name: 'Brun', hex: '#92400e' },
  { name: 'Gris', hex: '#9ca3af' },
  { name: 'Blanc / Or', hex: '#eab308' },
];

export const MODE_ICON: Record<TransportMode, string> = {
  train: '🚆', bus: '🚌', truck: '🚚', taxi: '🚕', bike: '🚲', plane: '✈️',
  ship: '🚢', hovercraft: '🛥️', tram: '🚊', airship: '🛩️', monorail: '🚝',
};

export const MODE_LABEL_KEY: Record<TransportMode, string> = {
  train: 'modeTrain', bus: 'modeBus', truck: 'modeTruck', taxi: 'modeTaxi', bike: 'modeBike',
  plane: 'modePlane', ship: 'modeShip', hovercraft: 'modeHovercraft', tram: 'modeTram',
  airship: 'modeAirship', monorail: 'modeMonorail',
};

export const MODES: TransportMode[] = ['train', 'bus', 'truck', 'taxi', 'bike', 'plane', 'ship', 'hovercraft', 'tram', 'airship', 'monorail'];

export const NET_INFO: Record<NetType, { netMap: number; cost: number; color: string; key: string }> = {
  rail: { netMap: 1, cost: 140, color: '#64748b', key: 'rail' },
  road: { netMap: 2, cost: 65, color: '#334155', key: 'road' },
  bike: { netMap: 3, cost: 28, color: '#22c55e', key: 'bikePath' },
  tram: { netMap: 4, cost: 95, color: '#b45309', key: 'tram' },
  monorail: { netMap: 5, cost: 220, color: '#8b5cf6', key: 'monorail' },
  canal: { netMap: 6, cost: 85, color: '#0ea5e9', key: 'canal' },
};

export const NET_BY_VALUE: Record<number, NetType> = {
  1: 'rail', 2: 'road', 3: 'bike', 4: 'tram', 5: 'monorail', 6: 'canal',
};

export interface StationInfo {
  id: StationType;
  key: string;
  icon: string;
  radius: number;
  cost: number;
  net?: NetType;
  modes: TransportMode[];
  onWater?: boolean;
}

export const STATION_INFO: Record<StationType, StationInfo> = {
  train_station: { id: 'train_station', key: 'trainStation', icon: '🚉', radius: 5, cost: 2200, net: 'rail', modes: ['train'] },
  bus_stop: { id: 'bus_stop', key: 'busStop', icon: '🚏', radius: 2, cost: 350, net: 'road', modes: ['bus'] },
  truck_stop: { id: 'truck_stop', key: 'truckStop', icon: '🛑', radius: 2, cost: 400, net: 'road', modes: ['truck'] },
  taxi_rank: { id: 'taxi_rank', key: 'taxiRank', icon: '🚖', radius: 2, cost: 260, net: 'road', modes: ['taxi'] },
  bike_stop: { id: 'bike_stop', key: 'bikeStop', icon: '🚲', radius: 1, cost: 150, net: 'bike', modes: ['bike'] },
  tram_stop: { id: 'tram_stop', key: 'tramStop', icon: '🚋', radius: 2, cost: 520, net: 'tram', modes: ['tram'] },
  monorail_stop: { id: 'monorail_stop', key: 'monorailStop', icon: '🚝', radius: 4, cost: 2400, net: 'monorail', modes: ['monorail'] },
  airport: { id: 'airport', key: 'airport', icon: '🛫', radius: 8, cost: 9500, modes: ['plane'] },
  port: { id: 'port', key: 'port', icon: '⚓', radius: 5, cost: 3800, modes: ['ship', 'hovercraft'], onWater: true },
  airship_dock: { id: 'airship_dock', key: 'airshipDock', icon: '🎈', radius: 6, cost: 4800, modes: ['airship'] },
};

export const STATION_TYPES: StationType[] = [
  'train_station', 'bus_stop', 'truck_stop', 'taxi_rank', 'bike_stop',
  'tram_stop', 'monorail_stop', 'airport', 'port', 'airship_dock',
];

// Mode → réseau nécessaire pour le pathfinding
export const MODE_NET: Record<TransportMode, NetType | 'sea' | 'air'> = {
  train: 'rail', bus: 'road', truck: 'road', taxi: 'road', bike: 'bike',
  tram: 'tram', monorail: 'monorail', ship: 'sea', hovercraft: 'sea',
  plane: 'air', airship: 'air',
};

export interface CargoInfo {
  id: CargoId;
  key: string;
  color: string;
  rate: number; // revenu de base par unité
  freight: boolean;
}

export const CARGO_INFO: Record<CargoId, CargoInfo> = {
  passengers: { id: 'passengers', key: 'cargoPassengers', color: '#38bdf8', rate: 20, freight: false },
  mail: { id: 'mail', key: 'cargoMail', color: '#e5e7eb', rate: 14, freight: true },
  coal: { id: 'coal', key: 'cargoCoal', color: '#4b5563', rate: 9, freight: true },
  iron_ore: { id: 'iron_ore', key: 'cargoIronOre', color: '#9a6b4f', rate: 10, freight: true },
  steel: { id: 'steel', key: 'cargoSteel', color: '#94a3b8', rate: 20, freight: true },
  goods: { id: 'goods', key: 'cargoGoods', color: '#f472b6', rate: 30, freight: true },
  wood: { id: 'wood', key: 'cargoWood', color: '#a16207', rate: 8, freight: true },
  planks: { id: 'planks', key: 'cargoPlanks', color: '#d97706', rate: 14, freight: true },
  furniture: { id: 'furniture', key: 'cargoFurniture', color: '#b45309', rate: 34, freight: true },
  grain: { id: 'grain', key: 'cargoGrain', color: '#fde047', rate: 8, freight: true },
  livestock: { id: 'livestock', key: 'cargoLivestock', color: '#d6b28d', rate: 12, freight: true },
  food: { id: 'food', key: 'cargoFood', color: '#fb923c', rate: 24, freight: true },
  oil: { id: 'oil', key: 'cargoOil', color: '#1f2937', rate: 10, freight: true },
  fuel: { id: 'fuel', key: 'cargoFuel', color: '#ef4444', rate: 26, freight: true },
};

export const CARGO_IDS: CargoId[] = Object.keys(CARGO_INFO) as CargoId[];
export const FREIGHT_CARGO: CargoId[] = CARGO_IDS.filter((c) => CARGO_INFO[c].freight);

// Cargaisons acceptées par les villes
export const TOWN_ACCEPTS: CargoId[] = ['goods', 'food', 'furniture', 'mail', 'passengers'];

export interface IndustryInfo {
  type: IndustryType;
  name: string;
  icon: string;
  color: string;
  inputs: CargoId[];
  outputs: CargoId[];
  rate: number;
}

export const INDUSTRY_INFO: Record<IndustryType, IndustryInfo> = {
  coal_mine: { type: 'coal_mine', name: 'Mine de charbon', icon: '⛏️', color: '#4b5563', inputs: [], outputs: ['coal'], rate: 16 },
  iron_mine: { type: 'iron_mine', name: 'Mine de fer', icon: '🪨', color: '#92400e', inputs: [], outputs: ['iron_ore'], rate: 14 },
  steel_mill: { type: 'steel_mill', name: 'Aciérie', icon: '🏭', color: '#f97316', inputs: ['coal', 'iron_ore'], outputs: ['steel'], rate: 9 },
  factory: { type: 'factory', name: 'Usine', icon: '🏭', color: '#a855f7', inputs: ['steel'], outputs: ['goods'], rate: 11 },
  forest: { type: 'forest', name: 'Forêt', icon: '🌲', color: '#16a34a', inputs: [], outputs: ['wood'], rate: 18 },
  sawmill: { type: 'sawmill', name: 'Scierie', icon: '🪚', color: '#ca8a04', inputs: ['wood'], outputs: ['planks'], rate: 13 },
  furniture_factory: { type: 'furniture_factory', name: 'Fabrique de meubles', icon: '🪑', color: '#b45309', inputs: ['planks'], outputs: ['furniture'], rate: 9 },
  farm: { type: 'farm', name: 'Ferme', icon: '🌾', color: '#eab308', inputs: [], outputs: ['grain', 'livestock'], rate: 12 },
  food_plant: { type: 'food_plant', name: 'Agroalimentaire', icon: '🥫', color: '#f97316', inputs: ['grain', 'livestock'], outputs: ['food'], rate: 11 },
  oil_well: { type: 'oil_well', name: 'Puits de pétrole', icon: '🛢️', color: '#334155', inputs: [], outputs: ['oil'], rate: 12 },
  refinery: { type: 'refinery', name: 'Raffinerie', icon: '🔥', color: '#0ea5e9', inputs: ['oil'], outputs: ['fuel'], rate: 9 },
};

export const INDUSTRY_TYPES: IndustryType[] = Object.keys(INDUSTRY_INFO) as IndustryType[];

export const INDUSTRY_NAME_KEY: Record<IndustryType, string> = {
  coal_mine: 'indCoalMine', iron_mine: 'indIronMine', steel_mill: 'indSteelMill', factory: 'indFactory',
  forest: 'indForest', sawmill: 'indSawmill', furniture_factory: 'indFurnitureFactory', farm: 'indFarm',
  food_plant: 'indFoodPlant', oil_well: 'indOilWell', refinery: 'indRefinery',
};

export function industryName(type: IndustryType): string {
  return t(INDUSTRY_NAME_KEY[type] || 'industries');
}

export const VEHICLE_MODELS: VehicleModel[] = [
  // ---------- TRAIN ----------
  { id: 'train-steam-030', mode: 'train', name: 'Vapeur 030', introYear: 1950, speed: 70, capacity: 120, kind: 'passengers', price: 280000, runCost: 900 },
  { id: 'train-141r', mode: 'train', name: '141 R', introYear: 1952, speed: 100, capacity: 160, kind: 'passengers', price: 360000, runCost: 1100 },
  { id: 'train-cc7100', mode: 'train', name: 'CC 7100', introYear: 1955, speed: 160, capacity: 200, kind: 'passengers', price: 720000, runCost: 1900 },
  { id: 'train-bb67000', mode: 'train', name: 'BB 67000', introYear: 1963, speed: 140, capacity: 240, kind: 'passengers', price: 900000, runCost: 2100 },
  { id: 'train-tgv', mode: 'train', name: 'TGV', introYear: 1981, speed: 300, capacity: 420, kind: 'passengers', price: 2600000, runCost: 5200 },
  { id: 'train-tgv-duplex', mode: 'train', name: 'TGV Duplex', introYear: 1996, speed: 320, capacity: 520, kind: 'passengers', price: 3600000, runCost: 6300 },
  { id: 'train-hydrogen', mode: 'train', name: 'Rame Hydrogène', introYear: 2035, speed: 330, capacity: 480, kind: 'passengers', price: 4200000, runCost: 4800 },
  { id: 'train-freight-steam', mode: 'train', name: 'Train de marchandises vapeur', introYear: 1950, speed: 60, capacity: 180, kind: 'freight', price: 240000, runCost: 950 },
  { id: 'train-freight-electric', mode: 'train', name: 'Fret électrique', introYear: 1975, speed: 100, capacity: 280, kind: 'freight', price: 1100000, runCost: 2300 },
  { id: 'train-freight-container', mode: 'train', name: 'Train conteneurs', introYear: 1990, speed: 120, capacity: 420, kind: 'freight', price: 2200000, runCost: 3600 },
  // ---------- BUS ----------
  { id: 'bus-chausson', mode: 'bus', name: 'Chausson 1950', introYear: 1950, speed: 55, capacity: 60, kind: 'passengers', price: 42000, runCost: 260 },
  { id: 'bus-saviem', mode: 'bus', name: 'Saviem SC 10', introYear: 1968, speed: 70, capacity: 80, kind: 'passengers', price: 68000, runCost: 340 },
  { id: 'bus-rvi', mode: 'bus', name: 'RVI PR 100', introYear: 1985, speed: 85, capacity: 100, kind: 'passengers', price: 120000, runCost: 480 },
  { id: 'bus-articule', mode: 'bus', name: 'Bus articulé', introYear: 1998, speed: 80, capacity: 160, kind: 'passengers', price: 210000, runCost: 700 },
  { id: 'bus-gnv', mode: 'bus', name: 'Bus GNV', introYear: 2012, speed: 85, capacity: 110, kind: 'passengers', price: 300000, runCost: 600 },
  { id: 'bus-electrique', mode: 'bus', name: 'Bus électrique', introYear: 2018, speed: 80, capacity: 100, kind: 'passengers', price: 360000, runCost: 360 },
  { id: 'bus-autonome', mode: 'bus', name: 'Bus autonome', introYear: 2032, speed: 90, capacity: 130, kind: 'passengers', price: 520000, runCost: 300 },
  // ---------- TRUCK ----------
  { id: 'truck-berliet', mode: 'truck', name: 'Berliet GLR', introYear: 1950, speed: 50, capacity: 60, kind: 'freight', price: 38000, runCost: 240 },
  { id: 'truck-1970', mode: 'truck', name: 'Camion 1970', introYear: 1970, speed: 70, capacity: 90, kind: 'freight', price: 72000, runCost: 380 },
  { id: 'truck-1988', mode: 'truck', name: 'Semi-remorque', introYear: 1988, speed: 85, capacity: 140, kind: 'freight', price: 140000, runCost: 560 },
  { id: 'truck-frigo', mode: 'truck', name: 'Camion frigorifique', introYear: 2000, speed: 85, capacity: 150, kind: 'freight', price: 190000, runCost: 640 },
  { id: 'truck-electrique', mode: 'truck', name: 'Camion électrique', introYear: 2022, speed: 80, capacity: 160, kind: 'freight', price: 310000, runCost: 420 },
  { id: 'truck-hydrogene', mode: 'truck', name: 'Camion hydrogène', introYear: 2035, speed: 95, capacity: 200, kind: 'freight', price: 480000, runCost: 460 },
  // ---------- TAXI ----------
  { id: 'taxi-1950', mode: 'taxi', name: 'Taxi 1950', introYear: 1950, speed: 70, capacity: 10, kind: 'passengers', price: 14000, runCost: 140 },
  { id: 'taxi-1970', mode: 'taxi', name: 'Taxi 1970', introYear: 1970, speed: 90, capacity: 12, kind: 'passengers', price: 22000, runCost: 180 },
  { id: 'taxi-2000', mode: 'taxi', name: 'Taxi moderne', introYear: 2000, speed: 110, capacity: 14, kind: 'passengers', price: 36000, runCost: 220 },
  { id: 'taxi-electrique', mode: 'taxi', name: 'Taxi électrique', introYear: 2022, speed: 105, capacity: 16, kind: 'passengers', price: 52000, runCost: 150 },
  // ---------- BIKE ----------
  { id: 'bike-classique', mode: 'bike', name: 'Vélo classique', introYear: 1950, speed: 18, capacity: 8, kind: 'passengers', price: 900, runCost: 20 },
  { id: 'bike-course', mode: 'bike', name: 'Vélo de course', introYear: 1970, speed: 25, capacity: 8, kind: 'passengers', price: 2200, runCost: 24 },
  { id: 'bike-vtt', mode: 'bike', name: 'VTT', introYear: 1990, speed: 24, capacity: 8, kind: 'passengers', price: 3600, runCost: 26 },
  { id: 'bike-cargo', mode: 'bike', name: 'Vélo cargo', introYear: 2005, speed: 18, capacity: 24, kind: 'freight', price: 8500, runCost: 45 },
  { id: 'bike-electrique', mode: 'bike', name: 'Vélo électrique', introYear: 2015, speed: 27, capacity: 10, kind: 'passengers', price: 4200, runCost: 18 },
  { id: 'bike-triporteur', mode: 'bike', name: 'Triporteur cargo', introYear: 2022, speed: 22, capacity: 40, kind: 'freight', price: 14000, runCost: 40 },
  // ---------- PLANE ----------
  { id: 'plane-dc3', mode: 'plane', name: 'Douglas DC-3', introYear: 1950, speed: 290, capacity: 40, kind: 'passengers', price: 520000, runCost: 2400 },
  { id: 'plane-constellation', mode: 'plane', name: 'Lockheed Constellation', introYear: 1950, speed: 480, capacity: 60, kind: 'passengers', price: 880000, runCost: 3800 },
  { id: 'plane-caravelle', mode: 'plane', name: 'Caravelle', introYear: 1959, speed: 750, capacity: 80, kind: 'passengers', price: 1450000, runCost: 5200 },
  { id: 'plane-b707', mode: 'plane', name: 'Boeing 707', introYear: 1962, speed: 900, capacity: 140, kind: 'passengers', price: 2600000, runCost: 8200 },
  { id: 'plane-concorde', mode: 'plane', name: 'Concorde', introYear: 1976, speed: 2100, capacity: 100, kind: 'passengers', price: 6800000, runCost: 16000 },
  { id: 'plane-a320', mode: 'plane', name: 'Airbus A320', introYear: 1988, speed: 850, capacity: 180, kind: 'passengers', price: 4200000, runCost: 9800 },
  { id: 'plane-a380', mode: 'plane', name: 'Airbus A380', introYear: 2007, speed: 900, capacity: 520, kind: 'passengers', price: 9800000, runCost: 21000 },
  { id: 'plane-electrique', mode: 'plane', name: 'Avion électrique', introYear: 2035, speed: 700, capacity: 120, kind: 'passengers', price: 7200000, runCost: 6400 },
  { id: 'plane-cargo', mode: 'plane', name: 'Cargo aérien', introYear: 1965, speed: 800, capacity: 180, kind: 'freight', price: 3200000, runCost: 8800 },
  // ---------- SHIP ----------
  { id: 'ship-cargo-steam', mode: 'ship', name: 'Cargo à vapeur', introYear: 1950, speed: 35, capacity: 200, kind: 'freight', price: 480000, runCost: 2100 },
  { id: 'ship-liberty', mode: 'ship', name: 'Liberty Ship', introYear: 1950, speed: 40, capacity: 260, kind: 'freight', price: 620000, runCost: 2600 },
  { id: 'ship-container', mode: 'ship', name: 'Porte-conteneurs', introYear: 1972, speed: 50, capacity: 500, kind: 'freight', price: 1600000, runCost: 4600 },
  { id: 'ship-ferry', mode: 'ship', name: 'Ferry', introYear: 1982, speed: 55, capacity: 420, kind: 'passengers', price: 1400000, runCost: 4200 },
  { id: 'ship-cruise', mode: 'ship', name: 'Paquebot de croisière', introYear: 2005, speed: 60, capacity: 700, kind: 'passengers', price: 3200000, runCost: 7600 },
  { id: 'ship-modern', mode: 'ship', name: 'Navire moderne', introYear: 2018, speed: 65, capacity: 650, kind: 'freight', price: 2800000, runCost: 5200 },
  // ---------- HOVERCRAFT ----------
  { id: 'hover-srn1', mode: 'hovercraft', name: 'SRN1', introYear: 1959, speed: 90, capacity: 40, kind: 'passengers', price: 320000, runCost: 1400 },
  { id: 'hover-srn4', mode: 'hovercraft', name: 'SRN4', introYear: 1968, speed: 130, capacity: 180, kind: 'passengers', price: 980000, runCost: 3200 },
  { id: 'hover-1990', mode: 'hovercraft', name: 'Aéroglisseur 1990', introYear: 1990, speed: 120, capacity: 220, kind: 'passengers', price: 1300000, runCost: 3600 },
  { id: 'hover-electrique', mode: 'hovercraft', name: 'Aéroglisseur électrique', introYear: 2028, speed: 140, capacity: 240, kind: 'passengers', price: 1900000, runCost: 2700 },
  // ---------- TRAM ----------
  { id: 'tram-1950', mode: 'tram', name: 'Tramway 1950', introYear: 1950, speed: 45, capacity: 70, kind: 'passengers', price: 180000, runCost: 900 },
  { id: 'tram-pcc', mode: 'tram', name: 'PCC', introYear: 1965, speed: 60, capacity: 90, kind: 'passengers', price: 280000, runCost: 1200 },
  { id: 'tram-tfs', mode: 'tram', name: 'TFS', introYear: 1985, speed: 70, capacity: 150, kind: 'passengers', price: 520000, runCost: 1800 },
  { id: 'tram-citadis', mode: 'tram', name: 'Citadis', introYear: 2000, speed: 80, capacity: 200, kind: 'passengers', price: 880000, runCost: 2400 },
  { id: 'tram-train', mode: 'tram', name: 'Tram-train', introYear: 2012, speed: 100, capacity: 170, kind: 'passengers', price: 1200000, runCost: 2600 },
  { id: 'tram-autonome', mode: 'tram', name: 'Tram autonome', introYear: 2033, speed: 85, capacity: 220, kind: 'passengers', price: 1500000, runCost: 1900 },
  // ---------- AIRSHIP ----------
  { id: 'airship-zeppelin', mode: 'airship', name: 'Dirigeable Zeppelin', introYear: 1950, speed: 120, capacity: 80, kind: 'passengers', price: 620000, runCost: 2800 },
  { id: 'airship-lz', mode: 'airship', name: 'Dirigeable LZ', introYear: 1950, speed: 130, capacity: 120, kind: 'passengers', price: 820000, runCost: 3200 },
  { id: 'airship-nt', mode: 'airship', name: 'Zeppelin NT', introYear: 2005, speed: 130, capacity: 140, kind: 'passengers', price: 1100000, runCost: 3000 },
  { id: 'airship-cargo', mode: 'airship', name: 'Dirigeable cargo', introYear: 2010, speed: 110, capacity: 320, kind: 'freight', price: 1400000, runCost: 3600 },
  { id: 'airship-solaire', mode: 'airship', name: 'Dirigeable solaire', introYear: 2032, speed: 150, capacity: 260, kind: 'passengers', price: 2400000, runCost: 2200 },
  // ---------- MONORAIL ----------
  { id: 'monorail-1964', mode: 'monorail', name: 'Monorail 1964', introYear: 1964, speed: 100, capacity: 180, kind: 'passengers', price: 1200000, runCost: 2800 },
  { id: 'monorail-1985', mode: 'monorail', name: 'Monorail 1985', introYear: 1985, speed: 130, capacity: 260, kind: 'passengers', price: 1900000, runCost: 3600 },
  { id: 'monorail-cargo', mode: 'monorail', name: 'Monorail cargo', introYear: 1995, speed: 120, capacity: 340, kind: 'freight', price: 2400000, runCost: 4200 },
  { id: 'monorail-maglev', mode: 'monorail', name: 'Maglev', introYear: 2005, speed: 430, capacity: 340, kind: 'passengers', price: 4200000, runCost: 6800 },
  { id: 'monorail-scmaglev', mode: 'monorail', name: 'SCMaglev', introYear: 2025, speed: 500, capacity: 400, kind: 'passengers', price: 6200000, runCost: 8600 },
  { id: 'monorail-2040', mode: 'monorail', name: 'Monorail 2040', introYear: 2040, speed: 460, capacity: 470, kind: 'passengers', price: 7400000, runCost: 7400 },
];

export const DIFFICULTY_INFO: Record<Difficulty, { build: number; interest: number; breakdown: number; revenue: number; label: string }> = {
  easy: { build: 0.8, interest: 0.02, breakdown: 0.0, revenue: 1.1, label: 'Facile' },
  medium: { build: 1.0, interest: 0.04, breakdown: 0.0025, revenue: 1.0, label: 'Moyen' },
  hard: { build: 1.25, interest: 0.07, breakdown: 0.008, revenue: 0.9, label: 'Difficile' },
};

export const LANG_CURRENCY_DEFAULT: Record<Lang, Currency> = {} as Record<Lang, Currency>;

export const SCENARIOS: Scenario[] = [
  {
    id: 'intercites-1981',
    name: 'Grande Ligne Intercités 1981',
    description: 'Reliez les grandes villes d’un pays tempéré naissant. Le TGV vient d’entrer en service : prenez de vitesse la concurrence automobile.',
    size: 128, seed: 1981, climate: 'temperate', landform: 'original', relief: 'flat',
    rivers: true, waterRatio: 0.14, townDensity: 4, industryDensity: 3, startYear: 1981, cash: 600000,
  },
  {
    id: 'bassin-siderurgique-1950',
    name: 'Bassin Sidérurgique 1950',
    description: 'Un bassin industriel dense, riche en charbon et en fer. Construisez les chaînes lourdes : mines, aciérie, usine, villes.',
    size: 128, seed: 1950, climate: 'industrial', landform: 'continental', relief: 'hilly',
    rivers: false, waterRatio: 0.08, townDensity: 3, industryDensity: 5, startYear: 1950, cash: 450000,
  },
  {
    id: 'archipel-2000',
    name: 'Archipel Insulaire 2000',
    description: 'Un chapelet d’îles subtropicales. Ferries, aéroglisseurs, avions et dirigeables seront vos meilleurs alliés.',
    size: 128, seed: 2000, climate: 'subtropical', landform: 'archipelago', relief: 'hilly',
    rivers: false, waterRatio: 0.55, townDensity: 3, industryDensity: 3, startYear: 2000, cash: 750000,
  },
];

export const MAP_SIZES = [64, 128, 256, 512];
export const DENSITY_LABELS = ['Aucune', 'Très faible', 'Faible', 'Normale', 'Élevée', 'Très élevée'];
export const DENSITY_KEYS = ['dNone', 'dVeryLow', 'dLow', 'dNormal', 'dHigh', 'dVeryHigh'];
export function densityLabel(i: number): string {
  return t(DENSITY_KEYS[Math.max(0, Math.min(DENSITY_KEYS.length - 1, i))]);
}

// --- Générateurs de noms ---
const TOWN_STEMS = ['Aube', 'Beau', 'Clair', 'Doux', 'Fon', 'Gran', 'Hau', 'Jour', 'Lon', 'Mar', 'Nov', 'Pier', 'Roc', 'Sau', 'Trem', 'Val', 'Ver', 'Yvo', 'Cel', 'Ebr', 'Flor', 'Gil', 'Hél', 'Is', 'Luc', 'Max', 'Nin', 'Oli', 'Pral', 'Quer', 'Ron', 'Sél', 'Thé', 'Urb', 'Vinc', 'Wil', 'Xav', 'Yann', 'Zoé'];
const TOWN_ENDINGS = ['ville', 'bourg', 'mont', 'court', 'ières', 'ange', 'ac', 'on', 'ay', 'euil', 'igny', 'an', 'es', 'ot', 'el', 'ade', 'our', 'ey', 'elle', 'ence'];
const PLACES = ['Valmorin', 'Auréac', 'Belrive', 'Clermont', 'Fontenay', 'Rochefort', 'Miraval', 'Sainte-Colombe', 'Lonvillers', 'Tramelan', 'Pierrefonds', 'Verdelais', 'Ombrune', 'Célestin', 'Montségur', 'Hautefort', 'Novalaise', 'Sarlande', 'Yssingeaux', 'Cornouaille'];

let nameCounter = 0;
export function genTownName(rng: { pick<T>(a: T[]): T }): string {
  nameCounter++;
  if (rng.pick([0, 1, 2, 3]) === 0) {
    const base = rng.pick(PLACES);
    const suffix = rng.pick(['-sur-Mer', '-en-Val', '-les-Bains', '-le-Château', '-du-Lac', '-lès-Mines', '-des-Prés', '-sur-Rive']);
    return base.replace(/[a-zà-ÿ]+$/, '') ? base + suffix : base;
  }
  const a = rng.pick(TOWN_STEMS);
  const b = rng.pick(TOWN_ENDINGS);
  if (rng.pick([0, 1]) === 0) return a + b;
  return 'Saint-' + a + (rng.pick([0, 1]) ? '-' + b : '');
}

export function genCompanyName(year: number, rng: { pick<T>(a: T[]): T }): string {
  const place = rng.pick(PLACES);
  const surname = rng.pick(['Moreau', 'Lefebvre', 'Durand', 'Bertrand', 'Girard', 'Fontaine', 'Mercier', 'Chevalier', 'Lemoine', 'Perrin']);
  const list = year < 1970
    ? [`Compagnie des Transports de ${place}`, `Chemins de Fer de ${place}`, `Établissements ${surname}`, `Société des Tramways de ${place}`, `Transports ${surname} & Fils`]
    : year < 2000
      ? [`Transports Réunis de ${place}`, `Groupe ${surname}`, `Lignes Express ${place}`, `Compagnie Générale de Transport ${place}`, `Société ${surname} Logistics`]
      : [`Kervan ${place} Mobility`, `${place} Express`, `Réseau ${place}`, `Alliance Transport ${place}`, `Nova Trans ${place}`];
  return rng.pick(list);
}

const MALE_NAMES = ['Henri', 'Louis', 'Marcel', 'Pierre', 'Jacques', 'André', 'Émile', 'Gaston', 'Lucien', 'Charles', 'Antoine', 'Julien', 'Thomas', 'Lucas', 'Hugo', 'Arthur', 'Léon', 'Victor', 'Étienne', 'Paul'];
const FEMALE_NAMES = ['Jeanne', 'Marguerite', 'Louise', 'Suzanne', 'Yvette', 'Denise', 'Monique', 'Claire', 'Isabelle', 'Sophie', 'Camille', 'Léa', 'Manon', 'Élise', 'Chloé', 'Inès', 'Agnès', 'Colette', 'Simone', 'Hélène'];
const LAST_NAMES = ['Moreau', 'Lefebvre', 'Durand', 'Bertrand', 'Roux', 'Vincent', 'Fournier', 'Girard', 'Bonnet', 'Dupont', 'Lambert', 'Fontaine', 'Rousseau', 'Mercier', 'Blanc', 'Garnier', 'Chevalier', 'François', 'Legrand', 'Perrin'];

export function genCeoName(gender: 'male' | 'female', rng: { pick<T>(a: T[]): T }): string {
  return `${rng.pick(gender === 'male' ? MALE_NAMES : FEMALE_NAMES)} ${rng.pick(LAST_NAMES)}`;
}

export function randomPortrait(rng: { int(a: number, b: number): number }): import('./types').PortraitConfig {
  return {
    skin: rng.int(0, 4),
    jaw: rng.int(0, 3),
    hairStyle: rng.int(0, 5),
    hairColor: rng.int(0, 6),
    eyeShape: rng.int(0, 3),
    irisColor: rng.int(0, 4),
    nose: rng.int(0, 3),
    mouth: rng.int(0, 4),
    facialHair: rng.int(0, 5),
    glasses: rng.int(0, 4),
    suit: rng.int(0, 3),
    tie: rng.int(0, 5),
  };
}

export const GRADES: { min: number; name: string; key: string }[] = [
  { min: 850, name: 'Magnat Suprême', key: 'gradeSupremeMagnate' },
  { min: 700, name: 'Tycoon Ferroviaire', key: 'gradeRailTycoon' },
  { min: 550, name: 'Magnat du Transport', key: 'gradeTransportMagnate' },
  { min: 400, name: 'Directeur Régional', key: 'gradeRegionalDirector' },
  { min: 250, name: 'Chef de Gare', key: 'gradeStationMaster' },
  { min: 100, name: 'Contremaître', key: 'gradeForeman' },
  { min: 0, name: 'Apprenti Ferroviaire', key: 'gradeApprentice' },
];

export function gradeFor(score: number): string {
  const g = GRADES.find((x) => score >= x.min) || GRADES[GRADES.length - 1];
  return t(g.key) || g.name;
}

export function dateLabel(year: number, month: number, day: number): string {
  const months = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  return `${day} ${months[(month - 1) % 12]} ${year}`;
}

export const SCORE_GRADE_KEYS = GRADES;
