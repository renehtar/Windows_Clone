import { describe, expect, it } from 'vitest';
import { createFileSystem } from '../fileSystem/virtualFileSystem';
import {
  findExecutable,
  folderErrorToMessage,
  listFolderContents,
  makeDirectories,
  removeDirectories,
  resolveFolder,
  splitCommandLine,
  tokenizeCommandLine,
} from './promptCommands';

function buildFileSystem() {
  return createFileSystem({
    promptComponent: () => null,
    fileManagerComponent: () => null,
    imageComponent: () => null,
  });
}

describe('promptCommands', () => {
  it('tokeniza preservando textos entre aspas', () => {
    expect(tokenizeCommandLine('mkdir "minha pasta"')).toEqual([
      'mkdir',
      'minha pasta',
    ]);
  });

  it('separa comandos encadeados por & e &&', () => {
    expect(splitCommandLine('dir && cls & help')).toEqual([
      'dir',
      'cls',
      'help',
    ]);
    expect(splitCommandLine('mkdir "a&b" & cls')).toEqual([
      'mkdir "a&b"',
      'cls',
    ]);
  });

  it('resolve caminhos relativos, absolutos e ..', () => {
    const fileSystem = buildFileSystem();
    const { defaultUser, rootFolder } = fileSystem;
    const desktop = defaultUser.subfolders.find(
      (folder) => folder.name === 'Área de trabalho'
    );

    expect(resolveFolder(desktop, '..', rootFolder)).toBe(defaultUser);
    expect(
      resolveFolder(desktop, 'C:\\Users\\renehtar\\Downloads', rootFolder)
        ?.name
    ).toBe('Downloads');
    expect(resolveFolder(desktop, '\\Users', rootFolder)?.name).toBe('Users');
    expect(resolveFolder(desktop, 'inexistente', rootFolder)).toBeNull();
  });

  it('encontra tanto o atalho quanto o executável com extensão', () => {
    const fileSystem = buildFileSystem();
    const desktop = fileSystem.defaultUser.subfolders.find(
      (folder) => folder.name === 'Área de trabalho'
    );

    expect(findExecutable(desktop, 'Prompt')?.name).toBe('Prompt');
    expect(findExecutable(desktop, 'Prompt.exe')?.name).toBe('Prompt');
    expect(findExecutable(desktop, 'Explorador de Arquivos.exe')?.name).toBe(
      'Explorador de Arquivos'
    );
    expect(findExecutable(desktop, 'inexistente.exe')).toBeNull();
  });

  it('cria diretórios inclusive com caminho aninhado', () => {
    const fileSystem = buildFileSystem();
    const { defaultUser } = fileSystem;

    expect(makeDirectories(defaultUser, ['a\\b', 'c'])).toEqual([]);
    expect(
      defaultUser.subfolders.find((folder) => folder.name === 'a')?.subfolders[0]
        .path
    ).toBe('C:\\Users\\renehtar\\a\\b');
    expect(makeDirectories(defaultUser, ['a'])).toEqual(['exists:a']);
  });

  it('remove diretórios por caminho e informa ausentes', () => {
    const fileSystem = buildFileSystem();
    const { defaultUser } = fileSystem;

    makeDirectories(defaultUser, ['a\\b']);
    expect(removeDirectories(defaultUser, ['a\\b'])).toEqual([]);
    expect(removeDirectories(defaultUser, ['a\\b'])).toEqual([
      'notFound:a\\b',
    ]);
  });

  it('lista pastas antes de arquivos em ordem alfabética', () => {
    const fileSystem = buildFileSystem();
    const documents = fileSystem.defaultUser.subfolders.find(
      (folder) => folder.name === 'Documentos'
    );
    const items = listFolderContents(documents);

    expect(items.map((item) => item.name)).toEqual([
      'Explorador de Arquivos.exe',
      'Prompt.exe',
    ]);
  });

  it('traduz erros de pasta para mensagens do Prompt', () => {
    expect(folderErrorToMessage('syntax')).toContain('sintaxe');
    expect(folderErrorToMessage('exists:teste')).toContain('Já existe');
    expect(folderErrorToMessage('notFound:teste')).toContain(
      'não pode encontrar'
    );
  });
});
