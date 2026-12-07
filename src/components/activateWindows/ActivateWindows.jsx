import { useState } from 'react';
import './activateWindows.scss';

export default function ActivateWindows() {
  const [isHidden, setIsHidden] = useState(false);

  return (
    <div className={`activateWindows ${isHidden ? 'hidden' : ''}`}>
      <div className="closeContainer">
        <button
          type="button"
          className="close"
          onClick={() => setIsHidden(true)}
          aria-label="Fechar aviso de ativação"
        >
          X
        </button>
      </div>
      <h3>Ativar o Windows</h3>
      <span>Acesse Configurações para ativar o Windows.</span>
    </div>
  );
}
