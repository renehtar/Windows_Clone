# Arquitetura

Documento técnico do Windows Clone. Ele descreve como o estado, o sistema de arquivos virtual, as janelas e os aplicativos conversam entre si.

## Visão geral

A aplicação é uma SPA React renderizada no navegador. Não há backend: o "sistema operacional" é simulado em memória e reiniciado a cada recarregamento da página.

```text
main.jsx
├── StartWindowsProvider        # tela de bloqueio/menu Iniciar
└── App.jsx                     # estado da sessão
    ├── FileSystemContext        # árvore de arquivos compartilhada
    ├── desktop                  # ícones + janelas + aviso de ativação
    ├── Taskbar                  # apps, prévias, relógio e Iniciar
    └── ModalStartWindows        # tela de bloqueio
```

## Stack e decisões

| Tecnologia | Papel |
| --- | --- |
| React 18 | Componentes funcionais, hooks e contextos |
| Vite 6 | Dev server (porta 3000), HMR e build |
| SCSS | Estilos globais e por componente |
| react-rnd | Arrastar, redimensionar e limitar janelas |
| @ant-design/icons | Ícones da interface |
| ESLint 9 | Análise estática com configuração flat |
| Vitest | Testes unitários dos módulos puros |

Decisões relevantes:

- JSX usa o transform automático do React 18; não é necessário importar `React`.
- O sistema de arquivos virtual não importa React nem componentes de UI. A injeção é feita em `src/appFileSystem.js`, evitando dependências circulares.
- O estado das janelas vive em `App`; os aplicativos recebem apenas `openWindow` e os dados necessários.
- Não há manipulação direta do DOM para estado de aplicação. Arraste de ícones, minimizar, maximizar e fechar passam pelo estado React.

## Estrutura de diretórios

```text
src/
├── components/
│   ├── activateWindows/        # aviso "Ativar o Windows"
│   ├── appShortcutTemplate/    # ícone da área de trabalho
│   ├── fileManager/            # Explorador de Arquivos
│   ├── folderView/             # lista de pastas/arquivos
│   ├── icon/                   # <img> com fallback
│   ├── imageViewer/            # visualizador de imagens
│   ├── modalStartWindows/      # tela de bloqueio
│   ├── prompt/                 # Prompt de Comando
│   ├── taskbar/                # barra de tarefas
│   ├── window/                 # janela arrastável
│   └── windowsHomeContent/     # conteúdo do menu Iniciar
├── contexts/
│   ├── FileSystemContext.js
│   ├── StartWindowsContext.js
│   └── StartWindowsProvider.jsx
├── fileSystem/
│   ├── virtualFileSystem.js
│   └── virtualFileSystem.test.js
├── utils/
│   ├── desktopLayout.js
│   ├── desktopLayout.test.js
│   ├── promptCommands.js
│   ├── promptCommands.test.js
│   └── windowsStartApps.js
├── appFileSystem.js
├── App.jsx
├── App.css
└── main.jsx
```

## Inicialização

1. `main.jsx` encontra `#root` e monta `StartWindowsProvider > App`.
2. `App` cria o sistema de arquivos uma única vez com `useState(() => createAppFileSystem())`.
3. `buildInitialApps` localiza a pasta **Área de trabalho** e transforma cada arquivo em um app com `windows: []` e `isPinned: true`.
4. Uma `ResizeObserver` mede `.desktop` e mantém `desktopSize` sincronizado; a taskbar fica fora dessa área, então as janelas nunca cobrem a barra.
5. `StartWindowsProvider` começa com `isActive = true`, exibindo a tela de bloqueio.

## Estado da sessão (`App.jsx`)

| Estado | Tipo | Responsabilidade |
| --- | --- | --- |
| `fileSystem` | objeto | Raiz, usuário padrão e helpers do sistema de arquivos |
| `apps` | array | Apps fixados e abertos, cada um com `windows` |
| `focusedApp` | objeto ou `null` | Ícone selecionado na área de trabalho |
| `activeWindowId` | string ou `null` | Janela em foco no momento |
| `isStartMenuOpen` | boolean | Menu Iniciar aberto/fechado |
| `iconOverrides` | objeto | Posição escolhida pelo usuário (`app.id -> slot`) |
| `desktopSize` | `{ width, height }` | Dimensões reais da área útil |

