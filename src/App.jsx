import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './App.css';
import ActivateWindows from './components/activateWindows/ActivateWindows';
import AppShortcutTemplate from './components/appShortcutTemplate/AppShortcutTemplate';
import ModalStartWindows from './components/modalStartWindows/ModalStartWindows';
import Taskbar from './components/taskbar/Taskbar';
import Window from './components/window/Window';
import { FileSystemContext } from './contexts/FileSystemContext';
import { createAppFileSystem } from './appFileSystem';
import {
  findFreeSlot,
  getGridMetrics,
  layoutDesktopIcons,
} from './utils/desktopLayout';

const TASKBAR_HEIGHT = 32;

function normalizeAppName(file) {
  if (!file?.extension) {
    return file.name;
  }

  const suffix = new RegExp(`\\.${file.extension}$`, 'i');
  return file.name.replace(suffix, '');
}

function buildInitialApps(fileSystem) {
  const desktopFolder = fileSystem.findObject(
    fileSystem.rootFolder,
    'Área de trabalho',
    true
  );

  if (!desktopFolder) {
    return [];
  }

  return desktopFolder.files.map((file) => ({
    ...file,
    name: normalizeAppName(file),
    windows: [],
    isPinned: true,
  }));
}

let windowFallbackCounter = 0;

function createWindowId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `window-${crypto.randomUUID()}`;
  }

  windowFallbackCounter += 1;
  return `window-${Date.now().toString(36)}-${windowFallbackCounter}`;
}

export default function App() {
  const [fileSystem] = useState(() => createAppFileSystem());
  const [apps, setApps] = useState(() => buildInitialApps(fileSystem));
  const [focusedApp, setFocusedApp] = useState(null);
  const [activeWindowId, setActiveWindowId] = useState(null);
  const [isStartMenuOpen, setIsStartMenuOpen] = useState(false);
  const [iconOverrides, setIconOverrides] = useState({});
  const desktopRef = useRef(null);
  const [desktopSize, setDesktopSize] = useState(() => ({
    width: window.innerWidth,
    height: Math.max(0, window.innerHeight - TASKBAR_HEIGHT),
  }));

  useEffect(() => {
    const desktopElement = desktopRef.current;

    if (!desktopElement) {
      return undefined;
    }

    const updateDesktopSize = () => {
      setDesktopSize({
        width: desktopElement.clientWidth,
        height: desktopElement.clientHeight,
      });
    };

    updateDesktopSize();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateDesktopSize);

      return () => window.removeEventListener('resize', updateDesktopSize);
    }

    const observer = new ResizeObserver(updateDesktopSize);
    observer.observe(desktopElement);

    return () => observer.disconnect();
  }, []);

  const openWindow = useCallback((file) => {
    if (!file || !file.content) {
      return;
    }

    const appName = normalizeAppName(file);
    const windowId = createWindowId();
    const nextWindow = {
      id: windowId,
      title: appName,
      contentComponent: file.content,
      contentProps: file.contentProps ?? {},
      isMinimized: false,
    };

    setApps((previousApps) => {
      const existingIndex = previousApps.findIndex(
        (app) => app.name === appName
      );

      if (existingIndex === -1) {
        return [
          ...previousApps,
          {
            ...file,
            name: appName,
            windows: [nextWindow],
            isPinned: false,
          },
        ];
      }

      return previousApps.map((app, index) =>
        index === existingIndex
          ? { ...app, windows: [...app.windows, nextWindow] }
          : app
      );
    });

    setActiveWindowId(windowId);
    setFocusedApp(null);
    setIsStartMenuOpen(false);
  }, []);

  const closeWindow = useCallback((windowId) => {
    setApps((previousApps) =>
      previousApps.map((app) => {
        if (!app.windows.some((windowApp) => windowApp.id === windowId)) {
          return app;
        }

        return {
          ...app,
          windows: app.windows.filter((windowApp) => windowApp.id !== windowId),
        };
      })
    );

    setActiveWindowId((currentId) =>
      currentId === windowId ? null : currentId
    );
  }, []);

  const minimizeWindow = useCallback((windowId) => {
    setApps((previousApps) =>
      previousApps.map((app) => ({
        ...app,
        windows: app.windows.map((windowApp) =>
          windowApp.id === windowId
            ? { ...windowApp, isMinimized: !windowApp.isMinimized }
            : windowApp
        ),
      }))
    );

    setActiveWindowId((currentId) =>
      currentId === windowId ? null : currentId
    );
  }, []);

  const focusWindow = useCallback((windowId) => {
    setActiveWindowId(windowId);
    setFocusedApp(null);
    setIsStartMenuOpen(false);
  }, []);

  const handleDesktopClick = (event) => {
    if (event.target !== event.currentTarget) {
      return;
    }

    setFocusedApp(null);
    setActiveWindowId(null);
    setIsStartMenuOpen(false);
  };

  const toggleStartMenu = useCallback(() => {
    setIsStartMenuOpen((isOpen) => !isOpen);
  }, []);

  const closeStartMenu = useCallback(() => {
    setIsStartMenuOpen(false);
  }, []);

  const desktopApps = useMemo(
    () => apps.filter((app) => app.isPinned),
    [apps]
  );

  const grid = useMemo(() => getGridMetrics(desktopSize), [desktopSize]);

  const iconLayout = useMemo(
    () => layoutDesktopIcons(desktopApps, iconOverrides, grid),
    [desktopApps, iconOverrides, grid]
  );

  const handleIconDrop = useCallback(
    (appId, slot) => {
      setIconOverrides((previousOverrides) => {
        const occupiedSlots = new Set();

        desktopApps.forEach((app, index) => {
          if (app.id !== appId) {
            occupiedSlots.add(previousOverrides[app.id] ?? index);
          }
        });

        return {
          ...previousOverrides,
          [appId]: findFreeSlot(slot, occupiedSlots, grid.slotCount),
        };
      });
    },
    [desktopApps, grid.slotCount]
  );

  const renderedWindows = apps.flatMap((app) =>
    app.windows.map((windowApp) => (
      <Window
        key={windowApp.id}
        windowApp={windowApp}
        img={app.icon}
        isActive={activeWindowId === windowApp.id}
        desktopSize={desktopSize}
        onActivate={focusWindow}
        onClose={closeWindow}
        onMinimize={minimizeWindow}
      >
        {windowApp.contentComponent ? (
          <windowApp.contentComponent
            openWindow={openWindow}
            {...windowApp.contentProps}
          />
        ) : null}
      </Window>
    ))
  );

  return (
    <FileSystemContext.Provider value={fileSystem}>
      <div className="desktop" ref={desktopRef} onClick={handleDesktopClick}>
        {iconLayout.map(({ app, position }) => (
          <AppShortcutTemplate
            key={app.id}
            app={app}
            grid={grid}
            position={position}
            openWindow={openWindow}
            focusedApp={focusedApp}
            setFocusedApp={setFocusedApp}
            onMove={handleIconDrop}
          />
        ))}
        {renderedWindows}
        <ActivateWindows />
      </div>

      <Taskbar
        apps={apps}
        openWindow={openWindow}
        closeWindow={closeWindow}
        onMinimize={minimizeWindow}
        onFocusWindow={focusWindow}
        activeWindowId={activeWindowId}
        isStartMenuOpen={isStartMenuOpen}
        onToggleStartMenu={toggleStartMenu}
        onCloseStartMenu={closeStartMenu}
      />

      <ModalStartWindows />
    </FileSystemContext.Provider>
  );
}
