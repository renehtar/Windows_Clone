import { describe, expect, it } from 'vitest';
import {
  File,
  createFileSystem,
  createFolder,
  deleteFolder,
  findObject,
} from './virtualFileSystem';

function buildFileSystem() {
  return createFileSystem({
    promptComponent: () => null,
    fileManagerComponent: () => null,
    imageComponent: () => null,
  });
}

describe('virtualFileSystem', () => {
  it('monta a árvore com caminhos absolutos', () => {
    const fileSystem = buildFileSystem();

    expect(fileSystem.rootFolder.path).toBe('C:');
    expect(fileSystem.defaultUser.path).toBe('C:\\Users\\renehtar');
    expect(fileSystem.defaultUser.subfolders[0].name).toBe('Acesso rápido');
  });

  it('usa as mesmas pastas no Acesso rápido e no usuário', () => {
    const fileSystem = buildFileSystem();
    const desktopByUser = fileSystem.defaultUser.subfolders.find(
      (folder) => folder.name === 'Área de trabalho'
    );
    const desktopByQuickAccess = fileSystem.defaultUser.subfolders
      .find((folder) => folder.name === 'Acesso rápido')
      .subfolders.find((folder) => folder.name === 'Área de trabalho');

    expect(desktopByQuickAccess).toBe(desktopByUser);
  });

  it('cria atalhos sem extensão no nome', () => {
    const file = new File({
      name: 'Prompt',
      extension: 'exe',
      content: () => null,
      size: 10,
    });

    expect(file.name).toBe('Prompt.exe');
    expect(file.createShortcut().name).toBe('Prompt');
    expect(file.createShortcut().isShortcut).toBe(true);
  });

  it('cria e remove pastas atualizando o caminho', () => {
    const fileSystem = buildFileSystem();
    const created = createFolder('teste', fileSystem.defaultUser);

    expect(created.path).toBe('C:\\Users\\renehtar\\teste');
    expect(findObject(fileSystem.rootFolder, 'teste', true)).toBe(created);
    expect(deleteFolder('teste', fileSystem.defaultUser)).toBe(created);
    expect(findObject(fileSystem.rootFolder, 'teste', true)).toBeNull();
  });

  it('não encontra arquivos ao buscar apenas pastas', () => {
    const fileSystem = buildFileSystem();
    const desktop = findObject(
      fileSystem.rootFolder,
      'Área de trabalho',
      true
    );
    const promptShortcut = desktop.files[0];

    expect(findObject(fileSystem.rootFolder, promptShortcut.name, true)).toBeNull();
  });
});
