const DEFAULT_FILE_ICON =
  'https://cdn1.iconfinder.com/data/icons/modifiers-add-on-1-1/48/Sed-24-512.png';
const DEFAULT_FOLDER_ICON =
  'https://cdn-icons-png.flaticon.com/512/62/62312.png';

const ICONS = {
  quickAccess:
    'https://pngfre.com/wp-content/uploads/star-png-image-pngfre-11-300x285.png',
  desktop:
    'https://winaero.com/blog/wp-content/uploads/2018/06/Desktop-icon-big-256.png',
  downloads: 'https://www.freeiconspng.com/uploads/downloads-icon-15.png',
  documents:
    'https://w7.pngwing.com/pngs/521/255/png-transparent-computer-icons-data-file-document-file-format-others-thumbnail.png',
  images:
    'https://winaero.com/blog/wp-content/uploads/2019/09/Photos-app-icon-256-colorful.png',
  prompt:
    'https://images.freeimages.com/fic/images/icons/127/sleek_xp_software/300/command_prompt.png',
  explorer:
    'https://upload.wikimedia.org/wikipedia/commons/9/9d/Windows_10_File_Explorer_icon.png',
  wallpaperWindows11: '/wallpapers/windows-11.svg',
  wallpaperLake: '/wallpapers/lake.svg',
};

let fallbackIdCounter = 0;

/**
 * Gera IDs únicos para pastas, arquivos e janelas.
 * `crypto.randomUUID` evita colisões; o fallback cobre navegadores antigos.
 */
export function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  fallbackIdCounter += 1;
  return `id-${Date.now().toString(36)}-${fallbackIdCounter}`;
}

export class Folder {
  constructor(name, icon) {
    this.name = name;
    this.icon = icon || DEFAULT_FOLDER_ICON;
    this.type = 'folder';
    this.subfolders = [];
    this.files = [];
    this.path = '';
    this.parent = null;
    this.id = generateId();
  }

  /**
   * Adiciona uma pasta (ou lista de pastas). A mesma instância pode aparecer
   * em dois lugares (atalho "Acesso rápido"). Use `preserveParent` para não
   * sobrescrever o pai "real" da pasta compartilhada.
   */
  addSubfolder(subfolders, { preserveParent = false } = {}) {
    const items = Array.isArray(subfolders) ? subfolders : [subfolders];

    for (const item of items) {
      if (!item) {
        throw new Error('addSubfolder recebeu uma pasta inválida.');
      }

      if (this.subfolders.includes(item)) {
        continue;
      }

      if (!preserveParent) {
        item.parent = this;
      }

      this.subfolders.push(item);
    }

    return this;
  }

  removeSubfolder(subfolder) {
    const index = this.subfolders.findIndex(
      (item) =>
        item === subfolder ||
        item.name.toLowerCase() === String(subfolder).toLowerCase()
    );

    if (index === -1) {
      return null;
    }

    const [removed] = this.subfolders.splice(index, 1);

    if (removed.parent === this) {
      removed.parent = null;
    }

    return removed;
  }

  addFile(file) {
    const items = Array.isArray(file) ? file : [file];

    for (const item of items) {
      if (!item) {
        throw new Error('addFile recebeu um arquivo inválido.');
      }

      if (!this.files.includes(item)) {
        this.files.push(item);
      }
    }

    return this;
  }

  setPath(parentPath) {
    this.path = parentPath ? `${parentPath}\\${this.name}` : this.name;

    for (const subfolder of this.subfolders) {
      subfolder.setPath(this.path);
    }
  }
}

export class File {
  constructor({
    name,
    extension = '',
    content = null,
    icon = null,
    size = 0,
    isShortcut = false,
    contentProps = {},
  }) {
    const shouldAppendExtension = extension && !isShortcut;

    this.name = shouldAppendExtension ? `${name}.${extension}` : name;
    this.extension = extension;
    this.content = content;
    this.contentProps = contentProps;
    this.icon = icon || DEFAULT_FILE_ICON;
    this.size = size;
    this.type = 'file';
    this.windows = [];
    this.isShortcut = isShortcut;
    this.id = generateId();
  }

  createShortcut() {
    const extensionSuffix = this.extension
      ? `.${this.extension.toLowerCase()}`
      : '';
    const baseName = this.name.toLowerCase().endsWith(extensionSuffix)
      ? this.name.slice(0, this.name.length - extensionSuffix.length)
      : this.name;

    return new File({
      name: baseName,
      extension: this.extension,
      content: this.content,
      contentProps: this.contentProps,
      icon: this.icon,
      size: this.size,
      isShortcut: true,
    });
  }
}

export function findChildrenFolder(currentFolder, targetName) {
  if (!currentFolder || !targetName) {
    return null;
  }

  const normalizedName = String(targetName).toLowerCase();

  return (
    currentFolder.subfolders.find(
      (subfolder) => subfolder.name.toLowerCase() === normalizedName
    ) || null
  );
}

