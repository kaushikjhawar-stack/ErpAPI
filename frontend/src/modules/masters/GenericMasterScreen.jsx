 //import { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import * as masterDataService from '../../services/masterDataService';
import ActionToolbar from '../../components/common/ActionToolbar';
import FilterBar from '../../components/forms/FilterBar';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import FormSection from '../../components/forms/FormSection';
import FormField from '../../components/forms/FormField';
import RecordNavigation from '../../components/forms/RecordNavigation';
import PrintConfiguration from '../../components/common/PrintConfiguration';
import PrintPreview from '../../components/common/PrintPreview';
import { useState, useMemo, useCallback, useEffect } from 'react';

function buildInitialFormData(schema) {
  const initial = {};
  schema.sections.forEach((section) => {
    section.fields.forEach((field) => {
      initial[field.name] = field.defaultValue ?? '';
    });
  });
  return initial;
}

export default function GenericMasterScreen({ schema, parentPath }) {
  const navigate = useNavigate();

 const [records, setRecords] = useState([]);
  const [selectedKey, setSelectedKey] = useState(null);

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [draftNameFilter, setDraftNameFilter] = useState('');
  const [appliedNameFilter, setAppliedNameFilter] = useState('');

  const [modalMode, setModalMode] = useState(null);
  const [formData, setFormData] = useState(() => buildInitialFormData(schema));
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const [isPrintConfigOpen, setIsPrintConfigOpen] = useState(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [printRangeMode, setPrintRangeMode] = useState('all');
  const [fromCode, setFromCode] = useState('');
  const [fromName, setFromName] = useState('');
  const [toCode, setToCode] = useState('');
  const [toName, setToName] = useState('');
  const [includeAddressInPrint, setIncludeAddressInPrint] = useState(false);

  const filteredRecords = useMemo(() => {
    if (!schema.hasNameFilter || !appliedNameFilter.trim()) {
      return records;
    }
    const q = appliedNameFilter.trim().toLowerCase();
    return records.filter((r) =>
      String(r[schema.labelField] ?? '').toLowerCase().includes(q)
    );
  }, [records, schema.hasNameFilter, schema.labelField, appliedNameFilter]);

  const selectedRecord = useMemo(
    () =>
      filteredRecords.find((r) => String(r[schema.primaryKey]) === String(selectedKey)) || null,
    [filteredRecords, selectedKey, schema.primaryKey]
  );

  const selectedIndex = useMemo(
    () => filteredRecords.findIndex((r) => String(r[schema.primaryKey]) === String(selectedKey)),
    [filteredRecords, selectedKey, schema.primaryKey]
  );

  const refreshRecords = useCallback(async () => {
  const data = await masterDataService.getRecords(schema.id);
  setRecords(data);
}, [schema.id]);

useEffect(() => {
  refreshRecords().catch((error) => {
    console.error('Failed to load master records:', error);
    setSubmitError(error.message || 'Unable to load records.');
  });
}, [refreshRecords]);

  function openAddModal() {
    setFormData(buildInitialFormData(schema));
    setFormErrors({});
    setSubmitError('');
    setModalMode('add');
  }

  function openEditModal(record) {
    if (!record) return;
    setSelectedKey(record[schema.primaryKey]);
    setFormData({ ...buildInitialFormData(schema), ...record });
    setFormErrors({});
    setSubmitError('');
    setModalMode('edit');
  }

  function handleFieldChange(fieldName, value) {
    setFormData((prev) => ({ ...prev, [fieldName]: value }));
    if (formErrors[fieldName]) {
      setFormErrors((prev) => ({ ...prev, [fieldName]: '' }));
    }
  }

  function validateForm() {
    const errors = {};
    schema.sections.forEach((section) => {
      section.fields.forEach((field) => {
        if (field.editOnly && modalMode !== 'edit') return;
        if (field.required && !String(formData[field.name] ?? '').trim()) {
          errors[field.name] = `${field.label} is required.`;
        }
      });
    });
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSave(event) {
  event.preventDefault();
  setSubmitError('');

  if (!validateForm()) return;

  try {
    if (modalMode === 'add') {
      await masterDataService.addRecord(
        schema.id,
        schema.primaryKey,
        formData
      );

      setSelectedKey(String(formData[schema.primaryKey]).trim());
    } else if (modalMode === 'edit') {
      await masterDataService.updateRecord(
        schema.id,
        schema.primaryKey,
        formData[schema.primaryKey],
        formData
      );
    }

    await refreshRecords();
    setModalMode(null);
  } catch (error) {
    setSubmitError(
      error.response?.data?.message ||
      error.message ||
      'Unable to save record.'
    );
  }
}

async function handleConfirmDelete() {
  if (!selectedRecord) return;

  const databaseIdFields = {
    group: 'itemGroupId',
    range: 'rangeId',
    category: 'categoryId',
    colors: 'colorId',
    materials: 'materialId',
    style: 'styleId',
    division: 'divisionId',
    buyer: 'buyerId',
    supplier: 'supplierId',
    contractor: 'contractorId'
  };

  try {
    await masterDataService.deleteRecord(
      schema.id,
      schema.primaryKey,
      selectedRecord[schema.primaryKey],
      selectedRecord[databaseIdFields[schema.id]]
    );

    setSelectedKey(null);
    setIsDeleteOpen(false);
    await refreshRecords();
  } catch (error) {
    setSubmitError(
      error.response?.data?.message ||
      error.message ||
      'Unable to delete record.'
    );
    setIsDeleteOpen(false);
  }
}

  function openPrintModal() {
    if (schema.print?.directPrint) {
      setIsPrintPreviewOpen(true);
      setTimeout(() => {
        window.print();
      }, 100);
      return;
    }
    setPrintRangeMode('all');
    setFromCode('');
    setFromName('');
    setToCode('');
    setToName('');
    setIncludeAddressInPrint(false);
    setIsPrintConfigOpen(true);
  }

  const printRows = useMemo(() => {
    if (schema.print?.directPrint || (schema.print?.showRecordRangeRadio && printRangeMode === 'all')) {
      return filteredRecords;
    }
    const from = fromCode.trim().toLowerCase();
    const to = toCode.trim().toLowerCase();
    if (!from && !to) return filteredRecords;

    return filteredRecords.filter((item) => {
      const code = String(item[schema.primaryKey] ?? '').toLowerCase();
      if (from && code < from) return false;
      if (to && code > to) return false;
      return true;
    });
  }, [filteredRecords, printRangeMode, fromCode, toCode, schema.primaryKey, schema.print]);

  const printColumns = useMemo(() => {
    if (!schema.print?.addressCheckboxLabel || !includeAddressInPrint) {
      return schema.columns;
    }
    const alreadyHasAddress = schema.columns.some((c) => c.key === 'address');
    if (alreadyHasAddress) return schema.columns;
    return [...schema.columns, { key: 'address', label: 'Address' }];
  }, [schema.columns, schema.print, includeAddressInPrint]);

  function handleDirectPrint() {
    setIsPrintConfigOpen(false);
    setIsPrintPreviewOpen(true);
    setTimeout(() => {
      window.print();
    }, 100);
  }

  return (
    <div className="master-screen">
      <div className="master-screen-header">
        <h2 className="master-screen-title">{schema.title}</h2>
      </div>

      <ActionToolbar
        actions={schema.actions}
        hasSelection={Boolean(selectedRecord)}
        isFilterOpen={isFilterOpen}
        onAdd={openAddModal}
        onEdit={() => openEditModal(selectedRecord)}
        onDelete={() => setIsDeleteOpen(true)}
        onPrint={openPrintModal}
        onToggleFilter={() => setIsFilterOpen((prev) => !prev)}
        onClose={() => navigate(parentPath)}
      />

      {schema.hasNameFilter && (
        <FilterBar
          isOpen={isFilterOpen}
          onApply={() => {
            setAppliedNameFilter(draftNameFilter);
            setSelectedKey(null);
          }}
          onClear={() => {
            setDraftNameFilter('');
            setAppliedNameFilter('');
            setSelectedKey(null);
          }}
        >
          <FormField
            id={`filter-${schema.id}-name`}
            label="Name (Like)"
            value={draftNameFilter}
            onChange={setDraftNameFilter}
            placeholder="Contains text..."
          />
        </FilterBar>
      )}

      <DataTable
        columns={schema.columns}
        rows={filteredRecords}
        rowKey={schema.primaryKey}
        selectedKey={selectedKey}
        onSelectRow={(row) => setSelectedKey(row[schema.primaryKey])}
        onDoubleClickRow={(row) => openEditModal(row)}
      />

      <Modal
        isOpen={Boolean(modalMode)}
        onClose={() => setModalMode(null)}
        title={modalMode === 'edit' ? schema.editTitle : schema.addTitle}
        size={schema.modalSize || 'md'}
        footer={
          <>
            <div>
              {modalMode === 'edit' && schema.hasRecordNav && (
                <RecordNavigation
                  canPrev={selectedIndex > 0}
                  canNext={selectedIndex >= 0 && selectedIndex < filteredRecords.length - 1}
                  onPrev={() => handleNavigateRecord(-1)}
                  onNext={() => handleNavigateRecord(1)}
                />
              )}
            </div>
            <div className="modal-footer-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setModalMode(null)}
              >
                Cancel
              </button>
              <button type="submit" form="master-record-form" className="btn btn-primary">
                OK
              </button>
            </div>
          </>
        }
      >
        <form id="master-record-form" onSubmit={handleSave} noValidate>
          {submitError && (
            <div className="auth-alert" role="alert">
              {submitError}
            </div>
          )}

          {schema.sections.map((section, idx) => (
            <FormSection key={idx} title={section.title} columns={section.columns}>
              {section.fields
                .filter((field) => !field.editOnly || modalMode === 'edit')
                .map((field) => (
                  <FormField
                    key={field.name}
                    id={`field-${field.name}`}
                    label={field.label}
                    type={field.type}
                    value={formData[field.name]}
                    onChange={(val) => handleFieldChange(field.name, val)}
                    options={field.options}
                    required={field.required}
                    disabled={field.readOnly || (modalMode === 'edit' && field.isPrimaryKey)}
                    error={formErrors[field.name]}
                    size={field.size}
                    colSpan={field.colSpan}
                  />
                ))}
            </FormSection>
          ))}
        </form>
      </Modal>

      <ConfirmationDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        title={`Delete ${schema.title}`}
        message={
          selectedRecord
            ? `Are you sure you want to delete "${selectedRecord[schema.primaryKey]} - ${selectedRecord[schema.labelField] || ''}"?`
            : 'Are you sure you want to delete the selected record?'
        }
      />

      <PrintConfiguration
        isOpen={isPrintConfigOpen}
        onClose={() => setIsPrintConfigOpen(false)}
        title={schema.printTitle}
        showRecordRangeRadio={schema.print?.showRecordRangeRadio ?? true}
        rangeLabel={schema.print?.rangeLabel || 'Record Range'}
        selectedLabel={schema.print?.selectedLabel || 'Selected Record'}
        rangeMode={printRangeMode}
        onRangeModeChange={setPrintRangeMode}
        fromCode={fromCode}
        fromName={fromName}
        toCode={toCode}
        toName={toName}
        onFromSelect={(rec) => {
          setFromCode(String(rec[schema.primaryKey]));
          setFromName(String(rec[schema.labelField] ?? ''));
        }}
        onToSelect={(rec) => {
          setToCode(String(rec[schema.primaryKey]));
          setToName(String(rec[schema.labelField] ?? ''));
        }}
        onFromCodeChange={(val) => {
          setFromCode(val);
          const match = records.find(
            (r) => String(r[schema.primaryKey]).toLowerCase() === val.trim().toLowerCase()
          );
          setFromName(match ? String(match[schema.labelField] ?? '') : '');
        }}
        onToCodeChange={(val) => {
          setToCode(val);
          const match = records.find(
            (r) => String(r[schema.primaryKey]).toLowerCase() === val.trim().toLowerCase()
          );
          setToName(match ? String(match[schema.labelField] ?? '') : '');
        }}
        records={records}
        codeField={schema.primaryKey}
        nameField={schema.labelField}
        extraControls={
          schema.print?.addressCheckboxLabel ? (
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={includeAddressInPrint}
                onChange={(e) => setIncludeAddressInPrint(e.target.checked)}
              />
              <span>{schema.print.addressCheckboxLabel}</span>
            </label>
          ) : null
        }
        onPreview={() => {
          setIsPrintConfigOpen(false);
          setIsPrintPreviewOpen(true);
        }}
        onPrint={handleDirectPrint}
        closeLabel={schema.print?.closeLabel || 'Close'}
      />

      <PrintPreview
        isOpen={isPrintPreviewOpen}
        onClose={() => setIsPrintPreviewOpen(false)}
        title={schema.title}
        columns={printColumns}
        rows={printRows}
        rowKey={schema.primaryKey}
      />
    </div>
  );
  
}