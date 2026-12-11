import { useState, useMemo } from 'react';
import { Search } from 'lucide-react';
import Modal from './Modal';

export default function SearchableLookup({
  id,
  label,
  codeValue = '',
  nameValue = '',
  nameLabel = '',
  records = [],
  codeField = 'code',
  nameField = 'name',
  popupTitle = 'Select Record',
  onSelect,
  onCodeChange,
  disabled = false,
  error = '',
}) {
  const [isLookupOpen, setIsLookupOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (item) =>
        String(item[codeField] ?? '').toLowerCase().includes(q) ||
        String(item[nameField] ?? '').toLowerCase().includes(q)
    );
  }, [records, searchQuery, codeField, nameField]);

  function handleOpen() {
    if (disabled) return;
    setSearchQuery('');
    setIsLookupOpen(true);
  }

  function handlePick(record) {
    onSelect(record);
    setIsLookupOpen(false);
  }

  return (
    <div className="lookup-group">
      <div className="form-field">
        {label && (
          <label className="form-label" htmlFor={id}>
            {label}
          </label>
        )}
        <div className="lookup-input-row">
          <input
            id={id}
            type="text"
            className={`input ${error ? 'input-error' : ''}`}
            value={codeValue}
            onChange={(e) => onCodeChange?.(e.target.value)}
            disabled={disabled}
          />
          <button
            type="button"
            className="btn btn-secondary lookup-btn"
            onClick={handleOpen}
            disabled={disabled}
            aria-label={`Search ${label || 'records'}`}
          >
            <Search size={15} />
          </button>
        </div>
        {error && <p className="form-error">{error}</p>}
      </div>

      {nameLabel !== null && (
        <div className="form-field">
          {nameLabel && <label className="form-label">{nameLabel}</label>}
          <input
            type="text"
            className="input"
            value={nameValue}
            readOnly
            disabled
          />
        </div>
      )}

      <Modal
        isOpen={isLookupOpen}
        onClose={() => setIsLookupOpen(false)}
        title={popupTitle}
        size="md"
        footer={
          <>
            <span className="lookup-count">{filteredRecords.length} Records</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setIsLookupOpen(false)}
            >
              Cancel
            </button>
          </>
        }
      >
        <div className="lookup-popup-search">
          <input
            type="text"
            className="input"
            placeholder="Search by code or name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoFocus
          />
        </div>

        <div className="lookup-popup-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Description / Name</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={2} className="data-table-empty-cell">
                    No matching records found.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((item) => (
                  <tr key={item[codeField]} onClick={() => handlePick(item)}>
                    <td>{item[codeField]}</td>
                    <td>{item[nameField]}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
}