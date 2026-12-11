import { Eye, Printer } from 'lucide-react';
import Modal from './Modal';
import SearchableLookup from './SearchableLookup';

export default function PrintConfiguration({
  isOpen,
  onClose,
  title = 'Print Listing',
  showRecordRangeRadio = true,
  rangeLabel = 'Record Range',
  selectedLabel = 'Selected Record',
  rangeMode = 'all',
  onRangeModeChange,
  fromCode = '',
  fromName = '',
  toCode = '',
  toName = '',
  onFromSelect,
  onToSelect,
  onFromCodeChange,
  onToCodeChange,
  records = [],
  codeField = 'code',
  nameField = 'name',
  extraControls = null,
  onPreview,
  onPrint,
  closeLabel = 'Close',
}) {
  const isRangeDisabled = showRecordRangeRadio && rangeMode === 'all';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="md"
      footer={
        <>
          <div />
          <div className="modal-footer-actions">
            <button type="button" className="btn btn-secondary" onClick={onPreview}>
              <Eye size={15} />
              <span>Preview</span>
            </button>
            <button type="button" className="btn btn-primary" onClick={onPrint}>
              <Printer size={15} />
              <span>Print</span>
            </button>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {closeLabel}
            </button>
          </div>
        </>
      }
    >
      <div className="print-config-body">
        {showRecordRangeRadio && (
          <div className="print-range-radios">
            <span className="form-label">{rangeLabel}</span>
            <div className="radio-row">
              <label className="radio-label">
                <input
                  type="radio"
                  name="printRangeMode"
                  checked={rangeMode === 'all'}
                  onChange={() => onRangeModeChange('all')}
                />
                <span>All</span>
              </label>
              <label className="radio-label">
                <input
                  type="radio"
                  name="printRangeMode"
                  checked={rangeMode === 'selected'}
                  onChange={() => onRangeModeChange('selected')}
                />
                <span>{selectedLabel}</span>
              </label>
            </div>
          </div>
        )}

        <div className="print-range-lookups">
          <SearchableLookup
            id="print-from-code"
            label="From Code"
            nameLabel="From Name"
            codeValue={fromCode}
            nameValue={fromName}
            records={records}
            codeField={codeField}
            nameField={nameField}
            popupTitle="Select From Record"
            onSelect={onFromSelect}
            onCodeChange={onFromCodeChange}
            disabled={isRangeDisabled}
          />

          <SearchableLookup
            id="print-to-code"
            label="To Code"
            nameLabel="To Name"
            codeValue={toCode}
            nameValue={toName}
            records={records}
            codeField={codeField}
            nameField={nameField}
            popupTitle="Select To Record"
            onSelect={onToSelect}
            onCodeChange={onToCodeChange}
            disabled={isRangeDisabled}
          />
        </div>

        {extraControls}
      </div>
    </Modal>
  );
}