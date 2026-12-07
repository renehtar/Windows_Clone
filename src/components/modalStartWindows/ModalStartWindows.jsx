import { useEffect } from 'react';
import Icon from '../icon/Icon';
import { useStartWindows } from '../../contexts/StartWindowsContext';
import './modalStartWindows.scss';

const WINDOWS_LOGO = '/windows-logo.svg';

export default function ModalStartWindows() {
  const { isActive, setIsActive } = useStartWindows();

  useEffect(() => {
    if (!isActive) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'Escape') {
        event.preventDefault();
        setIsActive(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, setIsActive]);

  return (
    <div
      className={`modalContainer ${isActive ? 'active' : ''}`}
      onClick={() => setIsActive(false)}
      role="presentation"
      aria-hidden={!isActive}
    >
      <div className="modal">
        <Icon src={WINDOWS_LOGO} alt="Windows" />
        <p>Clique ou pressione Enter para entrar</p>
      </div>
    </div>
  );
}
