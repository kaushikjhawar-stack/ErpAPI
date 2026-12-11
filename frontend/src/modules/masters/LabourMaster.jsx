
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

// ============================================
// CONSTANTS
// ============================================

const LABOUR_TYPES = [
  'Cutter',
  'Stitcher',
  'Finisher',
  'Fabricator',
  'Checker',
  'Skiving',
  'Helper',
  'Other'
];

const FABRICATOR_CATEGORIES = [
  'In-House',
  'Out-House',
  'Job Work'
];

const FABRICATOR_RATE_TYPES = [
  'Internal',
  'External'
];

// ============================================
// INITIAL FORM
// ============================================

const INITIAL_FORM = {
  labourCode: '',
  labourName: '',
  address: '',
  contactPerson: '',
  panNo: '',
  voterCardNo: '',
  aadharNo: '',
  telephoneNo: '',
  labourType: '',
  status: 'Active',
  gstinNo: '',
  stateCode: '',
  contractorCode: '',
  contractorName: '',
  commissionRate: '0.00',
  fabricatorCategory: '',
  fabricatorRateType: '',
  acHolderName: '',
  accountNo: '',
  bankName: '',
  branch: '',
  ifscCode: '',
  locationCode: '',
  locationName: ''
};

// ============================================
// LABOUR MASTER COMPONENT
// ============================================