Formato de um app:

```js
{
  id, name, icon,
  content,           // componente React do aplicativo
  contentProps,      // props extras (ex.: src/alt de imagem)
  isPinned,          // aparece na área de trabalho e na taskbar
  windows: [{
    id,              // id único da janela
    title,
    contentComponent,
    contentProps,
    isMinimized,
  }],
}
```

### Abertura de janelas

`openWindow(file)`:

1. ignora arquivos sem conteúdo executável;
2. normaliza o nome removendo a extensão (`Prompt.exe` → `Prompt`);
3. cria um `windowId` único;
4. adiciona a janela ao app existente ou cria um app não fixado;
5. ativa a janela, limpa a seleção de ícone e fecha o menu Iniciar.

Isso permite abrir arquivos que não estão na área de trabalho, como imagens e executáveis abertos pelo Explorer ou pelo Prompt.

### Foco, minimizar e fechar

- `focusWindow(id)` define `activeWindowId` e limpa `focusedApp`.
- `minimizeWindow(id)` alterna `isMinimized` de forma imutável e remove o foco se necessário.
- `closeWindow(id)` remove a janela do app e limpa o foco quando ela era a ativa.
- Minimizar mantém o componente montado (preserva o estado interno do app) e apenas o esconde via CSS.

## Contextos

### `FileSystemContext`

Criado em `App` e consumido por `FileManager` e `Prompt` através de `useFileSystem`. Evita importar a árvore diretamente nos componentes e mantém uma única instância compartilhada.

### `StartWindowsContext`

Fornecido por `StartWindowsProvider` em volta de `App`. Expõe `{ isActive, setIsActive }` para a tela de bloqueio e para a opção **Desligar** do menu Iniciar.

## Sistema de arquivos virtual

Arquivo: `src/fileSystem/virtualFileSystem.js`.

### Modelos

- `Folder`: `name`, `type`, `icon`, `subfolders`, `files`, `path`, `parent`, `id`.
- `File`: `name`, `extension`, `content` (componente), `contentProps`, `icon`, `size`, `type`, `isShortcut`, `id`.

IDs usam `crypto.randomUUID()` quando disponível, com fallback incremental.

### Árvore

```text
C:
└── Users
    └── renehtar
        ├── Acesso rápido
        │   ├── Área de trabalho (mesma instância)
        │   ├── Downloads
        │   ├── Documentos
        │   └── Imagens
        ├── Área de trabalho    # atalhos Prompt e Explorer
        ├── Downloads            # pastas de teste e arquivo .exe
        ├── Documentos           # Prompt.exe e Explorador.exe
        └── Imagens              # wallpapers
```

As pastas de acesso rápido são as **mesmas instâncias** das pastas do usuário. Alterações feitas em uma visão aparecem na outra. Para que `cd ..` na Área de trabalho volte para `C:\Users\renehtar`, o vínculo com o Acesso rápido usa `preserveParent: true`: o ponteiro `parent` continua sendo o usuário.

### Operações puras

- `createFolder(name, parent)` cria e define o caminho.
- `deleteFolder(name, parent)` remove pelo nome.
- `findObject(root, name, isFolder)` é uma busca global em profundidade. Deve ser usada apenas quando não existe referência direta (por exemplo, localizar a Área de trabalho na inicialização).
- `findChildrenFolder(parent, name)` busca apenas entre os filhos diretos, ideal para navegação.
- `setPath()` recalcula caminhos recursivamente.

### Injeção de UI

`createFileSystem({ promptComponent, fileManagerComponent, imageComponent })` recebe os componentes de aplicativo. `src/appFileSystem.js` faz essa injeção com `Prompt`, `FileManager` e `ImageViewer`. Assim o módulo do sistema de arquivos permanece testável em Node, sem JSX.

## Área de trabalho e ícones

