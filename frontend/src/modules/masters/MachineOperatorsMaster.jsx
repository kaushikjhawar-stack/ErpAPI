import { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, Printer } from 'lucide-react';

import * as masterDataService from '../../services/masterDataService';
import ActionToolbar from '../../components/common/ActionToolbar';
import FilterBar from '../../components/forms/FilterBar';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import FormSection from '../../components/forms/FormSection';
import FormField from '../../components/forms/FormField';
import SearchableLookup from '../../components/common/SearchableLookup';
import RecordNavigation from '../../components/forms/RecordNavigation';
import PrintPreview from '../../components/common/PrintPreview';

const MODULE_ID = 'machine-other-operators';
const CONTRACTOR_MODULE_ID = 'contractor';

const OPERATION_TYPES = [
  'Design',
  'Skiving',
  'Splitting',
  'Clicking',
  'Embossing',
  'Stitching',
  'Finishing',
  'Laser Cut',
  'Printing',
  'ROTO',
  'Quality Control',
  'Other',
];

const INITIAL_FORM = {
  operatorCode: '',
  operatorName: '',
  address: '',
  telephoneNo: '',
  contractorCode: '',
  contractorName: '',
  operationType: '',
  panNo: '',
  voterCardNo: '',
  aadharNo: '',
  acHolderName: '',
  accountNo: '',
  bankName: '',
  branch: '',
  ifscCode: '',
  printPaymentVoucher: false,
  status: 'Active',
  machineOperatorId: null,
};

const INITIAL_FILTER = {
  operationType: '',
  name: '',
};

function getErrorMessage(error, fallback) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    fallback
  );
}

function normalizeRecords(value) {
  return Array.isArray(value) ? value : [];
}

