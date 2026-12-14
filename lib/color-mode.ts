export type ColorMode = 'light' | 'dark' | 'system';
export const colorModeKey = 'kikalmo-color-mode';
export const darkQuery = '(prefers-color-scheme: dark)';

export function normalizeMode(value: string | null): ColorMode {
  return value === 'light' || value === 'dark' ? value : 'system';
}

export function resolvedTheme(mode: ColorMode, darkSystem: boolean) {
  return (mode === 'system' ? darkSystem : mode === 'dark') ? 'dark' : 'light';
}

// Set the initial colour before paint, including on a cold PWA launch.
// The script is static. No user-provided strings are inserted into the HTML.
export const colorModeBoot = `(function(){
  var saved;
  try {saved=localStorage.getItem('${colorModeKey}')} catch(e){}
  document.documentElement.dataset.theme=saved==='dark'||saved!=='light'&&matchMedia('${darkQuery}').matches?'dark':'light';
})();`;
