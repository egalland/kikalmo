'use client';

import {createContext, useContext, useEffect, useState, type ReactNode} from 'react';
import {Monitor, Moon, Sun} from 'lucide-react';
import {colorModeKey, darkQuery, normalizeMode, resolvedTheme, type ColorMode} from '../../lib/color-mode';

type Appearance = {mode: ColorMode; dark: boolean; choose: (value: ColorMode) => void};
const AppearanceContext = createContext<Appearance | null>(null);

export function ColorModeProvider({children}: {children: ReactNode}) {
  const [mode, setMode] = useState<ColorMode>('system');
  const [darkSystem, setDarkSystem] = useState<boolean | null>(null);
  const theme = resolvedTheme(mode, !!darkSystem);

  useEffect(() => {
    if (darkSystem !== null) document.documentElement.dataset.theme = theme;
  }, [theme, darkSystem]);

  useEffect(() => {
    const media = window.matchMedia(darkQuery);
    function syncSystem() { setDarkSystem(media.matches); }
    function syncPreference() {
      try { setMode(normalizeMode(localStorage.getItem(colorModeKey))); }
      catch { /* Device settings still work when storage is disabled. */ }
    }
    function storage(event: StorageEvent) {
      if (event.key === colorModeKey || event.key === null) syncPreference();
    }
    syncSystem();
    syncPreference();
    media.addEventListener('change', syncSystem);
    window.addEventListener('storage', storage);
    return () => {
      media.removeEventListener('change', syncSystem);
      window.removeEventListener('storage', storage);
    };
  }, []);

  function choose(value: ColorMode) {
    setMode(value);
    try {
      if (value === 'system') localStorage.removeItem(colorModeKey);
      else localStorage.setItem(colorModeKey, value);
    } catch { /* Keep the choice active for this page. */ }
  }

  return <AppearanceContext.Provider value={{mode, dark:theme==='dark', choose}}>
    {children}
  </AppearanceContext.Provider>;
}

export function ColorModeSwitch() {
  const {dark,choose} = useContext(AppearanceContext)!;
  return <button type="button" className="theme-switch" role="switch" aria-checked={dark}
    onClick={event=>{event.stopPropagation();choose(dark?'light':'dark');}}>
    <Moon size={18} aria-hidden="true"/>Mode sombre<i aria-hidden="true"/>
  </button>;
}

const options = [
  {value:'light', label:'Clair', Icon:Sun},
  {value:'dark', label:'Sombre', Icon:Moon},
  {value:'system', label:'Système', Icon:Monitor},
] as const;

export function ColorModeSettings() {
  const {mode,choose} = useContext(AppearanceContext)!;
  return <section className="appearance-settings">
    <h2 id="appearance-label">Apparence</h2>
    <div role="group" aria-labelledby="appearance-label">
      {options.map(({value,label,Icon})=><button type="button" key={value}
        aria-pressed={mode===value} onClick={()=>choose(value)}>
        <Icon size={17} aria-hidden="true"/>{label}
      </button>)}
    </div>
  </section>;
}
