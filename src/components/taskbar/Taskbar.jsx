import { useEffect, useState } from 'react';
import {
  SearchOutlined,
  SoundOutlined,
  WindowsFilled,
} from '@ant-design/icons';
import Icon from '../icon/Icon';
import WindowsHomeContent from '../windowsHomeContent/WindowsHomeContent';
import './taskbar.scss';

const ABNT_TEXT = `Português (Brasil)
Teclado Português (Brasil ABNT2)

Para alternar os métodos de entrada, pressione
a tecla Windows+Espaço.`;

const DATE_REFRESH_INTERVAL = 30_000;

function formatDate(date) {
  return {
    hours: date.toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    date: date.toLocaleDateString('pt-BR'),
    long: date.toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }),
  };
}

export default function Taskbar({
  apps,
  openWindow,
  closeWindow,
  onMinimize,
  onFocusWindow,
  activeWindowId,
  isStartMenuOpen,
  onToggleStartMenu,
  onCloseStartMenu,
}) {
  const [currentDate, setCurrentDate] = useState(() => formatDate(new Date()));

  useEffect(() => {
    const intervalId = setInterval(() => {
      setCurrentDate(formatDate(new Date()));
    }, DATE_REFRESH_INTERVAL);

    return () => clearInterval(intervalId);
  }, []);

  const visibleApps = apps.filter(
    (app) => app.isPinned || app.windows.length > 0
  );

  const handleAppClick = (app) => {
    onCloseStartMenu();

    if (!app.windows.length) {
      openWindow(app);
      return;
    }

    const activeWindow = app.windows.find(
      (windowApp) => windowApp.id === activeWindowId
    );
    const targetWindow = activeWindow ?? app.windows[app.windows.length - 1];

    if (targetWindow.isMinimized) {
      onMinimize(targetWindow.id);
      onFocusWindow(targetWindow.id);
      return;
    }

    if (targetWindow.id === activeWindowId) {
      onMinimize(targetWindow.id);
      return;
    }

    onFocusWindow(targetWindow.id);
  };

  const handlePreviewClick = (event, windowApp) => {
    event.stopPropagation();
    onCloseStartMenu();

    if (windowApp.isMinimized) {
      onMinimize(windowApp.id);
    }

    onFocusWindow(windowApp.id);
  };

  const handleCloseWindow = (event, windowId) => {
    event.stopPropagation();
    closeWindow(windowId);
  };

  const handleStartKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onToggleStartMenu();
    }
  };

  return (
    <div className="taskbar">
      <ul className="left">
        <li className="taskbarApp">
          <WindowsHomeContent
            active={isStartMenuOpen}
            onClose={onCloseStartMenu}
          />
          <div
            className="windowsStart"
            onClick={onToggleStartMenu}
            onKeyDown={handleStartKeyDown}
            role="button"
            tabIndex={0}
            aria-label="Iniciar"
            aria-expanded={isStartMenuOpen}
          >
            <WindowsFilled className="windowsStartIcon" />
          </div>
          <label className="windowsSearch">
            <span className="visuallyHidden">Pesquisar</span>
            <input type="text" className="search" placeholder="Pesquisar" />
            <SearchOutlined className="searchIcon" />
          </label>
        </li>

        {visibleApps.map((app) => (
          <li
            key={app.id}
            className={`app taskbarApp ${
              app.windows.length > 0 ? 'hasWindow' : ''
            } ${
              app.windows.some((windowApp) => windowApp.id === activeWindowId)
                ? 'active'
                : ''
            }`}
            aria-label={app.name}
            title={app.name}
            onClick={() => handleAppClick(app)}
          >
            <Icon className="appIcon" src={app.icon} alt="" />
            <div className="suspendedWindowContainer">
              {app.windows.map((currentWindow) => (
                <div
                  key={currentWindow.id}
                  className={`windowPreview ${
                    currentWindow.isMinimized ? 'minimized' : ''
                  }`}
                  onClick={(event) => handlePreviewClick(event, currentWindow)}
                >
                  <div className="headerPreview">
                    <h2>{currentWindow.title}</h2>
                    <button
                      type="button"
                      className="closeWindow"
                      onClick={(event) =>
                        handleCloseWindow(event, currentWindow.id)
                      }
                      aria-label={`Fechar ${currentWindow.title}`}
                    >
                      ×
                    </button>
                  </div>
                  <div className="previewBody">
                    <Icon className="previewIcon" src={app.icon} alt="" />
                    <span>
                      {currentWindow.isMinimized ? 'Minimizada' : 'Aberta'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <ul className="right">
        <li className="app taskbarApp smallPadding" title="Sem Som">
          <SoundOutlined className="appIcon soundIcon" />
        </li>
        <li className="app taskbarApp toColumn smallPadding" title={ABNT_TEXT}>
          <span>POR</span>
          <span>PTB2</span>
        </li>
        <li className="app taskbarApp toColumn" title={currentDate.long}>
          <span>{currentDate.hours}</span>
          <span>{currentDate.date}</span>
        </li>
        <li className="app taskbarApp" title="Não há notificações novas">
          <Icon
            className="appIcon"
            src="https://www.wambooli.com/blog/wp-content/uploads/2015/08/ma17-Notifications.png"
            alt=""
          />
        </li>
        <li className="desktopShortcut" aria-hidden="true" />
      </ul>
    </div>
  );
}
