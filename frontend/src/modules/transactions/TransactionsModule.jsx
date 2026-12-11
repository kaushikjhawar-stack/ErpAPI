import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import CostingWorkspace from './costing/CostingWorkspace';

const COSTING_PATH = 'orders-costing-bom';

/**
 * Transactions landing page.
 * The costing workspace is mounted on the Orders, Costing & BOM route so the
 * register is visible immediately instead of leaving an empty content area.
 */
function OrdersCostingBomPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const parentPath = `/transaction/${COSTING_PATH}`;

  return (
    <div className="workspace-page">
      <div className="workspace-header">
        <div>
          <div className="workspace-breadcrumb">
            <span>Transaction</span>
            <span>/</span>
            <span>Orders, Costing &amp; BOM</span>
          </div>
          <h1 className="workspace-title">Orders, Costing &amp; BOM</h1>
        </div>
      </div>

      <div className="child-nav-bar" role="tablist" aria-label="Transaction sections">
        <button
          type="button"
          role="tab"
          aria-selected="true"
          className="child-nav-tab child-nav-tab-active"
          onClick={() => {
            if (location.pathname !== parentPath) navigate(parentPath);
          }}
        >
          Costing
        </button>
      </div>

      <div className="child-workspace-panel">
        <CostingWorkspace parentPath={parentPath} />
      </div>
    </div>
  );
}

export default function TransactionsModule() {
  return (
    <Routes>
      <Route index element={<Navigate to={COSTING_PATH} replace />} />
      <Route path={COSTING_PATH} element={<OrdersCostingBomPage />} />
      <Route path="*" element={<Navigate to={COSTING_PATH} replace />} />
    </Routes>
  );
}