export default function LabourMaster({ parentPath }) {
  const navigate = useNavigate();

  // ==========================================
  // MASTER RECORD STATES
  // ==========================================

  const [records, setRecords] = useState([]);
  const [contractorRecords, setContractorRecords] = useState([]);
  const [locationRecords, setLocationRecords] = useState([]);

  const [isLoading, setIsLoading] = useState(true);

  // ==========================================
  // SELECTION AND FILTER STATES
  // ==========================================

  const [selectedKey, setSelectedKey] = useState(null);

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [appliedName, setAppliedName] = useState('');

  // ==========================================
  // FORM STATES
  // ==========================================

  const [modalMode, setModalMode] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  const [isSaving, setIsSaving] = useState(false);

  // ==========================================
  // DELETE STATES
  // ==========================================

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // ==========================================
  // PRINT STATES
  // ==========================================

  const [isPrintConfigOpen, setIsPrintConfigOpen] = useState(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);

  const [printMode, setPrintMode] = useState('all');
  const [printSubMode, setPrintSubMode] = useState('range');

  const [printFrom, setPrintFrom] = useState('');
  const [printTo, setPrintTo] = useState('');
  const [printTag, setPrintTag] = useState('');

  const [printLabourType, setPrintLabourType] = useState('');
  const [printFabCategory, setPrintFabCategory] = useState('');
  const [printFabRateType, setPrintFabRateType] = useState('');

  const [printAddressBank, setPrintAddressBank] = useState(false);

  // ==========================================
  // LOAD LABOUR RECORDS
  // ==========================================

  const refreshRecords = useCallback(async () => {
    try {
      const data = await masterDataService.getRecords('labour');

      setRecords(Array.isArray(data) ? data : []);

      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error('Unable to load labour records:', error);
      throw error;
    }
  }, []);

  // ==========================================
  // LOAD ALL REQUIRED MASTER DATA
  // ==========================================

  useEffect(() => {
    let isMounted = true;

    async function loadMasterData() {
      setIsLoading(true);

      try {
        const results = await Promise.allSettled([
          masterDataService.getRecords('labour'),
          masterDataService.getRecords('contractor'),
          masterDataService.getRecords('location')
        ]);

        if (!isMounted) return;

        // Labour records
        if (results[0].status === 'fulfilled') {
          const data = results[0].value;
          setRecords(Array.isArray(data) ? data : []);
        } else {
          console.error(
            'Labour loading error:',
            results[0].reason
          );
          setRecords([]);
        }

        // Contractor records
        if (results[1].status === 'fulfilled') {
          const data = results[1].value;
          setContractorRecords(Array.isArray(data) ? data : []);
        } else {
          console.error(
            'Contractor loading error:',
            results[1].reason
          );
          setContractorRecords([]);
        }

        // Location records
        if (results[2].status === 'fulfilled') {
          const data = results[2].value;
          setLocationRecords(Array.isArray(data) ? data : []);
        } else {
          console.error(
            'Location loading error:',
            results[2].reason
          );
          setLocationRecords([]);
        }
      } catch (error) {
        console.error('Labour Master loading error:', error);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadMasterData();

    return () => {
      isMounted = false;
    };
  }, []);

  // ==========================================
  // FILTER RECORDS
  // ==========================================

  const filteredRecords = useMemo(() => {
    const safeRecords = Array.isArray(records) ? records : [];

    if (!appliedName.trim()) {
      return safeRecords;
    }

    const query = appliedName.trim().toLowerCase();

    return safeRecords.filter((record) =>
      String(record.labourName ?? '')
        .toLowerCase()
        .includes(query)
    );
  }, [records, appliedName]);

  // ==========================================
  // SELECTED RECORD
  // ==========================================

  const selectedRecord = useMemo(() => {
    return filteredRecords.find(
      (record) =>
        String(record.labourCode) === String(selectedKey)
    ) || null;
  }, [filteredRecords, selectedKey]);

  // ==========================================
  // SELECTED RECORD INDEX
  // ==========================================

  const selectedIndex = useMemo(() => {
    return filteredRecords.findIndex(
      (record) =>
        String(record.labourCode) === String(selectedKey)
    );
  }, [filteredRecords, selectedKey]);

  // ==========================================
  // TABLE COLUMNS
  // ==========================================

  const columns = useMemo(
    () => [
      {
        key: 'labourCode',
        label: 'Labour Code',
        width: '120px'
      },
      {
        key: 'labourName',
        label: 'Labour Name',
        width: '200px'
      },
      {
        key: 'address',
        label: 'Address',
        width: '220px'
      },
      {
        key: 'telephoneNo',
        label: 'Phone No.(s)',
        width: '140px'
      },
      {
        key: 'labourType',
        label: 'Labour Type',
        width: '130px'
      }
    ],
    []
  );

  // ==========================================
  // ADD LABOUR
  // ==========================================

  function openAddModal() {
    setFormData({ ...INITIAL_FORM });
    setFormErrors({});
    setSubmitError('');
    setModalMode('add');
  }

  // ==========================================
  // EDIT LABOUR
  // ==========================================

  function openEditModal(record) {
    if (!record) return;

    setSelectedKey(record.labourCode);

    setFormData({
      ...INITIAL_FORM,
      ...record
    });

    setFormErrors({});
    setSubmitError('');
    setModalMode('edit');
  }

  // ==========================================
  // FORM FIELD CHANGE
  // ==========================================

  function handleFieldChange(fieldName, value) {
    setFormData((previous) => {
      const next = {
        ...previous,
        [fieldName]: value
      };

      if (
        fieldName === 'labourType' &&
        value !== 'Fabricator'
      ) {
        next.fabricatorCategory = '';
        next.fabricatorRateType = '';
      }

      return next;
    });

    if (formErrors[fieldName]) {
      setFormErrors((previous) => ({
        ...previous,
        [fieldName]: ''
      }));
    }

    setSubmitError('');
  }

  // ==========================================
  // SAVE LABOUR
  // ==========================================

  async function handleSave(event) {
    event.preventDefault();

    if (isSaving) return;

    setSubmitError('');

    const errors = {};

    if (!String(formData.labourCode ?? '').trim()) {
      errors.labourCode = 'Labour Code is required.';
    }

    if (!String(formData.labourName ?? '').trim()) {
      errors.labourName = 'Labour Name is required.';
    }

    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSaving(true);

    try {
      if (modalMode === 'add') {
        await masterDataService.addRecord(
          'labour',
          'labourCode',
          formData
        );

        setSelectedKey(
          String(formData.labourCode).trim()
        );
      } else if (modalMode === 'edit') {
        await masterDataService.updateRecord(
          'labour',
          'labourCode',
          formData.labourCode,
          formData
        );
      }

      await refreshRecords();

      setModalMode(null);
      setFormErrors({});
      setSubmitError('');
    } catch (error) {
      console.error('Labour save error:', error);

      setSubmitError(
        error.message || 'Unable to save labour record.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  // ==========================================
  // DELETE LABOUR
  // ==========================================

  async function handleConfirmDelete() {
    if (!selectedRecord || isDeleting) return;

    setIsDeleting(true);

    try {
      await masterDataService.deleteRecord(
        'labour',
        'labourCode',
        selectedRecord.labourCode
      );

      setSelectedKey(null);
      setIsDeleteOpen(false);

      await refreshRecords();
    } catch (error) {
      console.error('Labour delete error:', error);

      setSubmitError(
        error.message || 'Unable to delete labour record.'
      );
    } finally {
      setIsDeleting(false);
    }
  }

  // ==========================================
  // RECORD NAVIGATION
  // ==========================================

  function handleNavigateRecord(offset) {
    const nextIndex = selectedIndex + offset;

    if (
      nextIndex < 0 ||
      nextIndex >= filteredRecords.length
    ) {
      return;
    }

    openEditModal(filteredRecords[nextIndex]);
  }

  // ==========================================
  // PRINT FILTERING
  // ==========================================

  const printRows = useMemo(() => {
    if (printMode === 'all') {
      return filteredRecords;
    }

    if (printMode === 'code') {
      if (printSubMode === 'tag') {
        const tag = printTag.trim().toLowerCase();

        return tag
          ? filteredRecords.filter(
              (record) =>
                String(record.labourCode ?? '').toLowerCase() === tag
            )
          : filteredRecords;
      }

      const from = printFrom.trim().toLowerCase();
      const to = printTo.trim().toLowerCase();

      return filteredRecords.filter((record) => {
        const code = String(
          record.labourCode ?? ''
        ).toLowerCase();

        return (
          (!from || code >= from) &&
          (!to || code <= to)
        );
      });
    }

    if (printMode === 'type') {
      return filteredRecords.filter((record) => {
        if (
          printLabourType &&
          record.labourType !== printLabourType
        ) {
          return false;
        }

        if (
          printFabCategory &&
          record.fabricatorCategory !== printFabCategory
        ) {
          return false;
        }

        if (
          printFabRateType &&
          record.fabricatorRateType !== printFabRateType
        ) {
          return false;
        }

        return true;
      });
    }

    return filteredRecords;
  }, [
    filteredRecords,
    printMode,
    printSubMode,
    printFrom,
    printTo,
    printTag,
    printLabourType,
    printFabCategory,
    printFabRateType
  ]);

  // ==========================================
  // PRINT COLUMNS
  // ==========================================

  const printColumns = useMemo(() => {
    if (!printAddressBank) {
      return columns;
    }

    return [
      ...columns,
      {
        key: 'bankName',
        label: 'Bank Name'
      },
      {
        key: 'accountNo',
        label: 'Account No.'
      },
      {
        key: 'ifscCode',
        label: 'IFSC Code'
      }
    ];
  }, [columns, printAddressBank]);

  // ==========================================
  // COMPONENT UI
  // ==========================================

  return (
    <div className="master-screen">

      {/* HEADER */}

      <div className="master-screen-header">
        <h2 className="master-screen-title">
          Labour (C/S/F)
        </h2>
      </div>

      {/* ACTION TOOLBAR */}

      <ActionToolbar
        actions={[
          'add',
          'edit',
          'delete',
          'print',
          'filter',
          'close'
        ]}
        hasSelection={Boolean(selectedRecord)}
        isFilterOpen={isFilterOpen}
        onAdd={openAddModal}
        onEdit={() => openEditModal(selectedRecord)}
        onDelete={() => setIsDeleteOpen(true)}
        onPrint={() => setIsPrintConfigOpen(true)}
        onToggleFilter={() =>
          setIsFilterOpen((previous) => !previous)
        }
        onClose={() => navigate(parentPath)}
      />

      {/* FILTER BAR */}

      <FilterBar
        isOpen={isFilterOpen}
        onApply={() => {
          setAppliedName(draftName);
          setSelectedKey(null);
        }}
        onClear={() => {
          setDraftName('');
          setAppliedName('');
          setSelectedKey(null);
        }}
      >
        <FormField
          id="filter-labour-name"
          label="Name (Like)"
          value={draftName}
          onChange={setDraftName}
          placeholder="Contains text..."
        />
      </FilterBar>

      {/* DATA TABLE */}

      {isLoading ? (
        <div className="loading-message">
          Loading Labour records...
        </div>
      ) : (
        <DataTable
          columns={columns}
          rows={filteredRecords}
          rowKey="labourCode"
          selectedKey={selectedKey}
          onSelectRow={(row) =>
            setSelectedKey(row.labourCode)
          }
          onDoubleClickRow={(row) =>
            openEditModal(row)
          }
        />
      )}

      {/* =====================================
          ADD / EDIT LABOUR MODAL
      ===================================== */}

      <Modal
        isOpen={Boolean(modalMode)}
        onClose={() => {
          if (!isSaving) setModalMode(null);
        }}
        title={
          modalMode === 'edit'
            ? 'Edit a Labour'
            : 'Add a Labour'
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
                disabled={isSaving}
                onClick={() => setModalMode(null)}
              >
                Cancel
              </button>

              <button
                type="submit"
                form="labour-form"
                className="btn btn-primary"
                disabled={isSaving}
              >
                {isSaving ? 'Saving...' : 'OK'}
              </button>
            </div>
          </>
        }
      >
        <form
          id="labour-form"
          onSubmit={handleSave}
          noValidate
        >
          {submitError && (
            <div className="auth-alert" role="alert">
              {submitError}
            </div>
          )}

          {/* IDENTITY AND CONTACT */}

          <FormSection
            title="Identity & Contact"
            columns={3}
          >
            <FormField
              id="lb-code"
              label="Labour Code"
              value={formData.labourCode}
              onChange={(value) =>
                handleFieldChange('labourCode', value)
              }
              required
              disabled={modalMode === 'edit'}
              error={formErrors.labourCode}
              size="compact"
            />

            <FormField
              id="lb-name"
              label="Labour Name"
              value={formData.labourName}
              onChange={(value) =>
                handleFieldChange('labourName', value)
              }
              required
              error={formErrors.labourName}
            />

            <FormField
              id="lb-contact"
              label="Contact Person"
              value={formData.contactPerson}
              onChange={(value) =>
                handleFieldChange('contactPerson', value)
              }
              size="medium"
            />

            <FormField
              id="lb-phone"
              label="Telephone No."
              value={formData.telephoneNo}
              onChange={(value) =>
                handleFieldChange('telephoneNo', value)
              }
              size="medium"
            />

            <FormField
              id="lb-pan"
              label="PAN No."
              value={formData.panNo}
              onChange={(value) =>
                handleFieldChange('panNo', value)
              }
              size="compact"
            />

            <FormField
              id="lb-voter"
              label="Voter Card No."
              value={formData.voterCardNo}
              onChange={(value) =>
                handleFieldChange('voterCardNo', value)
              }
              size="compact"
            />

            <FormField
              id="lb-aadhar"
              label="Aadhar No."
              value={formData.aadharNo}
              onChange={(value) =>
                handleFieldChange('aadharNo', value)
              }
              size="medium"
            />

            <FormField
              id="lb-address"
              label="Address"
              type="textarea"
              value={formData.address}
              onChange={(value) =>
                handleFieldChange('address', value)
              }
              colSpan="full"
            />
          </FormSection>

          {/* WORK AND TAX CLASSIFICATION */}

          <FormSection
            title="Work & Tax Classification"
            columns={3}
          >
            <FormField
              id="lb-type"
              label="Labour Type"
              type="select"
              value={formData.labourType}
              onChange={(value) =>
                handleFieldChange('labourType', value)
              }
              options={LABOUR_TYPES}
              size="compact"
            />

            <FormField
              id="lb-status"
              label="Status"
              type="select"
              value={formData.status}
              onChange={(value) =>
                handleFieldChange('status', value)
              }
              options={['Active', 'Non-Active']}
              size="compact"
            />

            <FormField
              id="lb-commission"
              label="Commission Rate"
              type="number"
              value={formData.commissionRate}
              onChange={(value) =>
                handleFieldChange('commissionRate', value)
              }
              size="compact"
            />

            <FormField
              id="lb-gstin"
              label="GSTIN No."
              value={formData.gstinNo}
              onChange={(value) =>
                handleFieldChange('gstinNo', value)
              }
              size="medium"
            />

            <FormField
              id="lb-stateCode"
              label="State Code"
              value={formData.stateCode}
              onChange={(value) =>
                handleFieldChange('stateCode', value)
              }
              size="compact"
            />
          </FormSection>

          {/* CONTRACTOR LOOKUP */}

          <FormSection columns={1}>
            <SearchableLookup
              id="lb-contractorCode"
              label="Contractor Code"
              nameLabel="Contractor Name"
              codeValue={formData.contractorCode}
              nameValue={formData.contractorName}
              records={contractorRecords}
              codeField="contractorCode"
              nameField="contractorName"
              popupTitle="Select Contractor"
              onSelect={(record) => {
                handleFieldChange(
                  'contractorCode',
                  record.contractorCode
                );

                handleFieldChange(
                  'contractorName',
                  record.contractorName
                );
              }}
              onCodeChange={(value) =>
                handleFieldChange('contractorCode', value)
              }
            />
          </FormSection>

          {/* FABRICATOR DETAILS */}

          {formData.labourType === 'Fabricator' && (
            <FormSection
              title="Fabricator Details"
              columns={2}
            >
              <FormField
                id="lb-fabCategory"
                label="Fabricator Category"
                type="select"
                value={formData.fabricatorCategory}
                onChange={(value) =>
                  handleFieldChange(
                    'fabricatorCategory',
                    value
                  )
                }
                options={FABRICATOR_CATEGORIES}
                size="medium"
              />

              <FormField
                id="lb-fabRateType"
                label="Fabricator Type (Rate)"
                type="select"
                value={formData.fabricatorRateType}
                onChange={(value) =>
                  handleFieldChange(
                    'fabricatorRateType',
                    value
                  )
                }
                options={FABRICATOR_RATE_TYPES}
                size="compact"
              />
            </FormSection>
          )}

          {/* BANK DETAILS */}

          <FormSection
            title="Bank & Location"
            columns={3}
          >
            <FormField
              id="lb-acHolder"
              label="A/C Holder Name"
              value={formData.acHolderName}
              onChange={(value) =>
                handleFieldChange('acHolderName', value)
              }
            />

            <FormField
              id="lb-acNo"
              label="Account No."
              value={formData.accountNo}
              onChange={(value) =>
                handleFieldChange('accountNo', value)
              }
              size="medium"
            />

            <FormField
              id="lb-bank"
              label="Bank Name"
              value={formData.bankName}
              onChange={(value) =>
                handleFieldChange('bankName', value)
              }
            />

            <FormField
              id="lb-branch"
              label="Branch"
              value={formData.branch}
              onChange={(value) =>
                handleFieldChange('branch', value)
              }
              size="medium"
            />

            <FormField
              id="lb-ifsc"
              label="IFSC Code"
              value={formData.ifscCode}
              onChange={(value) =>
                handleFieldChange('ifscCode', value)
              }
              size="compact"
            />
          </FormSection>

          {/* LOCATION LOOKUP */}

          <FormSection columns={1}>
            <SearchableLookup
              id="lb-locationCode"
              label="Location Code"
              nameLabel="Location Name"
              codeValue={formData.locationCode}
              nameValue={formData.locationName}
              records={locationRecords}
              codeField="locationCode"
              nameField="locationName"
              popupTitle="Select Location"
              onSelect={(record) => {
                handleFieldChange(
                  'locationCode',
                  record.locationCode
                );

                handleFieldChange(
                  'locationName',
                  record.locationName
                );
              }}
              onCodeChange={(value) =>
                handleFieldChange('locationCode', value)
              }
            />
          </FormSection>
        </form>
      </Modal>

      {/* =====================================
          DELETE CONFIRMATION
      ===================================== */}

      <ConfirmationDialog
        isOpen={isDeleteOpen}
        onClose={() => {
          if (!isDeleting) setIsDeleteOpen(false);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Labour"
        message={
          selectedRecord
            ? `Are you sure you want to delete "${selectedRecord.labourCode} - ${selectedRecord.labourName}"?`
            : 'Are you sure you want to delete the selected record?'
        }
      />

      {/* =====================================
          PRINT CONFIGURATION
      ===================================== */}

      <Modal
        isOpen={isPrintConfigOpen}
        onClose={() => setIsPrintConfigOpen(false)}
        title="Labours - Print Listing"
        size="lg"
        footer={
          <>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={printAddressBank}
                onChange={(event) =>
                  setPrintAddressBank(event.target.checked)
                }
              />

              <span>Print Address & Bank Details</span>
            </label>

            <div className="modal-footer-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setIsPrintConfigOpen(false);
                  setIsPrintPreviewOpen(true);
                }}
              >
                <Eye size={15} />
                <span>Preview</span>
              </button>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setIsPrintConfigOpen(false);
                  setIsPrintPreviewOpen(true);

                  setTimeout(() => window.print(), 100);
                }}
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

          {/* RECORD SELECTION */}

          <div>
            <span className="form-label">
              Record Selection
            </span>

            <div className="radio-row">
              {[
                { id: 'all', label: 'All' },
                { id: 'code', label: 'By Labour Code' },
                { id: 'type', label: 'By Labour Type' }
              ].map((option) => (
                <label
                  key={option.id}
                  className="radio-label"
                >
                  <input
                    type="radio"
                    name="labourPrintMode"
                    checked={printMode === option.id}
                    onChange={() =>
                      setPrintMode(option.id)
                    }
                  />

                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* LABOUR TYPE SELECTION */}

          <FormSection
            title="Labour Type Selection"
            columns={1}
          >
            <div className="radio-row">
              <label className="radio-label">
                <input
                  type="radio"
                  name="labourSubMode"
                  checked={printSubMode === 'range'}
                  onChange={() =>
                    setPrintSubMode('range')
                  }
                  disabled={printMode !== 'code'}
                />

                <span>Range</span>
              </label>

              <label className="radio-label">
                <input
                  type="radio"
                  name="labourSubMode"
                  checked={printSubMode === 'tag'}
                  onChange={() =>
                    setPrintSubMode('tag')
                  }
                  disabled={printMode !== 'code'}
                />

                <span>Tag</span>
              </label>
            </div>

            {/* FROM CODE */}

            <SearchableLookup
              id="pr-lb-from"
              label="From"
              nameLabel={null}
              codeValue={printFrom}
              records={records}
              codeField="labourCode"
              nameField="labourName"
              disabled={
                printMode !== 'code' ||
                printSubMode !== 'range'
              }
              onSelect={(record) =>
                setPrintFrom(record.labourCode)
              }
              onCodeChange={setPrintFrom}
            />

            {/* TO CODE */}

            <SearchableLookup
              id="pr-lb-to"
              label="To"
              nameLabel={null}
              codeValue={printTo}
              records={records}
              codeField="labourCode"
              nameField="labourName"
              disabled={
                printMode !== 'code' ||
                printSubMode !== 'range'
              }
              onSelect={(record) =>
                setPrintTo(record.labourCode)
              }
              onCodeChange={setPrintTo}
            />

            {/* TAG */}

            <SearchableLookup
              id="pr-lb-tag"
              label="Tag"
              nameLabel={null}
              codeValue={printTag}
              records={records}
              codeField="labourCode"
              nameField="labourName"
              disabled={
                printMode !== 'code' ||
                printSubMode !== 'tag'
              }
              onSelect={(record) =>
                setPrintTag(record.labourCode)
              }
              onCodeChange={setPrintTag}
            />

            {/* LABOUR TYPE */}

            <FormField
              id="pr-lb-type"
              label="Labour Type"
              type="select"
              value={printLabourType}
              onChange={setPrintLabourType}
              options={LABOUR_TYPES}
              disabled={printMode !== 'type'}
            />
          </FormSection>

          {/* FABRICATOR FILTER */}

          <FormSection
            title="Fabricator"
            columns={2}
          >
            <FormField
              id="pr-lb-fabCat"
              label="Fabricator Category"
              type="select"
              value={printFabCategory}
              onChange={setPrintFabCategory}
              options={FABRICATOR_CATEGORIES}
              disabled={printMode !== 'type'}
            />

            <FormField
              id="pr-lb-fabRate"
              label="Fabricator Type (Rate)"
              type="select"
              value={printFabRateType}
              onChange={setPrintFabRateType}
              options={FABRICATOR_RATE_TYPES}
              disabled={printMode !== 'type'}
            />
          </FormSection>

        </div>
      </Modal>

      {/* =====================================
          PRINT PREVIEW
      ===================================== */}

      <PrintPreview
        isOpen={isPrintPreviewOpen}
        onClose={() => setIsPrintPreviewOpen(false)}
        title="Labour (C/S/F)"
        columns={printColumns}
        rows={printRows}
        rowKey="labourCode"
      />

    </div>
  );
}
  