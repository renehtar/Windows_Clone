import { useEffect, useRef, useState } from 'react';
import { useFileSystem } from '../../contexts/FileSystemContext';
import {
  COMMAND_HELP,
  findExecutable,
  folderErrorToMessage,
  listFolderContents,
  makeDirectories,
  removeDirectories,
  resolveFolder,
  splitCommandLine,
  tokenizeCommandLine,
} from '../../utils/promptCommands';
import './prompt.scss';

const DEFAULT_THEME = { color: 'whitesmoke', background: '#222' };
const THEMES = {
  0: DEFAULT_THEME,
  1: { color: 'red', background: '#fff' },
  2: { color: '#297dff', background: '#222' },
};

const INITIAL_HISTORY = [
  `Microsoft Windows [versão 20.2.32702.2002]
(c) Microsoft Corporation. Todos os direitos reservados.`,
];

const EMPTY_TAB_STATE = { key: '', index: 0 };

/**
 * Último espaço fora de aspas. Necessário para completar `"minha pasta`
 * sem quebrar o texto citado em vários tokens.
 */
function getCompletionContext(value) {
  let quote = null;
  let lastSpaceIndex = -1;

  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];

    if (quote) {
      if (character === quote) {
        quote = null;
      }

      continue;
    }

    if (character === '"' || character === "'") {
      quote = character;
      continue;
    }

    if (character === ' ') {
      lastSpaceIndex = index;
    }
  }

  return {
    prefix: value.slice(0, lastSpaceIndex + 1),
    word: value.slice(lastSpaceIndex + 1),
  };
}

