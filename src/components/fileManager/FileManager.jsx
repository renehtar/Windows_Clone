import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  DesktopOutlined,
  RightOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import FolderView from '../folderView/FolderView';
import Icon from '../icon/Icon';
import { useFileSystem } from '../../contexts/FileSystemContext';
import './fileManager.scss';

const MIN_SIDEBAR_WIDTH = 120;
const MIN_CONTENT_WIDTH = 160;
const DEFAULT_SIDEBAR_WIDTH = 160;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/**
 * Verdadeiro quando `folder` é a própria pasta `ancestor` ou está dentro dela.
 * Usado para manter o item da barra lateral ativo durante a navegação.
 */
function isFolderInside(folder, ancestor) {
  if (folder === ancestor) {
    return true;
  }

  return (
    Boolean(folder.path && ancestor.path) &&
    folder.path.startsWith(`${ancestor.path}\\`)
  );
}

export default function FileManager({ openWindow }) {
  const { defaultUser: user } = useFileSystem();
  const initialFolder = user.subfolders[0] ?? user;
  const [navigation, setNavigation] = useState({
    history: [initialFolder],
    index: 0,
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const [isResizing, setIsResizing] = useState(false);
  const resizeStartRef = useRef(null);
  const fileManagerRef = useRef(null);

  const currentFolder = navigation.history[navigation.index];
  const canGoBack = navigation.index > 0;
  const canGoForward = navigation.index < navigation.history.length - 1;

  const navigateTo = (folder) => {
    if (!folder) {
      return;
    }

    setNavigation((previousNavigation) => {
      const current = previousNavigation.history[previousNavigation.index];

      if (!current || current.id === folder.id) {
        return previousNavigation;
      }

      const nextHistory = [
        ...previousNavigation.history.slice(0, previousNavigation.index + 1),
        folder,
      ];

      return {
        history: nextHistory,
        index: nextHistory.length - 1,
      };
    });

    setSearchTerm('');
  };

  const goBack = () => {
    setNavigation((previousNavigation) =>
      previousNavigation.index > 0
        ? { ...previousNavigation, index: previousNavigation.index - 1 }
        : previousNavigation
    );
    setSearchTerm('');
  };

  const goForward = () => {
    setNavigation((previousNavigation) =>
      previousNavigation.index < previousNavigation.history.length - 1
        ? { ...previousNavigation, index: previousNavigation.index + 1 }
        : previousNavigation
    );
    setSearchTerm('');
  };

  useEffect(() => {
    if (!isResizing) {
      return undefined;
    }

    const handlePointerMove = (event) => {
      const resizeStart = resizeStartRef.current;

      if (!resizeStart) {
        return;
      }

      const containerWidth = fileManagerRef.current?.clientWidth ?? 600;
      const maxWidth = Math.max(
        MIN_SIDEBAR_WIDTH,
        containerWidth - MIN_CONTENT_WIDTH
      );

      setSidebarWidth(
        clamp(
          resizeStart.width + event.clientX - resizeStart.x,
          MIN_SIDEBAR_WIDTH,
          maxWidth
        )
      );
    };

    const handlePointerUp = () => {
      setIsResizing(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    document.body.classList.add('is-resizing');

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      document.body.classList.remove('is-resizing');
    };
  }, [isResizing]);

  const handleResizeStart = (event) => {
    event.preventDefault();
    resizeStartRef.current = { x: event.clientX, width: sidebarWidth };
    setIsResizing(true);
  };

  const getShortPath = (path) => {
    const prefix = `${user.path}\\`;

    return path.startsWith(prefix) ? path.slice(prefix.length) : path;
  };

  const displayPath = getShortPath(currentFolder.path) || currentFolder.name;

  return (
    <>
      <div className="header">
        <div className="arrows">
          <ArrowLeftOutlined
            className={`arrow returnArrow ${canGoBack ? 'active' : ''}`}
            onClick={canGoBack ? goBack : undefined}
            aria-label="Voltar"
          />
          <ArrowRightOutlined
            className={`arrow advanceArrow ${canGoForward ? 'active' : ''}`}
            onClick={canGoForward ? goForward : undefined}
            aria-label="Avançar"
          />
        </div>
        <div className="foldersPath">
          <DesktopOutlined className="computerIcon" />
          <span className="pathDefault">Este Computador</span>
          <RightOutlined />
          <Icon className="iconPath" src={currentFolder.icon} alt="" />
          <span className="currentPath" title={currentFolder.path}>
            {displayPath}
          </span>
        </div>
        <label className="searchBar">
          <span className="visuallyHidden">Pesquisar na pasta atual</span>
          <input
            className="search"
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder={`Pesquisar em ${currentFolder.name}`}
          />
          <SearchOutlined className="searchIcon" />
        </label>
      </div>
      <div className="fileManager" ref={fileManagerRef}>
        <ul className="folders" style={{ width: `${sidebarWidth}px` }}>
          {user.subfolders.map((folder) => (
            <li
              key={folder.id}
              className={`folder ${
                isFolderInside(currentFolder, folder) ? 'active' : ''
              }`}
              onClick={() => navigateTo(folder)}
            >
              <Icon className="iconFolder" src={folder.icon} alt="" />
              <span>{folder.name}</span>
            </li>
          ))}
        </ul>
        <div
          className="resizeBar"
          onPointerDown={handleResizeStart}
          role="separator"
          aria-orientation="vertical"
          aria-label="Redimensionar barra lateral"
        />
        <FolderView
          key={currentFolder.id}
          folder={currentFolder}
          searchTerm={searchTerm}
          onNavigate={navigateTo}
          openWindow={openWindow}
        />
      </div>
    </>
  );
}
