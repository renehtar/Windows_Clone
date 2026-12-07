import FileManager from './components/fileManager/FileManager';
import ImageViewer from './components/imageViewer/ImageViewer';
import Prompt from './components/prompt/Prompt';
import { createFileSystem } from './fileSystem/virtualFileSystem';

/**
 * Injeção dos componentes de UI no sistema de arquivos virtual.
 * Mantém o módulo `virtualFileSystem` puro (sem imports de React/JSX).
 */
export function createAppFileSystem() {
  return createFileSystem({
    promptComponent: Prompt,
    fileManagerComponent: FileManager,
    imageComponent: ImageViewer,
  });
}
