import { useMemo, useState } from 'react';
import { StartWindowsContext } from './StartWindowsContext';

export default function StartWindowsProvider({ children }) {
  const [isActive, setIsActive] = useState(true);
  const value = useMemo(() => ({ isActive, setIsActive }), [isActive]);

  return (
    <StartWindowsContext.Provider value={value}>
      {children}
    </StartWindowsContext.Provider>
  );
}
