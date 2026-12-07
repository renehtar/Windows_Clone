import { useEffect, useState } from 'react';
import { Rnd } from 'react-rnd';
import {
  CloseOutlined,
  FullscreenExitOutlined,
  FullscreenOutlined,
  MinusOutlined,
} from '@ant-design/icons';
import Icon from '../icon/Icon';
import './window.scss';

const WINDOW_MIN_WIDTH = 300;
const WINDOW_MIN_HEIGHT = 160;
const WINDOW_DEFAULT_WIDTH = 450;
const WINDOW_DEFAULT_HEIGHT = 300;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function getInitialSize(desktopSize) {
  return {
    width: Math.min(
      WINDOW_DEFAULT_WIDTH,
      Math.max(WINDOW_MIN_WIDTH, desktopSize.width - 40)
    ),
    height: Math.min(
      WINDOW_DEFAULT_HEIGHT,
      Math.max(WINDOW_MIN_HEIGHT, desktopSize.height - 40)
    ),
  };
}

function getInitialPosition(desktopSize, size) {
  const maxX = Math.max(0, desktopSize.width - size.width);
  const maxY = Math.max(0, desktopSize.height - size.height);

  return {
    x: Math.round(Math.random() * maxX),
    y: Math.round(Math.random() * maxY),
  };
}

export default function Window({
  windowApp,
  img,
  onClose,
  onMinimize,
  onActivate,
  isActive,
  desktopSize,
  children,
}) {
  const [size, setSize] = useState(() => getInitialSize(desktopSize));
  const [position, setPosition] = useState(() =>
    getInitialPosition(desktopSize, size)
  );
  const [isMaximized, setIsMaximized] = useState(false);
  const [restoreState, setRestoreState] = useState(null);

  useEffect(() => {
    if (isMaximized) {
      const nextWidth = Math.max(WINDOW_MIN_WIDTH, desktopSize.width);
      const nextHeight = Math.max(WINDOW_MIN_HEIGHT, desktopSize.height);

      if (size.width !== nextWidth || size.height !== nextHeight) {
        setSize({ width: nextWidth, height: nextHeight });
      }

      if (position.x !== 0 || position.y !== 0) {
        setPosition({ x: 0, y: 0 });
      }

      return;
    }

    const nextWidth = Math.min(size.width, Math.max(WINDOW_MIN_WIDTH, desktopSize.width));
    const nextHeight = Math.min(
      size.height,
      Math.max(WINDOW_MIN_HEIGHT, desktopSize.height)
    );

    if (nextWidth !== size.width || nextHeight !== size.height) {
      setSize({ width: nextWidth, height: nextHeight });
    }

    const maxX = Math.max(0, desktopSize.width - nextWidth);
    const maxY = Math.max(0, desktopSize.height - nextHeight);

    if (
      position.x < 0 ||
      position.y < 0 ||
      position.x > maxX ||
      position.y > maxY
    ) {
      setPosition({
        x: clamp(position.x, 0, maxX),
        y: clamp(position.y, 0, maxY),
      });
    }
  }, [desktopSize, isMaximized, position, size]);

  const toggleMaximize = () => {
    if (isMaximized && restoreState) {
      setSize(restoreState.size);
      setPosition(restoreState.position);
      setRestoreState(null);
      setIsMaximized(false);
      return;
    }

    setRestoreState({ size, position });
    setSize({
      width: Math.max(WINDOW_MIN_WIDTH, desktopSize.width),
      height: Math.max(WINDOW_MIN_HEIGHT, desktopSize.height),
    });
    setPosition({ x: 0, y: 0 });
    setIsMaximized(true);
  };

  const handleDragStop = (event, data) => {
    if (isMaximized) {
      return;
    }

    if (data.y <= 0) {
      toggleMaximize();
      return;
    }

    setPosition({ x: data.x, y: data.y });
  };

  const handleResizeStop = (event, direction, ref, delta, nextPosition) => {
    const width = parseFloat(ref.style.width) || size.width;
    const height = parseFloat(ref.style.height) || size.height;

    setSize({
      width: Math.max(WINDOW_MIN_WIDTH, width),
      height: Math.max(WINDOW_MIN_HEIGHT, height),
    });
    setPosition({ x: nextPosition.x, y: nextPosition.y });
  };

  return (
    <Rnd
      className={`window ${isActive ? 'active' : ''} ${
        isMaximized ? 'maximized' : ''
      } ${windowApp.isMinimized ? 'minimized' : ''}`}
      size={size}
      position={position}
      bounds="parent"
      minWidth={WINDOW_MIN_WIDTH}
      minHeight={WINDOW_MIN_HEIGHT}
      disableDragging={isMaximized}
      enableResizing={!isMaximized}
      dragHandleClassName="title-bar"
      onMouseDown={() => onActivate(windowApp.id)}
      onDragStop={handleDragStop}
      onResizeStop={handleResizeStop}
    >
      <div className="title-bar">
        <div className="title" onDoubleClick={toggleMaximize}>
          {img ? <Icon src={img} alt="" /> : null}
          <span>{windowApp.title}</span>
        </div>
        <div className="buttons">
          <button
            type="button"
            className="button minimize-button"
            onClick={() => onMinimize(windowApp.id)}
            aria-label={`Minimizar ${windowApp.title}`}
          >
            <MinusOutlined />
          </button>
          <button
            type="button"
            className="button maximize-button"
            onClick={toggleMaximize}
            aria-label={
              isMaximized
                ? `Restaurar ${windowApp.title}`
                : `Maximizar ${windowApp.title}`
            }
          >
            {isMaximized ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
          </button>
          <button
            type="button"
            className="button close-button"
            onClick={() => onClose(windowApp.id)}
            aria-label={`Fechar ${windowApp.title}`}
          >
            <CloseOutlined />
          </button>
        </div>
      </div>
      <div className="content">{children}</div>
    </Rnd>
  );
}
