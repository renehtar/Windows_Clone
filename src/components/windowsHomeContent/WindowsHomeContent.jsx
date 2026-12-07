import { BarsOutlined } from '@ant-design/icons';
import dataApps from '../../utils/windowsStartApps';
import Icon from '../icon/Icon';
import { useStartWindows } from '../../contexts/StartWindowsContext';
import './windowsHomeContent.scss';

const SUGGESTED_APPS = [...dataApps.suggested.apps].sort((first, second) =>
  first.name.localeCompare(second.name, 'pt-BR', { sensitivity: 'base' })
);

export default function WindowsHomeContent({ active, onClose }) {
  const { setIsActive } = useStartWindows();

  const handleWindowsShutdown = () => {
    setIsActive(true);
    onClose();
  };

  return (
    <ul className={`windowsHomeContent ${active ? 'active' : ''}`}>
      <li className="index column">
        <span className="init">
          <BarsOutlined />
          <p>Iniciar</p>
        </span>
        <ul className="programs">
          {dataApps.index.apps.map((app) => (
            <li
              className="program"
              onClick={
                app.name === 'Desligar' ? handleWindowsShutdown : undefined
              }
              key={app.name}
            >
              <Icon className="icon" src={app.icon} alt="" />
              <p>{app.name}</p>
            </li>
          ))}
        </ul>
      </li>
      <li className="column">
        <p>Sugeridos</p>
        <ul className="programs">
          {SUGGESTED_APPS.map((app) => (
            <li className="program" key={app.name}>
              <Icon className="icon" src={app.icon} alt="" />
              <p>{app.name}</p>
            </li>
          ))}
        </ul>
      </li>
      <li className="column">
        <div className="categories">
          <p>Produtividade</p>
          <ul className="programs">
            {dataApps.productivity.apps.map((app) => (
              <li className="program" key={app.name}>
                <Icon className="icon" src={app.icon} alt="" />
                <p>{app.name}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="categories">
          <p>Explorar</p>
          <ul className="programs">
            {dataApps.toExplore.apps.map((app) => (
              <li className="program" key={app.name}>
                <Icon className="icon" src={app.icon} alt="" />
                <p>{app.name}</p>
              </li>
            ))}
          </ul>
        </div>
      </li>
    </ul>
  );
}