Arquivo: `src/utils/desktopLayout.js`.

- Grade calculada a partir do tamanho real de `.desktop`: 64 px de largura, 108 px de altura, 7 px de espaço horizontal e 2 px de padding.
- Preenchimento por colunas (de cima para baixo, depois à direita).
- `findFreeSlot` procura o próximo slot livre.
- `layoutDesktopIcons` aplica primeiro as posições manuais (`iconOverrides`) e depois distribui os demais apps.
- `getSlotFromPoint` converte a posição do ponteiro no slot mais próximo.
- Ao soltar um ícone, `App` reserva o slot e evita colisões.

O componente `AppShortcutTemplate` usa `draggable` nativo do navegador. O `onDragEnd` calcula o slot com base no retângulo de `.desktop`. Não há mutação de `style` via DOM.

## Janelas

Arquivo: `src/components/window/Window.jsx`.

- `react-rnd` fornece arraste e redimensionamento.
- `bounds="parent"` mantém a janela dentro de `.desktop`.
- Tamanho inicial padrão: 450 × 300, limitado ao espaço disponível; posição inicial aleatória dentro dos limites.
- Maximizar guarda `size`/`position` anteriores, ocupa toda a área útil e restaura depois.
- Arrastar até o topo (`data.y <= 0`) maximiza.
- Uma `useEffect` reage a mudanças de `desktopSize`: reaplica o tamanho máximo, reduz janelas grandes e corrige posições fora dos limites (inclusive negativas).
- A janela ativa recebe `z-index` maior.
- Minimizar esconde com `display: none !important`, porque o `react-rnd` grava `display: inline-block` inline.

O título usa `Icon` para aproveitar o fallback de imagens.

## Taskbar

Arquivo: `src/components/taskbar/Taskbar.jsx`.

- `visibleApps = apps.filter(app => app.isPinned || app.windows.length > 0)`: fixados aparecem mesmo fechados; apps abertos por arquivo aparecem enquanto têm janelas.
- Clique em app fechado abre uma janela.
- Clique no app ativo minimiza; clique em app minimizado restaura e foca.
- Com várias janelas, prioriza a ativa ou a última aberta.
- As prévias são **estáticas** (título, ícone e estado), não montam uma segunda instância do aplicativo. Isso evita efeitos duplicados e roubo de foco (o Prompt, por exemplo, foca o textarea ao montar).
- Relógio e data são calculados imediatamente e atualizados a cada 30 s.
- Cada item de app tem `aria-label` e `title` com o nome.

## Prompt de Comando

Arquivo: `src/components/prompt/Prompt.jsx`.

### Entrada e edição

O textarea contém o prefixo do caminho (`C:\...>`). O texto do comando é sempre lido após esse prefixo. Atalhos:

- `Enter`: executa.
- `↑`/`↓`: navega no histórico de comandos.
- `Tab`: completa comandos internos e itens da pasta atual, alternando candidatos.
- `Ctrl+A`: seleciona somente o comando, preservando o prefixo.
- `←`, `Home`, `Backspace` e `Delete`: não permitem apagar o prefixo.
- Seleção com o mouse é limitada ao trecho após o prefixo.

### Processamento

`src/utils/promptCommands.js` concentra a lógica pura:

