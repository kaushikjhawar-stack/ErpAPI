import { NavLink, useParams, Link, Navigate } from 'react-router-dom';
import {
  getFirstSubModule,
  getMasterSubModule,
  getMasterChildModule,
} from '../../config/menuConfig';
import { MASTER_SCHEMAS } from '../../config/masterSchemas';
import GenericMasterScreen from './GenericMasterScreen';
import MaterialsMaster from './MaterialsMaster';
import StyleMaster from './StyleMaster';
import LabourMaster from './LabourMaster';
import MachineOperatorsMaster from './MachineOperatorsMaster';

export default function MasterModule() {
  const { subModuleSlug, childSlug } = useParams();

  if (!subModuleSlug) {
    const firstSubModule = getFirstSubModule('master');
    if (firstSubModule) {
      return <Navigate to={firstSubModule.path} replace />;
    }

    return (
      <div className="workspace-page">
        <div className="workspace-header">
          <h1 className="workspace-title">Master</h1>
          <p className="workspace-subtitle">
            No Master sub-modules are currently configured.
          </p>
        </div>
      </div>
    );
  }

  const subModule = getMasterSubModule(subModuleSlug);

  if (!subModule) {
    return (
      <div className="workspace-page">
        <div className="card workspace-invalid-card">
          <h1 className="workspace-title">Sub-Module Not Found</h1>
          <p className="workspace-subtitle">
            The requested Master sub-module does not exist.
          </p>
          <Link to="/master" className="btn btn-secondary btn-sm" style={{ marginTop: '12px' }}>
            Return to Master
          </Link>
        </div>
      </div>
    );
  }

  const activeChild = childSlug
    ? getMasterChildModule(subModuleSlug, childSlug)
    : null;

  const schema = activeChild ? MASTER_SCHEMAS[activeChild.id] : null;

  function renderChildScreen() {
    if (!activeChild) return null;

    if (activeChild.id === 'materials') {
      return <MaterialsMaster parentPath={subModule.path} />;
    }

    if (activeChild.id === 'style') {
      return <StyleMaster parentPath={subModule.path} />;
    }

    if (activeChild.id === 'labour') {
      return <LabourMaster parentPath={subModule.path} />;
    }

    if (activeChild.id === 'machine-other-operators') {
      return <MachineOperatorsMaster parentPath={subModule.path} />;
    }

    if (schema) {
      return <GenericMasterScreen schema={schema} parentPath={subModule.path} />;
    }

    return (
      <div className="child-workspace-panel card">
        <h2 className="workspace-panel-title">{activeChild.label}</h2>
        <p className="workspace-subtitle">
          {activeChild.label} screen will be implemented next in Phase 8.
        </p>
      </div>
    );
  }

  return (
    <div className="workspace-page">
      <div className="workspace-breadcrumb no-print">
        <span>Master</span>
        <span>/</span>
        <span>{subModule.label}</span>
        {activeChild && (
          <>
            <span>/</span>
            <span className="workspace-breadcrumb-current">{activeChild.label}</span>
          </>
        )}
      </div>

      <div className="workspace-header no-print">
        <h1 className="workspace-title">{subModule.label}</h1>
      </div>

      <nav
        className="child-nav-bar no-print"
        aria-label={`${subModule.label} Child Modules`}
      >
        {subModule.children.map((child) => (
          <NavLink
            key={child.id}
            to={child.path}
            className={({ isActive }) =>
              `child-nav-tab ${isActive ? 'child-nav-tab-active' : ''}`
            }
          >
            {child.label}
          </NavLink>
        ))}
      </nav>

      {childSlug && !activeChild && (
        <div className="card workspace-invalid-card">
          <h2 className="workspace-panel-title">Child Module Not Found</h2>
          <p className="workspace-subtitle">
            Select a valid child module tab above.
          </p>
        </div>
      )}

      {activeChild && <section key={activeChild.id}>{renderChildScreen()}</section>}
    </div>
  );
} 