import { createContext, useContext } from 'react';

export const StartWindowsContext = createContext(null);

export function useStartWindows() {
  const context = useContext(StartWindowsContext);

  if (!context) {
    throw new Error('useStartWindows deve ser usado dentro de StartWindowsProvider.');
  }

  return context;
}
