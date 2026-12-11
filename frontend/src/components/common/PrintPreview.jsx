import { Printer } from 'lucide-react';
import Modal from './Modal';

function PrintableSheet({ title, columns, rows, rowKey }) {
  return (
    <div className="print-sheet">
      <div className="print-sheet-header">
        <h3>Manufacturing ERP</h3>
        <p>{title}</p>
      </div>

      <table className="print-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} style={{ textAlign: 'center', padding: '16px' }}>
                No records match the selected print criteria.
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row[rowKey]}>
                {columns.map((col) => (
                  <td key={col.key}>
                    {col.render ? col.render(row[col.key], row) : row[col.key] ?? ''}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function PrintPreview({
  isOpen,
  onClose,
  title = 'Print Preview',
  columns = [],
  rows = [],
  rowKey = 'code',
}) {
  function handlePrint() {
    window.print();
  }

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`${title} — Preview`}
        size="lg"
        footer={
          <>
            <span className="lookup-count">
              {rows.length} {rows.length === 1 ? 'Record' : 'Records'}
            </span>
            <div className="modal-footer-actions">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Close
              </button>
              <button type="button" className="btn btn-primary" onClick={handlePrint}>
                <Printer size={15} />
                <span>Print</span>
              </button>
            </div>
          </>
        }
      >
        <PrintableSheet title={title} columns={columns} rows={rows} rowKey={rowKey} />
      </Modal>

      {isOpen && (
        <div className="print-only-sheet">
          <PrintableSheet title={title} columns={columns} rows={rows} rowKey={rowKey} />
        </div>
      )}
    </>
  );
}