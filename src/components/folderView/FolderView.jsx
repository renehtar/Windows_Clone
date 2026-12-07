import { useState } from 'react';
import Icon from '../icon/Icon';
import { listFolderContents } from '../../utils/promptCommands';
import './folderView.scss';

function truncateString(value, maxLength) {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 3)}...`;
}

export default function FolderView({
  folder,
  searchTerm,
  onNavigate,
  openWindow,
}) {
  const [selectedItemId, setSelectedItemId] = useState(null);

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const items = listFolderContents(folder).filter((item) =>
    item.name.toLowerCase().includes(normalizedSearch)
  );

  const handleOpenItem = (item) => {
    if (item.type === 'folder') {
      onNavigate(item);
      return;
    }

    openWindow(item);
  };

  const handleItemKeyDown = (event, item) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleOpenItem(item);
    }
  };

  return (
    <div className="folderView">
      {items.length === 0 ? (
        <p className="emptyFolder">
          {normalizedSearch
            ? 'Nenhum item corresponde à pesquisa.'
            : 'Esta pasta está vazia.'}
        </p>
      ) : (
        <ul>
          {items.map((item) => (
            <li
              tabIndex={0}
              key={item.id}
              className={selectedItemId === item.id ? 'active' : ''}
              onClick={() => setSelectedItemId(item.id)}
              onDoubleClick={() => handleOpenItem(item)}
              onKeyDown={(event) => handleItemKeyDown(event, item)}
              aria-selected={selectedItemId === item.id}
            >
              <div className="icons">
                <Icon src={item.icon} alt="" />
              </div>
              <div className="infos">
                <p title={item.name}>{truncateString(item.name, 28)}</p>
                {folder.name === 'Acesso rápido' && <p>Este Computador</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
