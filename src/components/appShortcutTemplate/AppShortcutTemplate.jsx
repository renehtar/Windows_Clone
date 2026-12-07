import Icon from '../icon/Icon';
import { getSlotFromPoint } from '../../utils/desktopLayout';
import './appShortcutTemplate.scss';

export default function AppShortcutTemplate({
  openWindow,
  app,
  focusedApp,
  setFocusedApp,
  position,
  grid,
  onMove,
}) {
  const isFocused = focusedApp?.id === app.id;

  const handleDragEnd = (event) => {
    if (event.clientX === 0 && event.clientY === 0) {
      return;
    }

    const desktopRect = event.currentTarget.parentElement?.getBoundingClientRect();
    const offsetX = desktopRect?.left ?? 0;
    const offsetY = desktopRect?.top ?? 0;
    const slot = getSlotFromPoint(
      event.clientX - offsetX,
      event.clientY - offsetY,
      grid
    );

    onMove(app.id, slot);
  };

  return (
    <div
      className={`templateShortcuts ${isFocused ? 'focused' : ''}`}
      style={{
        left: `${position.left}px`,
        top: `${position.top}px`,
      }}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', app.id);
      }}
      onDragEnd={handleDragEnd}
      onDoubleClick={() => openWindow(app)}
      onClick={(event) => {
        event.stopPropagation();
        setFocusedApp(app);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          openWindow(app);
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`Abrir ${app.name}`}
    >
      <Icon src={app.icon} alt={app.name} />
      <h2>{app.name}</h2>
    </div>
  );
}