1. `splitCommandLine` separa comandos por `&`/`&&`, respeitando aspas.
2. `tokenizeCommandLine` quebra em tokens e preserva textos entre aspas.
3. `resolveFolder` entende caminhos relativos, `..`, `\` e unidade (`C:`).
4. `findExecutable` localiza `.exe` pelo nome com ou sem extensão; atalhos sem extensão também funcionam.
5. `makeDirectories`/`removeDirectories` criam/removem pastas, inclusive caminhos aninhados, retornando códigos de erro estáveis.
6. `folderErrorToMessage` traduz os erros para mensagens exibidas no console.
7. `listFolderContents` ordena pastas e arquivos por nome (pt-BR, sem diferenciar maiúsculas).

Comandos suportados: `cd`, `dir`, `mkdir`/`md`, `rmdir`/`rd`, `cls`, `color 0|1|2`, `help [comando]`.

O Prompt mantém histórico de saída (`history`) e de comandos digitados (`commandHistory`). `cls` limpa a saída; `dir` imprime uma lista formatada com `<DIR>` para pastas.

### Execução de aplicativos

O comando desconhecido vira uma busca por executável na pasta atual. Se encontrado, chama `openWindow(executable)`. Caso contrário, exibe a mensagem de comando não reconhecido — sem tentar abrir `undefined`.

## Explorador de Arquivos

Arquivo: `src/components/fileManager/FileManager.jsx`.

- Fonte dos dados: `defaultUser` do contexto.
- Navegação com `{ history, index }`: voltar/avançar movem o índice; navegar após voltar descarta o "futuro" do histórico.
- `FolderView` apenas notifica `onNavigate`; o histórico é atualizado em um único lugar, evitando entradas duplicadas.
- A busca é local à pasta atual e filtra por nome em tempo real.
- A barra lateral é redimensionável com `pointermove`/`pointerup`, limites mínimo/máximo e limpeza dos listeners ao desmontar.
- O item ativo da lateral considera a pasta atual e seus ancestrais.

`FolderView` lista o conteúdo de forma ordenada, com seleção por clique, abertura por duplo clique ou `Enter`/`Espaço`, estado vazio e mensagem para busca sem resultados.

## Imagens e fallback

- `ImageViewer` exibe uma mensagem amigável se a imagem falhar e usa `referrerPolicy="no-referrer"`.
- `Icon` centraliza o fallback: qualquer erro troca a imagem por `/fallback-icon.svg` uma única vez, sem loop.
- Os wallpapers do sistema de arquivos são SVGs locais em `public/wallpapers/`.
- O favicon e o logo também são locais (`public/favicon.svg` e `public/windows-logo.svg`).

## Estilos

- `src/App.css`: reset, fundo da aplicação, layout de `#root`, `.desktop` e utilitário `.visuallyHidden`.
- Cada componente possui seu próprio `.scss` ao lado do `.jsx`.
- A taskbar tem 2 rem de altura e fica fora de `.desktop`; por isso as janelas não a cobrem.
- `react-rnd` controla posição/tamanho via estilo inline; regras que precisam vencer esse estilo usam `!important` de forma pontual (janela minimizada).

## Testes

Vitest cobre os módulos puros:

- `desktopLayout.test.js`: métricas da grade, slots, conversão de ponto, colisões e overrides.
- `virtualFileSystem.test.js`: caminhos, pastas compartilhadas, atalhos, criação/remoção e busca.
- `promptCommands.test.js`: tokenização, separação por `&`, resolução de caminhos, executáveis, `mkdir`/`rmdir`, ordenação e mensagens.

Para executar:

```bash
npm test
```

## Qualidade

```bash
npm run lint   # ESLint flat config, hooks e JSX
npm test       # Vitest
npm run build  # build de produção
```

A configuração do ESLint inclui `react/jsx-no-undef`, que detecta componentes usados no JSX sem importação — algo que o `no-undef` padrão não cobre.

## Limitações e evolução

- Persistência: o estado é perdido ao recarregar.
- Menu Iniciar: itens além de **Desligar** são visuais.
- Busca da taskbar: apenas decorativa.
- `mkdir`/`rmdir` do Prompt tratam caminhos relativos; caminhos absolutos com unidade ainda não são suportados nessas duas operações.
- Cada janela do Explorer tem seu próprio histórico, pois o componente é instanciado por janela.
- Alterações feitas no sistema de arquivos pelo Prompt (por exemplo, `mkdir`) não disparam uma atualização automática de uma janela do Explorer já aberta; navegar ou reabrir a pasta reflete a mudança.
- Acessibilidade: há esforços pontuais (rótulos, foco visível, teclado), mas a taskbar ainda pode evoluir para botões semânticos.

Possíveis próximos passos: persistir o sistema de arquivos em `localStorage`, implementar busca global, ações reais no menu Iniciar e atalhos de teclado para gerenciar janelas.
