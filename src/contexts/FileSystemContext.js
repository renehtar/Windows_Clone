import { createContext, useContext } from 'react';

export const FileSystemContext = createContext(null);

export function useFileSystem() {
  const fileSystem = useContext(FileSystemContext);

  if (!fileSystem) {
    throw new Error('useFileSystem deve ser usado dentro de FileSystemContext.Provider.');
  }

  return fileSystem;
}
