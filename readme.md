# Windows Clone

Recriação da interface do Windows no navegador, construída com React, Vite e SCSS. O projeto simula a área de trabalho, janelas, barra de tarefas, menu Iniciar, Prompt de Comando e um sistema de arquivos virtual em memória.

> Projeto educacional. Não é afiliado à Microsoft e não reproduz todas as funcionalidades do Windows.

## Funcionalidades

- **Tela de bloqueio** com entrada por clique, `Enter`, `Espaço` ou `Esc`.
- **Área de trabalho** com grade de ícones, seleção, abertura por duplo clique/teclado e arraste entre posições.
- **Janelas** arrastáveis, redimensionáveis, minimizáveis, maximizáveis e restauráveis, sempre limitadas à área útil da tela.
- **Barra de tarefas** com aplicativos fixados, janelas abertas, prévias, relógio e menu Iniciar.
- **Prompt de Comando** com `cd`, `dir`, `mkdir`/`md`, `rmdir`/`rd`, `cls`, `color`, `help`, histórico com `↑`/`↓`, autocompletar com `Tab` e execução de arquivos `.exe` da pasta atual.
- **Explorador de Arquivos** com navegação lateral, histórico de voltar/avançar, pesquisa, abertura de arquivos e redimensionamento da barra lateral.
- **Visualizador de imagens** para os papéis de parede disponíveis no sistema de arquivos virtual.
- **Sistema de arquivos virtual** compartilhado entre Prompt, Explorer e área de trabalho.
- **Fallback de ícones** para links externos indisponíveis.

## Tecnologias

- [React 18](https://react.dev/)
- [Vite 6](https://vite.dev/)
- [SCSS](https://sass-lang.com/) com `sass-embedded`
- [react-rnd](https://github.com/bokuweb/react-rnd) para arrastar e redimensionar janelas
- [@ant-design/icons](https://ant.design/components/icon)
- [ESLint 9](https://eslint.org/) e [Vitest](https://vitest.dev/)

## Requisitos

- Node.js 18 ou superior
- npm 9 ou superior

## Como executar

```bash
# instalar dependências
npm install

# ambiente de desenvolvimento em http://localhost:3000
npm run dev

# build de produção em dist/
npm run build

# pré-visualizar o build
npm run preview
```

## Scripts

| Script              | Descrição                                      |
| ------------------- | ---------------------------------------------- |
| `npm run dev`       | Inicia o servidor de desenvolvimento na porta 3000 |
| `npm run build`     | Gera o build de produção                       |
| `npm run preview`   | Serve o build de produção localmente           |
| `npm run lint`      | Executa o ESLint                               |
| `npm run lint:fix`  | Corrige problemas de lint automaticamente      |
| `npm test`          | Executa os testes uma vez                      |
| `npm run test:watch`| Executa os testes em modo watch                |

## Estrutura do projeto

```text
.
├── docs/
│   ├── ARQUITETURA.md      # visão técnica e fluxos internos
│   └── CONTRIBUINDO.md     # regras de contribuição
├── public/                 # favicon, logo, fallback e wallpapers locais
├── src/
│   ├── components/         # UI (janelas, taskbar, explorer, prompt, etc.)
│   ├── contexts/           # contextos React compartilhados
│   ├── fileSystem/         # sistema de arquivos virtual (puro, testável)
│   ├── utils/              # layout da área de trabalho e comandos do Prompt
│   ├── appFileSystem.js    # injeção dos componentes no sistema de arquivos
│   ├── App.jsx             # estado global da sessão
│   ├── App.css             # estilos globais da aplicação
│   └── main.jsx            # entrada do React
├── eslint.config.js
├── index.html
├── package.json
└── vite.config.js
```

## Documentação

- [Arquitetura](docs/ARQUITETURA.md)
- [Como contribuir](docs/CONTRIBUINDO.md)

## Limitações conhecidas

- O sistema de arquivos é **em memória**: recarregar a página restaura o estado inicial.
- O menu Iniciar é majoritariamente visual; apenas a opção **Desligar** volta para a tela de bloqueio.
- A pesquisa da barra de tarefas ainda não executa buscas.
- Alguns ícones vêm de URLs externas. Quando indisponíveis, o projeto usa um ícone local de fallback.
- Não há suporte a atalhos de teclado globais, múltiplas áreas de trabalho ou persistência.

## Licença

Distribuído sob a licença MIT. Consulte [LICENSE](LICENSE).

## Contato

- GitHub: [renehtar](https://github.com/renehtar)
- E-mail: reneilson22@gmail.com
