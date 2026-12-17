import { useCallback, useEffect, useMemo, useState } from 'react';
import type { GameSettings, GameState, Scenario } from './types';
import type { Lang, EngineKind } from './types';
import { THEMES, applyTheme, allThemes, getActiveThemeId, loadCustomThemes, saveCustomThemes, setActiveThemeId, type Theme } from './themes';
import { isRtl, setLang } from './i18n';
import { Engine, makeDefaultCompany } from './game/sim';
import { createNewGame } from './game/mapgen';
import { SCENARIOS, genCeoName, genCompanyName, randomPortrait } from './data';
import { RNG } from './utils/rng';
import Home from './screens/Home';
import NewGame from './screens/NewGame';
import Scenarios from './screens/Scenarios';
import LoadScreen from './screens/LoadScreen';
import EditorScreen from './screens/EditorScreen';
import TutorialScreen from './screens/TutorialScreen';
import SettingsScreen from './screens/SettingsScreen';
import LegalScreen from './screens/LegalScreen';
import GameScreen from './screens/GameScreen';

export type Screen =
  | 'home' | 'new' | 'scenarios' | 'load' | 'editor' | 'tutorial' | 'settings' | 'legal' | 'game';

const SETTINGS_KEY = 'kervan-settings';

const DEFAULT_SETTINGS: GameSettings = {
  themeId: getActiveThemeId(),
  lang: 'fr',
  currency: 'EUR',
  difficulty: 'medium',
  engine: '3d',
  grid: false,
  contours: false,
  volume: 0.45,
  uiScale: 1,
  reduceMotion: false,
  quality: 'high',
  autosaveOnExit: true,
  pauseOnBlur: false,
};

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const merged = { ...DEFAULT_SETTINGS, ...parsed };
    if (typeof merged.uiScale !== 'number' || merged.uiScale < 0.75 || merged.uiScale > 1.35) merged.uiScale = 1;
    return merged;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function persistSettings(s: GameSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* stockage indisponible */
  }
}

const START_CASH: Record<string, number> = { easy: 750000, medium: 550000, hard: 350000 };

export default function App() {
  const [settings, setSettings] = useState<GameSettings>(() => {
    const s = loadSettings();
    setLang(s.lang as Lang);
    return s;
  });
  const [customThemes, setCustomThemesState] = useState<Theme[]>(() => loadCustomThemes());
  const [screen, setScreen] = useState<Screen>('home');
  const [preset, setPreset] = useState<Scenario | null>(null);
  const [engine, setEngine] = useState<Engine | null>(null);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    if (patch.lang) setLang(patch.lang as Lang);
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const setCustomThemes = useCallback((list: Theme[]) => {
    setCustomThemesState(list);
    saveCustomThemes(list);
  }, []);

  // Applique thème + langue à chaque changement
  useEffect(() => {
    persistSettings(settings);
    setLang(settings.lang as Lang);
    const themes = allThemes(customThemes);
    const theme = themes.find((t) => t.id === settings.themeId) || THEMES[0];
    applyTheme(theme);
    setActiveThemeId(theme.id);
    document.documentElement.lang = settings.lang;
    document.documentElement.dir = isRtl(settings.lang as Lang) ? 'rtl' : 'ltr';
    document.documentElement.style.zoom = String(settings.uiScale);
    document.documentElement.dataset.reduceMotion = settings.reduceMotion ? 'true' : 'false';
  }, [settings, customThemes]);

  const navigate = useCallback((s: Screen) => {
    if (s === 'new') setPreset(null);
    setScreen(s);
  }, []);

  const startGame = useCallback((state: GameState) => {
    state.mode = 'game';
    setEngine(new Engine(state));
    setScreen('game');
  }, []);

  const loadGameState = useCallback((state: GameState) => {
    state.mode = 'game';
    setEngine(new Engine(state));
    setScreen('game');
  }, []);

  const quickStart = useCallback(() => {
    const rng = new RNG((Date.now() & 0xffffffff) >>> 0);
    const seed = rng.int(1, 999999);
    const gender = rng.chance(0.5) ? 'male' : 'female';
    const company = makeDefaultCompany();
    company.name = genCompanyName(1950, rng);
    company.ceoName = genCeoName(gender, rng);
    company.gender = gender;
    company.colorId = rng.int(0, 15);
    company.portrait = randomPortrait(rng);
    const opts = {
      size: 128, seed, climate: 'temperate' as const, landform: 'original' as const,
      relief: 'hilly' as const, rivers: true, waterRatio: 0.14, townDensity: 4, industryDensity: 3,
    };
    const state = createNewGame(opts, company, 1950, START_CASH[settings.difficulty], settings.difficulty);
    startGame(state);
  }, [settings.difficulty, startGame]);

  const onScenarioPicked = useCallback((sc: Scenario) => {
    setPreset(sc);
    setScreen('new');
  }, []);

  const exitToHome = useCallback(() => {
    setEngine(null);
    setScreen('home');
  }, []);

  const content = useMemo(() => {
    switch (screen) {
      case 'home':
        return <Home onQuickStart={quickStart} onNavigate={navigate} />;
      case 'scenarios':
        return <Scenarios onPick={onScenarioPicked} onBack={() => navigate('home')} />;
      case 'new':
        return (
          <NewGame
            preset={preset}
            difficulty={settings.difficulty}
            engineKind={settings.engine as EngineKind}
            onStart={startGame}
            onBack={() => navigate(preset ? 'scenarios' : 'home')}
          />
        );
      case 'load':
        return <LoadScreen onLoad={loadGameState} onBack={() => navigate('home')} />;
      case 'editor':
        return <EditorScreen engineKind={settings.engine as EngineKind} grid={settings.grid} contours={settings.contours} quality={settings.quality} onPlay={startGame} onBack={() => navigate('home')} />;
      case 'tutorial':
        return <TutorialScreen onBack={() => navigate('home')} />;
      case 'settings':
        return (
          <SettingsScreen
            settings={settings}
            updateSettings={updateSettings}
            customThemes={customThemes}
            setCustomThemes={setCustomThemes}
            onBack={() => navigate('home')}
          />
        );
      case 'legal':
        return <LegalScreen onBack={() => navigate('home')} />;
      case 'game':
        return engine ? (
          <GameScreen
            engine={engine}
            settings={settings}
            updateSettings={updateSettings}
            customThemes={customThemes}
            setCustomThemes={setCustomThemes}
            onExit={exitToHome}
          />
        ) : null;
      default:
        return null;
    }
  }, [screen, engine, preset, settings, customThemes, updateSettings, setCustomThemes, navigate, quickStart, startGame, loadGameState, onScenarioPicked, exitToHome]);

  return <div className="h-full w-full">{content}</div>;
}
