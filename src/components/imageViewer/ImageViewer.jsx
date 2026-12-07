import { useState } from 'react';
import './imageViewer.scss';

export default function ImageViewer({ src, alt = 'Imagem' }) {
  const [hasError, setHasError] = useState(false);

  return (
    <div className="imageViewer">
      {src && !hasError ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
        />
      ) : (
        <p>Não foi possível carregar esta imagem.</p>
      )}
    </div>
  );
}
