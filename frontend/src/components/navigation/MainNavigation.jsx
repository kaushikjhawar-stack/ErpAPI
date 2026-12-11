import { NavLink, useLocation } from 'react-router-dom';
import { MENU_CONFIG, getDefaultMainModulePath } from '../../config/menuConfig';

export default function MainNavigation() {
  const { pathname } = useLocation();

  return (
    <nav className="main-nav" aria-label="Main Modules">
      {MENU_CONFIG.map((item) => {
        const isActive =
          pathname === item.path || pathname.startsWith(`${item.path}/`);

        return (
          <NavLink
            key={item.id}
            to={getDefaultMainModulePath(item)}
            className={`main-nav-link ${isActive ? 'main-nav-link-active' : ''}`}
          >
            {item.label}
          </NavLink>
        );
      })}
    </nav>
  );
}