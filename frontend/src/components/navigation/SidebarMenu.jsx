
import { NavLink } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export default function SidebarMenu({
  activeMainModule,
  onNavigate,
}) {
  // Fallback in case Transaction sub-modules are missing
  const transactionModules = [
    {
      id: 'orders-costing-bom',
      label: 'Orders, Costing & BOM',
      path: '/transaction/orders-costing-bom',
    },
  ];

  const subModules =
    activeMainModule?.id === 'transaction'
      ? (
          activeMainModule.subModules?.length
            ? activeMainModule.subModules
            : transactionModules
        )
      : activeMainModule?.subModules || [];

  if (subModules.length === 0) {
    return (
      <div className="sidebar-empty-note">
        No sub-modules configured for{' '}
        {activeMainModule?.label || 'this section'}.
      </div>
    );
  }

  return (
    <nav
      className="sidebar-menu"
      aria-label={`${activeMainModule.label} Sub-Modules`}
    >
      <div className="sidebar-section-label">
        {activeMainModule.label}
      </div>

      <ul className="sidebar-list">
        {subModules.map((sub) => (
          <li key={sub.id}>
            <NavLink
              to={sub.path}
              onClick={onNavigate}
              className={({ isActive }) =>
                `sidebar-link ${
                  isActive ? 'sidebar-link-active' : ''
                }`
              }
            >
              <span className="sidebar-link-text">
                {sub.label}
              </span>

              <ChevronRight
                size={14}
                className="sidebar-link-arrow"
              />
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
