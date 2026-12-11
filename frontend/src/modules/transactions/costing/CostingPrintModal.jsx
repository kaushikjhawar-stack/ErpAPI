import { formatCurrency } from '../../../services/costingCalculator';

export default function CostingPrintModal({ isOpen, onClose, record, reportType = 'costing' }) {
  if (!isOpen) return null;
  return (
    <div className="modal-backdrop costing-print-backdrop" role="dialog" aria-modal="true" aria-label="Costing Print Preview">
      <div className="modal-dialog modal-xl costing-print-dialog">
        <div className="modal-header no-print">
          <h2 className="modal-title">Costing Print Preview</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Close</button>
        </div>
        <div className="modal-body costing-print-sheet">
          <h2>INVENTORY &amp; PRODUCTION ERP</h2><h3>Costing {reportType === 'group' ? 'Summary' : 'Sheet'}</h3>
          <p><b>Costing No:</b> {record?.costingNo || '—'} &nbsp; <b>Date:</b> {record?.costingDate ? new Date(record.costingDate).toLocaleDateString() : '—'}</p>
          <p><b>Style:</b> {record?.styleNo || '—'} - {record?.styleName || ''} &nbsp; <b>Buyer:</b> {record?.buyerName || '—'}</p>
          <p><b>Status:</b> {record?.approvalStatus || 'Draft'} &nbsp; <b>Type:</b> {record?.costingType || '—'}</p>
          <table className="data-table"><tbody>
            <tr><th>Prime Cost</th><td>{formatCurrency(record?.calculated?.primeCost || record?.prime_cost || 0)}</td></tr>
            <tr><th>Labour</th><td>{formatCurrency(record?.calculated?.labourTotal || record?.labour_total || 0)}</td></tr>
            <tr><th>Basic Cost</th><td>{formatCurrency(record?.calculated?.basicCost || record?.basic_cost || 0)}</td></tr>
            <tr><th>Ex-Factory</th><td>{formatCurrency(record?.calculated?.exFactoryPrice || record?.ex_factory_price || 0)}</td></tr>
            <tr><th>FOB</th><td>{formatCurrency(record?.calculated?.fobPrice || record?.fob_price || 0)}</td></tr>
            <tr><th>CIF</th><td>{formatCurrency(record?.calculated?.cifPrice || record?.cif_price || 0)}</td></tr>
          </tbody></table>
          <p><b>Remarks:</b> {record?.remarks || '—'}</p>
        </div>
        <div className="modal-footer no-print">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Close</button>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print</button>
        </div>
      </div>
    </div>
  );
}
