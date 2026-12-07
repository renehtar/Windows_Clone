# Como contribuir

Obrigado por contribuir com o Windows Clone. Este guia cobre o fluxo de desenvolvimento, as regras de código e o que deve ser verificado antes de abrir um pull request.

## Preparando o ambiente

1. Instale Node.js 18+ e npm 9+.
2. Clone o repositório e entre na pasta.
3. Instale as dependências:

```bash
npm install
```

4. Inicie o ambiente de desenvolvimento:

```bash
npm run dev
```

A aplicação fica disponível em <http://localhost:3000>.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor Vite com HMR |
| `npm run build` | Build de produção |
| `npm run preview` | Pré-visualiza o build |
| `npm run lint` | Verifica o código com ESLint |
| `npm run lint:fix` | Corrige o que for possível automaticamente |
| `npm test` | Roda os testes uma vez |
| `npm run test:watch` | Roda os testes em modo watch |

## Antes de começar

- Leia [ARQUITETURA.md](ARQUITETURA.md) para entender o estado global e o sistema de arquivos virtual.
- Verifique se já existe uma issue para o problema.
- Mantenha o escopo do pull request pequeno e focado.
- Não commite `node_modules`, `dist`, arquivos locais de editor ou anotações pessoais.

## Regras de código

### React

- Use componentes funcionais e hooks.
- Não importe `React` apenas para JSX; o transform automático do React 18 já cuida disso.
- Mantenha o estado o mais próximo possível de onde ele é usado. Estado compartilhado entre apps deve ir para `App` ou para um contexto.
- Não mute estado do React. Use `setState` com novos objetos/arrays.
- Não manipule o DOM para representar estado da aplicação. Arraste, foco, minimizar e maximizar devem passar pelo estado React.
- Toda janela deve ser aberta por `openWindow(file)` em `App`; não renderize janelas diretamente nos componentes.
- Ao adicionar um contexto, crie o contexto e o hook em `src/contexts/` e mantenha o provider separado.

### Sistema de arquivos

- `src/fileSystem/virtualFileSystem.js` deve permanecer puro: sem imports de React, JSX ou componentes.
- Componentes de aplicativo entram por injeção em `src/appFileSystem.js`.
- Use `findChildrenFolder` para navegação. `findObject` é uma busca global e pode encontrar pastas homônimas de outro ramo; use apenas quando não houver referência direta.
- Pastas do Acesso rápido compartilham a mesma instância das pastas do usuário. Ao adicionar aliases, use `preserveParent: true` para não quebrar `..`.
- Sempre atualize `path` ao criar ou mover pastas.

### Prompt de Comando

- Lógica de parsing, resolução de caminho e comandos deve ficar em `src/utils/promptCommands.js` e ser testada.
- Não use `split(' ')`: argumentos podem conter espaços entre aspas. Use `tokenizeCommandLine`/`splitCommandLine`.
- Comandos desconhecidos devem procurar um executável com `findExecutable` e nunca chamar `openWindow(undefined)`.
- Preserve o prefixo do caminho no textarea; o usuário só pode editar o comando.

### Estilos e componentes visuais

- Use SCSS e mantenha o arquivo de estilo ao lado do componente.
- Evite estilos inline, exceto para valores dinâmicos calculados (posição/tamanho de janelas e ícones).
- Ícones remotos devem passar por `Icon` para usar o fallback local.
- Prefira `rem` para dimensões de UI e valores derivados do tamanho real de `.desktop`.
- Garanta foco visível e navegação por teclado em elementos interativos novos.
- A taskbar tem 2 rem de altura e fica fora de `.desktop`; não hardcode `window.innerHeight` para maximizar janelas.

### Qualidade

- Não introduza dependências circulares. Se um componente precisa de dados do sistema de arquivos, use `FileSystemContext` ou receba props.
- Não renderize instâncias extras de aplicativos em prévias da taskbar; isso duplica efeitos e pode roubar foco.
- Mantenha o ESLint sem erros e sem novos avisos.
- Adicione ou atualize testes quando alterar funções puras.

## Testes

Os testes ficam ao lado dos módulos (`*.test.js`) e usam Vitest.

```bash
npm test
```

Cobertura atual:

- `src/utils/desktopLayout.test.js`
- `src/utils/promptCommands.test.js`
- `src/fileSystem/virtualFileSystem.test.js`

Ao corrigir um bug em uma função pura, escreva um teste que falharia antes da correção.

## Checklist antes do pull request

Execute e confirme:

```bash
npm run lint
npm test
npm run build
```

Depois, teste manualmente pelo menos:

- entrar na tela de bloqueio;
- abrir o Prompt e o Explorer pela área de trabalho e pela taskbar;
- arrastar, redimensionar, minimizar, maximizar, restaurar e fechar janelas;
- navegar entre pastas, voltar/avançar e pesquisar no Explorer;
- executar `dir`, `cd`, `mkdir`, `rmdir` e um `.exe` no Prompt;
- redimensionar a janela do navegador e verificar se as janelas continuam dentro da área útil.

## Commits e pull requests

- Mensagens de commit curtas e no imperativo (ex.: `Corrige histórico do Explorer`).
- Descreva no PR o problema, a solução e como testar.
- Inclua capturas de tela quando houver mudança visual.
- Um PR deve resolver um problema ou uma funcionalidade; evite misturar refatorações grandes com correções pequenas.

## Dúvidas

Abra uma issue descrevendo o comportamento esperado, o comportamento atual e os passos para reproduzir.