export default function MachineOperatorsMaster({ parentPath = -1 }) {
  const navigate = useNavigate();

  const [records, setRecords] = useState([]);
  const [contractorRecords, setContractorRecords] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [selectedKey, setSelectedKey] = useState(null);

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [draftFilter, setDraftFilter] = useState(INITIAL_FILTER);
  const [appliedFilter, setAppliedFilter] = useState(INITIAL_FILTER);

  const [modalMode, setModalMode] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const [isPrintConfigOpen, setIsPrintConfigOpen] = useState(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [printMode, setPrintMode] = useState('all');
  const [fromCode, setFromCode] = useState({ code: '', name: '' });
  const [toCode, setToCode] = useState({ code: '', name: '' });
  const [printOpType, setPrintOpType] = useState('');

  const filteredRecords = useMemo(() => {
    return normalizeRecords(records).filter((record) => {
      const operationMatches =
        !appliedFilter.operationType ||
        record.operationType === appliedFilter.operationType;

      const searchText = String(appliedFilter.name || '')
        .trim()
        .toLowerCase();

      const nameMatches =
        !searchText ||
        String(record.operatorName || '').toLowerCase().includes(searchText);

      return operationMatches && nameMatches;
    });
  }, [records, appliedFilter]);

  const selectedRecord = useMemo(
    () =>
      filteredRecords.find(
        (record) => String(record.operatorCode) === String(selectedKey)
      ) || null,
    [filteredRecords, selectedKey]
  );

  const selectedIndex = useMemo(
    () =>
      filteredRecords.findIndex(
        (record) => String(record.operatorCode) === String(selectedKey)
      ),
    [filteredRecords, selectedKey]
  );

  const refreshRecords = useCallback(async () => {
    const result = await masterDataService.getRecords(MODULE_ID);
    const safeRecords = normalizeRecords(result);
    setRecords(safeRecords);
    return safeRecords;
  }, []);

  useEffect(() => {
    let active = true;

    async function loadData() {
      setIsLoading(true);
      setSubmitError('');

      try {
        const [operatorResult, contractorResult] = await Promise.all([
          masterDataService.getRecords(MODULE_ID),
          masterDataService.getRecords(CONTRACTOR_MODULE_ID),
        ]);

        if (!active) return;

        setRecords(normalizeRecords(operatorResult));
        setContractorRecords(normalizeRecords(contractorResult));
      } catch (error) {
        console.error('Machine Operators loading error:', error);

        if (active) {
          setRecords([]);
          setContractorRecords([]);
          setSubmitError(
            getErrorMessage(error, 'Unable to load machine operators.')
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, []);

  const columns = useMemo(
    () => [
      { key: 'operatorCode', label: 'Operator Code', width: '130px' },
      { key: 'operatorName', label: 'Operator Name', width: '200px' },
      { key: 'address', label: 'Address', width: '220px' },
      { key: 'telephoneNo', label: 'Phone No.(s)', width: '140px' },
      { key: 'operationType', label: 'Operation Type', width: '140px' },
    ],
    []
  );

  function openAddModal() {
    setFormData({ ...INITIAL_FORM });
    setFormErrors({});
    setSubmitError('');
    setModalMode('add');
  }

  function openEditModal(record) {
    if (!record) return;

    setSelectedKey(record.operatorCode);
    setFormData({
      ...INITIAL_FORM,
      ...record,
      printPaymentVoucher: Boolean(record.printPaymentVoucher),
      machineOperatorId:
        record.machineOperatorId ?? record.machine_operator_id ?? null,
    });
    setFormErrors({});
    setSubmitError('');
    setModalMode('edit');
  }

  function closeFormModal() {
    if (isSaving) return;
    setModalMode(null);
    setFormErrors({});
    setSubmitError('');
  }

  function handleFieldChange(fieldName, value) {
    setFormData((previous) => ({ ...previous, [fieldName]: value }));

    if (formErrors[fieldName]) {
      setFormErrors((previous) => ({ ...previous, [fieldName]: '' }));
    }
  }

  function validateForm() {
    const errors = {};

    if (!String(formData.operatorCode || '').trim()) {
      errors.operatorCode = 'Operator Code is required.';
    }

    if (!String(formData.operatorName || '').trim()) {
      errors.operatorName = 'Operator Name is required.';
    }

    if (
      formData.telephoneNo &&
      String(formData.telephoneNo).trim().length > 30
    ) {
      errors.telephoneNo = 'Telephone number cannot exceed 30 characters.';
    }

    if (
      formData.aadharNo &&
      String(formData.aadharNo).trim().length > 20
    ) {
      errors.aadharNo = 'Aadhaar number cannot exceed 20 characters.';
    }

    return errors;
  }

  async function handleSave(event) {
    event.preventDefault();
    setSubmitError('');

    const errors = validateForm();
    setFormErrors(errors);

    if (Object.keys(errors).length > 0) return;

    try {
      setIsSaving(true);

      const payload = {
        ...formData,
        operatorCode: String(formData.operatorCode).trim(),
        operatorName: String(formData.operatorName).trim(),
        contractorCode: String(formData.contractorCode || '').trim(),
        contractorName: String(formData.contractorName || '').trim(),
        operationType: String(formData.operationType || '').trim(),
      };

      if (modalMode === 'add') {
        const created = await masterDataService.addRecord(
          MODULE_ID,
          'operatorCode',
          payload
        );

        const createdId =
          created?.machineOperatorId ??
          created?.machine_operator_id ??
          null;

        await refreshRecords();

        setSelectedKey(payload.operatorCode);

        if (createdId) {
          setFormData((previous) => ({
            ...previous,
            machineOperatorId: createdId,
          }));
        }
      } else if (modalMode === 'edit') {
        const databaseId =
          formData.machineOperatorId ?? formData.machine_operator_id;

        if (!databaseId) {
          throw new Error(
            'Database ID is missing. Reload the record and try again.'
          );
        }

        await masterDataService.updateRecord(
          MODULE_ID,
          'operatorCode',
          payload.operatorCode,
          { ...payload, machineOperatorId: databaseId }
        );

        await refreshRecords();
        setSelectedKey(payload.operatorCode);
      }

      setModalMode(null);
      setFormErrors({});
    } catch (error) {
      console.error('Save machine operator error:', error);
      setSubmitError(
        getErrorMessage(error, 'Unable to save machine operator.')
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!selectedRecord) return;

    const databaseId =
      selectedRecord.machineOperatorId ??
      selectedRecord.machine_operator_id;

    if (!databaseId) {
      setSubmitError(
        'Database ID is missing. Refresh the records and try again.'
      );
      setIsDeleteOpen(false);
      return;
    }

    try {
      setIsDeleting(true);
      setSubmitError('');

      await masterDataService.deleteRecord(
        MODULE_ID,
        'operatorCode',
        selectedRecord.operatorCode,
        databaseId
      );

      setSelectedKey(null);
      setIsDeleteOpen(false);
      await refreshRecords();
    } catch (error) {
      console.error('Delete machine operator error:', error);
      setSubmitError(
        getErrorMessage(error, 'Unable to delete machine operator.')
      );
    } finally {
      setIsDeleting(false);
    }
  }

  function handleNavigateRecord(offset) {
    const nextIndex = selectedIndex + offset;

    if (nextIndex < 0 || nextIndex >= filteredRecords.length) return;

    openEditModal(filteredRecords[nextIndex]);
  }

  const printRows = useMemo(() => {
    if (printMode === 'all') return filteredRecords;

    if (printMode === 'code') {
      const from = String(fromCode.code || '').trim().toLowerCase();
      const to = String(toCode.code || '').trim().toLowerCase();

      return filteredRecords.filter((record) => {
        const code = String(record.operatorCode || '').toLowerCase();
        return (!from || code >= from) && (!to || code <= to);
      });
    }

    if (printMode === 'type') {
      return printOpType
        ? filteredRecords.filter(
            (record) => record.operationType === printOpType
          )
        : filteredRecords;
    }

    return filteredRecords;
  }, [filteredRecords, printMode, fromCode, toCode, printOpType]);

  function handlePrintPreview() {
    setIsPrintConfigOpen(false);
    setIsPrintPreviewOpen(true);
  }

  function handlePrintNow() {
    setIsPrintConfigOpen(false);
    setIsPrintPreviewOpen(true);

    // Allow the preview component to render before opening the browser print dialog.
    window.setTimeout(() => window.print(), 300);
  }

  return (
    <div className="master-screen">
      <div className="master-screen-header">
        <h2 className="master-screen-title">Machine &amp; Other Operators</h2>
      </div>

      {submitError && !modalMode && (
        <div className="auth-alert" role="alert">
          {submitError}
        </div>
      )}

      <ActionToolbar
        actions={['add', 'edit', 'delete', 'print', 'filter', 'close']}
        hasSelection={Boolean(selectedRecord)}
        isFilterOpen={isFilterOpen}
        onAdd={openAddModal}
        onEdit={() => openEditModal(selectedRecord)}
        onDelete={() => {
          if (selectedRecord) setIsDeleteOpen(true);
        }}
        onPrint={() => setIsPrintConfigOpen(true)}
        onToggleFilter={() => setIsFilterOpen((previous) => !previous)}
        onClose={() => navigate(parentPath)}
      />

      <FilterBar
        isOpen={isFilterOpen}
        onApply={() => {
          setAppliedFilter({ ...draftFilter });
          setSelectedKey(null);
        }}
        onClear={() => {
          setDraftFilter({ ...INITIAL_FILTER });
          setAppliedFilter({ ...INITIAL_FILTER });
          setSelectedKey(null);
        }}
      >
        <FormField
          id="filter-op-type"
          label="Type of Operation"
          type="select"
          value={draftFilter.operationType}
          onChange={(value) =>
            setDraftFilter((previous) => ({
              ...previous,
              operationType: value,
            }))
          }
          options={OPERATION_TYPES}
        />

        <FormField
          id="filter-op-name"
          label="Name (Like)"
          value={draftFilter.name}
          onChange={(value) =>
            setDraftFilter((previous) => ({
              ...previous,
              name: value,
            }))
          }
          placeholder="Contains text..."
        />
      </FilterBar>

      {isLoading ? (
        <div className="loading-state">Loading machine operators...</div>
      ) : (
        <DataTable
          columns={columns}
          rows={filteredRecords}
          rowKey="operatorCode"
          selectedKey={selectedKey}
          onSelectRow={(row) => setSelectedKey(row.operatorCode)}
          onDoubleClickRow={openEditModal}
        />
      )}

      <Modal
        isOpen={Boolean(modalMode)}
        onClose={closeFormModal}
        title={
          modalMode === 'edit'
            ? 'Edit a Machine Operator'
            : 'Add a Machine Operator'
        }
        size="lg"
        footer={
          <>
            <div>
              {modalMode === 'edit' && (
                <RecordNavigation
                  canPrev={selectedIndex > 0}
                  canNext={
                    selectedIndex >= 0 &&
                    selectedIndex < filteredRecords.length - 1
                  }
                  onPrev={() => handleNavigateRecord(-1)}
                  onNext={() => handleNavigateRecord(1)}
                />
              )}
            </div>

            <div className="modal-footer-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={closeFormModal}
                disabled={isSaving}
              >
                Cancel
              </button>

              <button
                type="submit"
                form="operator-form"
                className="btn btn-primary"
                disabled={isSaving}
              >
                {isSaving ? 'Saving...' : 'OK'}
              </button>
            </div>
          </>
        }
      >
        <form id="operator-form" onSubmit={handleSave} noValidate>
          {submitError && (
            <div className="auth-alert" role="alert">
              {submitError}
            </div>
          )}

          <FormSection title="Operator Details" columns={3}>
            <FormField
              id="op-code"
              label="Operator Code"
              value={formData.operatorCode}
              onChange={(value) =>
                handleFieldChange('operatorCode', value)
              }
              required
              disabled={modalMode === 'edit' || isSaving}
              error={formErrors.operatorCode}
              size="compact"
            />

            <FormField
              id="op-name"
              label="Operator Name"
              value={formData.operatorName}
              onChange={(value) =>
                handleFieldChange('operatorName', value)
              }
              required
              disabled={isSaving}
              error={formErrors.operatorName}
            />

            <FormField
              id="op-phone"
              label="Telephone No."
              value={formData.telephoneNo}
              onChange={(value) =>
                handleFieldChange('telephoneNo', value)
              }
              disabled={isSaving}
              error={formErrors.telephoneNo}
              size="medium"
            />

            <FormField
              id="op-type"
              label="Operation Type"
              type="select"
              value={formData.operationType}
              onChange={(value) =>
                handleFieldChange('operationType', value)
              }
              options={OPERATION_TYPES}
              disabled={isSaving}
              size="compact"
            />

            <FormField
              id="op-address"
              label="Address"
              type="textarea"
              value={formData.address}
              onChange={(value) => handleFieldChange('address', value)}
              disabled={isSaving}
              colSpan="full"
            />
          </FormSection>

          <FormSection columns={1}>
            <SearchableLookup
              id="op-contractorCode"
              label="Contractor Code"
              nameLabel="Contractor"
              codeValue={formData.contractorCode}
              nameValue={formData.contractorName}
              records={contractorRecords}
              codeField="contractorCode"
              nameField="contractorName"
              popupTitle="Select Contractor"
              onSelect={(record) => {
                handleFieldChange('contractorCode', record.contractorCode);
                handleFieldChange('contractorName', record.contractorName);
              }}
              onCodeChange={(value) => {
                const match = contractorRecords.find(
                  (record) =>
                    String(record.contractorCode).toLowerCase() ===
                    String(value).toLowerCase()
                );

                handleFieldChange('contractorCode', value);
                handleFieldChange(
                  'contractorName',
                  match?.contractorName || ''
                );
              }}
            />
          </FormSection>

          <FormSection title="Identity & Bank Details" columns={3}>
            <FormField
              id="op-pan"
              label="PAN No."
              value={formData.panNo}
              onChange={(value) => handleFieldChange('panNo', value)}
              disabled={isSaving}
              size="compact"
            />

            <FormField
              id="op-voter"
              label="Voter Card No."
              value={formData.voterCardNo}
              onChange={(value) =>
                handleFieldChange('voterCardNo', value)
              }
              disabled={isSaving}
              size="compact"
            />

            <FormField
              id="op-aadhar"
              label="Aadhaar No."
              value={formData.aadharNo}
              onChange={(value) => handleFieldChange('aadharNo', value)}
              disabled={isSaving}
              error={formErrors.aadharNo}
              size="medium"
            />

            <FormField
              id="op-acHolder"
              label="A/C Holder Name"
              value={formData.acHolderName}
              onChange={(value) =>
                handleFieldChange('acHolderName', value)
              }
              disabled={isSaving}
            />

            <FormField
              id="op-acNo"
              label="Account No."
              value={formData.accountNo}
              onChange={(value) => handleFieldChange('accountNo', value)}
              disabled={isSaving}
              size="medium"
            />

            <FormField
              id="op-bank"
              label="Bank Name"
              value={formData.bankName}
              onChange={(value) => handleFieldChange('bankName', value)}
              disabled={isSaving}
            />

            <FormField
              id="op-branch"
              label="Branch"
              value={formData.branch}
              onChange={(value) => handleFieldChange('branch', value)}
              disabled={isSaving}
              size="medium"
            />

            <FormField
              id="op-ifsc"
              label="IFSC Code"
              value={formData.ifscCode}
              onChange={(value) => handleFieldChange('ifscCode', value)}
              disabled={isSaving}
              size="compact"
            />

            <FormField
              id="op-voucher"
              label="Print Payment Voucher"
              type="checkbox"
              value={Boolean(formData.printPaymentVoucher)}
              onChange={(value) =>
                handleFieldChange('printPaymentVoucher', Boolean(value))
              }
              disabled={isSaving}
              colSpan="full"
            />
          </FormSection>
        </form>
      </Modal>

      <ConfirmationDialog
        isOpen={isDeleteOpen}
        onClose={() => {
          if (!isDeleting) setIsDeleteOpen(false);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Machine Operator"
        message={
          selectedRecord
            ? `Are you sure you want to delete "${selectedRecord.operatorCode} - ${selectedRecord.operatorName}"?`
            : 'Are you sure you want to delete the selected record?'
        }
      />

      <Modal
        isOpen={isPrintConfigOpen}
        onClose={() => setIsPrintConfigOpen(false)}
        title="Machine Operators - Print Listing"
        size="md"
        footer={
          <>
            <div />

            <div className="modal-footer-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handlePrintPreview}
              >
                <Eye size={15} />
                <span>Preview</span>
              </button>

              <button
                type="button"
                className="btn btn-primary"
                onClick={handlePrintNow}
              >
                <Printer size={15} />
                <span>Print</span>
              </button>

              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setIsPrintConfigOpen(false)}
              >
                Close
              </button>
            </div>
          </>
        }
      >
        <div className="print-config-body">
          <div>
            <span className="form-label">Record Selection</span>

            <div className="radio-row">
              {[
                { id: 'all', label: 'All' },
                { id: 'code', label: 'By Operator Code' },
                { id: 'type', label: 'By Operation Type' },
              ].map((option) => (
                <label key={option.id} className="radio-label">
                  <input
                    type="radio"
                    name="opPrintMode"
                    checked={printMode === option.id}
                    onChange={() => setPrintMode(option.id)}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </div>

          <SearchableLookup
            id="pr-op-from"
            label="From Code"
            nameLabel="Operator Name"
            codeValue={fromCode.code}
            nameValue={fromCode.name}
            records={records}
            codeField="operatorCode"
            nameField="operatorName"
            disabled={printMode !== 'code'}
            onSelect={(record) =>
              setFromCode({
                code: record.operatorCode,
                name: record.operatorName,
              })
            }
            onCodeChange={(value) =>
              setFromCode({ code: value, name: '' })
            }
          />

          <SearchableLookup
            id="pr-op-to"
            label="To Code"
            nameLabel="Operator Name"
            codeValue={toCode.code}
            nameValue={toCode.name}
            records={records}
            codeField="operatorCode"
            nameField="operatorName"
            disabled={printMode !== 'code'}
            onSelect={(record) =>
              setToCode({
                code: record.operatorCode,
                name: record.operatorName,
              })
            }
            onCodeChange={(value) =>
              setToCode({ code: value, name: '' })
            }
          />

          <FormField
            id="pr-op-type"
            label="Operation Type"
            type="select"
            value={printOpType}
            onChange={setPrintOpType}
            options={OPERATION_TYPES}
            disabled={printMode !== 'type'}
          />
        </div>
      </Modal>

      <PrintPreview
        isOpen={isPrintPreviewOpen}
        onClose={() => setIsPrintPreviewOpen(false)}
        title="Machine & Other Operators"
        columns={columns}
        rows={printRows}
        rowKey="operatorCode"
      />
    </div>
  );
}
