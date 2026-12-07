import { createFolder, deleteFolder } from '../fileSystem/virtualFileSystem';

export const COMMAND_HELP = {
  color:
    'COLOR - Define as cores padrão do primeiro plano e da tela de fundo do console.',
  cls: 'CLS - Limpa a tela.',
  cd: 'CD - Exibe o nome do diretório atual ou faz alterações nele.',
  dir: 'DIR - Exibe uma lista de arquivos ou subdiretórios em um diretório.',
  mkdir: 'MKDIR - Cria um diretório.',
  rmdir: 'RMDIR - Remove um diretório.',
  help: 'HELP - Fornece informações de ajuda sobre comandos do Windows.',
};

/**
 * Quebra a linha em tokens preservando textos entre aspas.
 * Ex.: `mkdir "minha pasta"` => ["mkdir", "minha pasta"]
 */
export function tokenizeCommandLine(line) {
  const tokens = [];
  const matcher = /"([^"]*)"|'([^']*)'|([^\s]+)/g;
  let match = matcher.exec(line);

  while (match) {
    tokens.push(match[1] ?? match[2] ?? match[3]);
    match = matcher.exec(line);
  }

  return tokens;
}

/**
 * Separa comandos encadeados por `&` ou `&&`, ignorando `&` dentro de aspas.
 */
export function splitCommandLine(line) {
  const commands = [];
  let current = '';
  let quote = null;

  for (const character of line) {
    if (quote) {
      current += character;

      if (character === quote) {
        quote = null;
      }

      continue;
    }

    if (character === '"' || character === "'") {
      quote = character;
      current += character;
      continue;
    }

    if (character === '&') {
      if (current.trim()) {
        commands.push(current.trim());
      }

      current = '';
      continue;
    }

    current += character;
  }

  if (current.trim()) {
    commands.push(current.trim());
  }

  return commands;
}

/**
 * Resolve um caminho relativo ou absoluto a partir de uma pasta.
 * Aceita `..`, `\` e caminhos com a unidade (`C:\...`).
 */
export function resolveFolder(startFolder, rawPath, rootFolder) {
  if (!startFolder) {
    return null;
  }

  let current = startFolder;
  let path = String(rawPath ?? '').trim();

  if (!path) {
    return current;
  }

  const startsAtRoot = path.startsWith('\\') || path.startsWith('/');

  if (/^[a-zA-Z]:/.test(path)) {
    if (
      !rootFolder ||
      rootFolder.name.toLowerCase() !== path.slice(0, 2).toLowerCase()
    ) {
      return null;
    }

    current = rootFolder;
    path = path.slice(2);
  } else if (startsAtRoot) {
    if (!rootFolder) {
      return null;
    }

    current = rootFolder;
  }

  path = path.replace(/^[\\/]+/, '');

  for (const part of path.split(/[\\/]+/)) {
    if (!part || part === '.') {
      continue;
    }

    if (part === '..') {
      current = current.parent || current;
      continue;
    }

    const nextFolder = current.subfolders.find(
      (subfolder) => subfolder.name.toLowerCase() === part.toLowerCase()
    );

    if (!nextFolder) {
      return null;
    }

    current = nextFolder;
  }

  return current;
}

/**
 * Localiza um executável na pasta atual. Atalhos são salvos sem extensão
 * (ex.: "Prompt"), enquanto arquivos normais têm extensão (ex.: "Prompt.exe").
 */
export function findExecutable(folder, commandName) {
  if (!folder) {
    return null;
  }

  const normalized = String(commandName)
    .replace(/^["']|["']$/g, '')
    .toLowerCase();
  const baseName = normalized.endsWith('.exe')
    ? normalized.slice(0, -4)
    : normalized;

  return (
    folder.files.find((file) => {
      if (file.extension.toLowerCase() !== 'exe') {
        return false;
      }

      const fileName = file.name.toLowerCase();
      const fileBaseName = fileName.endsWith(`.${file.extension.toLowerCase()}`)
        ? fileName.slice(0, -(file.extension.length + 1))
        : fileName;

      return fileName === normalized || fileBaseName === baseName;
    }) || null
  );
}

/**
 * Cria diretórios (inclusive caminhos com `\`). Retorna uma lista de erros
 * estáveis para a camada de UI traduzir em mensagens.
 */
export function makeDirectories(folder, paths) {
  const errors = [];

  for (const rawPath of paths) {
    const cleanedPath = String(rawPath)
      .replace(/^["']|["']$/g, '')
      .trim();

    if (!cleanedPath) {
      errors.push('syntax');
      continue;
    }

    const parts = cleanedPath.split(/[\\/]+/).filter(Boolean);
    let current = folder;

    for (let index = 0; index < parts.length; index += 1) {
      const part = parts[index];
      const isLastPart = index === parts.length - 1;

      if (part === '..') {
        current = current.parent;

        if (!current) {
          errors.push('notFound');
          break;
        }

        continue;
      }

      if (part === '.') {
        continue;
      }

      const existingFolder = current.subfolders.find(
        (subfolder) => subfolder.name.toLowerCase() === part.toLowerCase()
      );

      if (existingFolder) {
        if (isLastPart) {
          errors.push(`exists:${part}`);
        }

        current = existingFolder;
        continue;
      }

      current = createFolder(part, current);
    }
  }

  return errors;
}

/**
 * Remove diretórios por nome ou caminho relativo (`a\b`).
 */
export function removeDirectories(folder, paths) {
  const errors = [];

  for (const rawPath of paths) {
    const cleanedPath = String(rawPath)
      .replace(/^["']|["']$/g, '')
      .trim();

    if (!cleanedPath) {
      errors.push('syntax');
      continue;
    }

    const parts = cleanedPath.split(/[\\/]+/).filter(Boolean);
    const folderName = parts.pop();
    let parent = folder;

    for (const part of parts) {
      parent = parent.subfolders.find(
        (subfolder) => subfolder.name.toLowerCase() === part.toLowerCase()
      );

      if (!parent) {
        break;
      }
    }

    if (!parent || !folderName || !deleteFolder(folderName, parent)) {
      errors.push(`notFound:${cleanedPath}`);
    }
  }

  return errors;
}

/**
 * Lista o conteúdo da pasta com ordem determinística (pastas e arquivos
 * ordenados por nome, ignorando diferença de maiúsculas/minúsculas).
 */
export function listFolderContents(folder) {
  if (!folder) {
    return [];
  }

  const sortByName = (first, second) =>
    first.name.localeCompare(second.name, 'pt-BR', { sensitivity: 'base' });

  return [
    ...[...folder.subfolders].sort(sortByName),
    ...[...folder.files].sort(sortByName),
  ];
}

export function folderErrorToMessage(error) {
  if (error === 'syntax') {
    return 'A sintaxe do comando está incorreta.';
  }

  if (error.startsWith('exists:')) {
    return `Já existe uma subpasta ou um arquivo ${error.slice('exists:'.length)}.`;
  }

  return 'O sistema não pode encontrar o arquivo especificado.';
}
