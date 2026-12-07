import './icon.scss';

const FALLBACK_ICON = '/fallback-icon.svg';

export default function Icon({
  src,
  alt = '',
  className = '',
  onError,
  ...props
}) {
  const handleError = (event) => {
    const image = event.currentTarget;

    if (image.dataset.fallbackApplied === 'true') {
      return;
    }

    image.dataset.fallbackApplied = 'true';
    image.src = FALLBACK_ICON;
    onError?.(event);
  };

  return (
    <img
      src={src || FALLBACK_ICON}
      alt={alt}
      className={`image${className ? ` ${className}` : ''}`}
      draggable={false}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={handleError}
      {...props}
    />
  );
}
