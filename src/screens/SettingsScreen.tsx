import { t } from '../i18n';
import { APP_VERSION } from '../version';
import type { GameSettings } from '../types';
import type { Theme } from '../themes';
import SettingsPanel from '../components/SettingsPanel';

interface Props {
  settings: GameSettings;
  updateSettings: (p: Partial<GameSettings>) => void;
  customThemes: Theme[];
  setCustomThemes: (list: Theme[]) => void;
  onBack: () => void;
}

export default function SettingsScreen({ settings, updateSettings, customThemes, setCustomThemes, onBack }: Props) {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <header className="flex items-center justify-between border-b border-line px-5 py-3">
        <button className="btn btn-sm" onClick={onBack}>← {t('back')}</button>
        <h1 className="text-lg font-bold title-grad">⚙️ {t('settings')}</h1>
        <span className="chip">v{APP_VERSION}</span>
      </header>
      <div className="flex-1 overflow-y-auto p-5">
        <div className="mx-auto max-w-5xl">
          <SettingsPanel
            settings={settings}
            updateSettings={updateSettings}
            customThemes={customThemes}
            setCustomThemes={setCustomThemes}
          />
        </div>
      </div>
    </div>
  );
}