export default function Prompt({ openWindow }) {
  const { rootFolder, defaultUser } = useFileSystem();
  const [currentFolder, setCurrentFolder] = useState(defaultUser);
  const [promptValue, setPromptValue] = useState(
    () => `${defaultUser.path}>`
  );
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [history, setHistory] = useState(INITIAL_HISTORY);
  const [commandHistory, setCommandHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [tabState, setTabState] = useState(EMPTY_TAB_STATE);
  const cmdRef = useRef(null);
  const textareaRef = useRef(null);

  const promptPath = `${currentFolder.path}>`;

  const printEntries = (...entries) => {
    setHistory((previousHistory) => [...previousHistory, ...entries]);
  };

  const runCommands = (line) => {
    let workingFolder = currentFolder;
    let shouldClear = false;
    const outputs = [];
    const executables = [];

    for (const rawCommand of splitCommandLine(line)) {
      const tokens = tokenizeCommandLine(rawCommand);

      if (!tokens.length) {
        continue;
      }

      const [commandToken, ...args] = tokens;
      const commandName = commandToken.toLowerCase();

      switch (commandName) {
        case 'cls': {
          shouldClear = true;
          outputs.length = 0;
          break;
        }

        case 'color': {
          if (!args.length) {
            setTheme(DEFAULT_THEME);
            break;
          }

          const nextTheme = THEMES[args[0]];

          if (nextTheme) {
            setTheme(nextTheme);
          } else {
            outputs.push('COR: cor inválida.');
          }

          break;
        }

        case 'cd': {
          if (!args.length) {
            outputs.push(workingFolder.path);
            break;
          }

          const nextFolder = resolveFolder(
            workingFolder,
            args.join(' '),
            rootFolder
          );

          if (nextFolder) {
            workingFolder = nextFolder;
          } else {
            outputs.push('O sistema não pode encontrar o caminho especificado.');
          }

          break;
        }

        case 'dir': {
          const items = listFolderContents(workingFolder);
          outputs.push(
            items.length ? items : 'O diretório está vazio.'
          );
          break;
        }

        case 'mkdir':
        case 'md': {
          const paths = args.filter((argument) => !argument.startsWith('/'));

          if (!paths.length) {
            outputs.push('A sintaxe do comando está incorreta.');
            break;
          }

          const errors = makeDirectories(workingFolder, paths);
          outputs.push(...errors.map(folderErrorToMessage));
          break;
        }

        case 'rmdir':
        case 'rd': {
          const paths = args.filter((argument) => !argument.startsWith('/'));

          if (!paths.length) {
            outputs.push('A sintaxe do comando está incorreta.');
            break;
          }

          const errors = removeDirectories(workingFolder, paths);
          outputs.push(...errors.map(folderErrorToMessage));
          break;
        }

        case 'help': {
          const requestedCommand = args[0]?.toLowerCase();

          if (requestedCommand) {
            outputs.push(
              COMMAND_HELP[requestedCommand] ||
                `Nenhuma entrada de ajuda encontrada para "${requestedCommand}".`
            );
          } else {
            outputs.push(...Object.values(COMMAND_HELP));
          }

          break;
        }

        default: {
          const executable = findExecutable(workingFolder, commandToken);

          if (executable) {
            executables.push(executable);
          } else {
            outputs.push(
              `'${rawCommand}' não é reconhecido como um comando interno ou externo, um programa operável ou um arquivo em lotes.`
            );
          }
        }
      }
    }

    if (shouldClear) {
      setHistory([]);
    }

    if (outputs.length) {
      printEntries(...outputs);
    }

    if (workingFolder !== currentFolder) {
      setCurrentFolder(workingFolder);
      setPromptValue(`${workingFolder.path}>`);
    }

    executables.forEach((executable) => openWindow?.(executable));
  };

  const navigateHistory = (direction) => {
    if (!commandHistory.length) {
      return;
    }

    const nextIndex = Math.min(
      commandHistory.length - 1,
      Math.max(-1, historyIndex + direction)
    );

    setHistoryIndex(nextIndex);
    setPromptValue(
      promptPath +
        (nextIndex === -1
          ? ''
          : commandHistory[commandHistory.length - 1 - nextIndex])
    );
    setTabState(EMPTY_TAB_STATE);
  };

  const handleTabCompletion = () => {
    const typed = promptValue.slice(promptPath.length);
    const { prefix, word } = getCompletionContext(typed);
    const strippedWord = word.replace(/^["']|["']$/g, '');
    const normalizedWord = strippedWord.toLowerCase();
    const items = [...currentFolder.subfolders, ...currentFolder.files];
    const canCompleteCommand =
      !prefix.trim() && !word.startsWith('"') && !word.startsWith("'");
    const commandCandidates = canCompleteCommand
      ? Object.keys(COMMAND_HELP)
          .filter((command) => command.startsWith(normalizedWord))
          .map((command) => ({ id: `command-${command}`, name: command }))
      : [];
    const itemCandidates = items
      .filter((item) => item.name.toLowerCase().startsWith(normalizedWord))
      .map((item) => ({ id: item.id, name: item.name }));
    const candidates = [...commandCandidates, ...itemCandidates];

    if (!candidates.length) {
      setTabState(EMPTY_TAB_STATE);
      return;
    }

    const tabKey = `${promptPath}|${prefix}|${normalizedWord}`;
    const nextIndex =
      tabState.key === tabKey
        ? (tabState.index + 1) % candidates.length
        : 0;
    const completion = candidates[nextIndex].name;
    const replacement = completion.includes(' ')
      ? `"${completion}"`
      : completion;

    setPromptValue(promptPath + prefix + replacement);
    setTabState({ key: tabKey, index: nextIndex });
  };

  const handleSubmit = () => {
    const typedLine = promptValue.slice(promptPath.length);
    const trimmedLine = typedLine.trim();

    printEntries(`${promptPath}${typedLine}`);
    setPromptValue(promptPath);
    setHistoryIndex(-1);
    setTabState(EMPTY_TAB_STATE);

    if (!trimmedLine) {
      return;
    }

    setCommandHistory((previousCommands) => [...previousCommands, trimmedLine]);
    runCommands(trimmedLine);
  };

  const handleKeyDown = (event) => {
    const textarea = event.currentTarget;
    const { selectionStart, selectionEnd } = textarea;

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') {
      event.preventDefault();
      textarea.setSelectionRange(promptPath.length, textarea.value.length);
      return;
    }

    switch (event.key) {
      case 'Enter':
        event.preventDefault();
        handleSubmit();
        break;

      case 'Tab':
        event.preventDefault();
        handleTabCompletion();
        break;

      case 'ArrowUp':
        event.preventDefault();
        navigateHistory(1);
        break;

      case 'ArrowDown':
        event.preventDefault();
        navigateHistory(-1);
        break;

      case 'ArrowLeft':
        if (
          selectionStart <= promptPath.length &&
          selectionEnd <= promptPath.length
        ) {
          event.preventDefault();
          textarea.setSelectionRange(promptPath.length, promptPath.length);
        }
        break;

      case 'Home':
        event.preventDefault();
        textarea.setSelectionRange(promptPath.length, promptPath.length);
        break;

      case 'Backspace':
        if (
          selectionStart <= promptPath.length &&
          selectionEnd <= promptPath.length
        ) {
          event.preventDefault();
        }
        break;

      case 'Delete':
        if (selectionStart < promptPath.length) {
          event.preventDefault();
        }
        break;

      default:
        break;
    }
  };

  const handlePromptChange = (event) => {
    const nextValue = event.target.value;
    // Quando o usuário seleciona tudo (inclusive o prefixo) e digita, o
    // navegador substitui o valor inteiro. Nesse caso o texto digitado deve
    // ser mantido depois do prefixo, e não descartado.
    const typedText = nextValue.startsWith(promptPath)
      ? nextValue.slice(promptPath.length)
      : nextValue;

    setPromptValue(promptPath + typedText);
    setTabState(EMPTY_TAB_STATE);
  };

  const handlePromptSelect = (event) => {
    const textarea = event.currentTarget;

    if (textarea.selectionStart < promptPath.length) {
      textarea.setSelectionRange(
        promptPath.length,
        Math.max(textarea.selectionEnd, promptPath.length)
      );
    }
  };

  useEffect(() => {
    const textarea = textareaRef.current;

    if (!textarea) {
      return;
    }

    textarea.focus();
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
  }, []);

  useEffect(() => {
    const commandContainer = cmdRef.current;

    if (commandContainer) {
      commandContainer.scrollTop = commandContainer.scrollHeight;
    }
  }, [history]);

  return (
    <div className="cmd" ref={cmdRef}>
      {history.length > 0 && (
        <ul className="displayCMD" style={theme}>
          {history.map((entry, index) =>
            Array.isArray(entry) ? (
              <li key={`items-${index}`} className="lsLine">
                {entry.map((item) => (
                  <p
                    className="lsItem"
                    style={{
                      color:
                        item.type === 'folder' ? '#36cd7b' : '#bbd72c',
                    }}
                    key={item.id}
                  >
                    <span className="dirTag">
                      {item.type === 'folder' ? '<DIR>' : '     '}
                    </span>
                    {item.name}
                  </p>
                ))}
              </li>
            ) : (
              <li key={`line-${index}`}>{entry}</li>
            )
          )}
        </ul>
      )}
      <textarea
        className="prompt"
        ref={textareaRef}
        style={theme}
        value={promptValue}
        onChange={handlePromptChange}
        onSelect={handlePromptSelect}
        onKeyDown={handleKeyDown}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        aria-label="Prompt de comando"
      />
    </div>
  );
}