/**
 * Busca por nome em toda a árvore. Use apenas para buscas globais
 * (por exemplo, localizar a pasta da Área de trabalho na inicialização).
 * Para navegação, prefira a referência direta da pasta atual: nomes podem
 * se repetir em ramos diferentes ("Acesso rápido" compartilha pastas).
 */
export function findObject(folder, targetName, isFolder = false) {
  if (!folder || targetName === undefined || targetName === null) {
    return null;
  }

  const normalizedName = String(targetName).toLowerCase();

  if (isFolder && folder.name.toLowerCase() === normalizedName) {
    return folder;
  }

  if (!isFolder) {
    const foundFile = folder.files.find(
      (file) => file.name.toLowerCase() === normalizedName
    );

    if (foundFile) {
      return foundFile;
    }
  }

  for (const subfolder of folder.subfolders) {
    const foundObject = findObject(subfolder, targetName, isFolder);

    if (foundObject) {
      return foundObject;
    }
  }

  return null;
}

export function createFolder(folderName, currentFolder) {
  const newFolder = new Folder(folderName);
  currentFolder.addSubfolder(newFolder);
  newFolder.setPath(currentFolder.path);
  return newFolder;
}

export function deleteFolder(folderName, currentFolder) {
  return currentFolder.removeSubfolder(folderName);
}

/**
 * Monta a árvore de arquivos usada pela simulação. Recebe os componentes
 * de UI por injeção para que este módulo continue puro e testável.
 */
export function createFileSystem({
  promptComponent,
  fileManagerComponent,
  imageComponent,
}) {
  if (!promptComponent || !fileManagerComponent || !imageComponent) {
    throw new Error('createFileSystem precisa dos componentes de aplicativo.');
  }

  const rootFolder = new Folder('C:');
  const usersFolder = new Folder('Users');
  const userFolder = new Folder('renehtar');
  const quickAccessFolder = new Folder('Acesso rápido', ICONS.quickAccess);
  const desktopFolder = new Folder('Área de trabalho', ICONS.desktop);
  const downloadsFolder = new Folder('Downloads', ICONS.downloads);
  const documentsFolder = new Folder('Documentos', ICONS.documents);
  const imagesFolder = new Folder('Imagens', ICONS.images);

  const promptFile = new File({
    name: 'Prompt',
    extension: 'exe',
    content: promptComponent,
    icon: ICONS.prompt,
    size: 1024,
  });
  const explorerFile = new File({
    name: 'Explorador de Arquivos',
    extension: 'exe',
    content: fileManagerComponent,
    icon: ICONS.explorer,
    size: 2048,
  });

  const backgroundFiles = [
    new File({
      name: 'background Windows 11',
      extension: 'png',
      content: imageComponent,
      contentProps: {
        src: ICONS.wallpaperWindows11,
        alt: 'background Windows 11',
      },
      icon: ICONS.wallpaperWindows11,
      size: 2048,
    }),
    new File({
      name: 'background rio em meio a floresta',
      extension: 'png',
      content: imageComponent,
      contentProps: {
        src: ICONS.wallpaperLake,
        alt: 'background rio em meio a floresta',
      },
      icon: ICONS.wallpaperLake,
      size: 2048,
    }),
  ];

  rootFolder.addSubfolder(usersFolder);
  usersFolder.addSubfolder(userFolder);

  // A primeira pasta do usuário é a visão de "Acesso rápido" usada pelo Explorer.
  userFolder.addSubfolder([
    quickAccessFolder,
    desktopFolder,
    downloadsFolder,
    documentsFolder,
    imagesFolder,
  ]);

  // As mesmas instâncias aparecem no Acesso rápido. O Explorer e o Prompt
  // compartilham estado, então alterações em uma visão aparecem na outra.
  // O pai continua sendo o usuário: `cd ..` na Área de trabalho volta para
  // `C:\Users\renehtar`, e não para a pasta virtual de acesso rápido.
  quickAccessFolder.addSubfolder(
    [desktopFolder, downloadsFolder, documentsFolder, imagesFolder],
    { preserveParent: true }
  );

  downloadsFolder.addSubfolder([
    new Folder('pasta CMD teste 1'),
    new Folder('pasta-CMD-teste-2'),
    new Folder('pasta_CMD_teste_3'),
  ]);

  downloadsFolder.addFile(
    new File({
      name: 'arquivo teste',
      extension: 'exe',
      content: fileManagerComponent,
      size: 2048,
    })
  );

  documentsFolder.addFile([promptFile, explorerFile]);
  imagesFolder.addFile(backgroundFiles);

  desktopFolder.addFile([
    promptFile.createShortcut(),
    explorerFile.createShortcut(),
  ]);

  rootFolder.setPath('');

  return {
    rootFolder,
    defaultUser: userFolder,
    findObject,
    findChildrenFolder,
    createFolder,
    deleteFolder,
  };
}

export { DEFAULT_FILE_ICON, DEFAULT_FOLDER_ICON, ICONS };
