import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Image as ImageIcon, Eye, Printer } from 'lucide-react';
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

const ITEM_TYPES = ['Leather', 'Lining', 'Hardware', 'Fabric', 'Packaging', 'Consumables', 'Other'];
const ITEM_SPECS = ['Raw Material', 'Semi-Finished', 'Accessory', 'Consumable', 'Packing Material'];

const INITIAL_FORM = {
  itemCode: '',
  itemName: '',
  reference: '',
  itemType: '',
  uom: '',
  groupCode: '',
  groupName: '',
  location: '',
  areaSqrInch: '0.00',
  colorCode: '',
  colorName: '',
  length: '0.00',
  openingStock: '0.00',
  openingRate: '0.00',
  openingValue: '0.00',
  itemRate: '0.000',
  gstPercent: '0.00',
  minStockLevel: '0.00',
  maxStockLevel: '0.00',
  wastagePercent: '0.00',
  reorderLevel: '0.00',
  picture: '',
  lastPurchaseDate: '',
  daysLying: '0',
  lastConsumptionDate: '',
  itemSpecification: '',
  hsnCode: '',
  narration: '',
};

const INITIAL_FILTER = {
  groupCode: '',
  groupName: '',
  itemType: '',
  itemSpecification: '',
  colorCode: '',
  colorName: '',
  itemName: '',
};

export default function MaterialsMaster({ parentPath }) {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
const [records, setRecords] = useState([]);
const [groupRecords, setGroupRecords] = useState([]);
const [colorRecords, setColorRecords] = useState([]);
const [isLoading, setIsLoading] = useState(true);

useEffect(() => {
  let isMounted = true;

  async function loadMasterData() {
    try {
      setIsLoading(true);

      const [materials, groups, colors] = await Promise.all([
        masterDataService.getRecords('materials'),
        masterDataService.getRecords('group'),
        masterDataService.getRecords('colors')
      ]);

      if (isMounted) {
        setRecords(Array.isArray(materials) ? materials : []);
        setGroupRecords(Array.isArray(groups) ? groups : []);
        setColorRecords(Array.isArray(colors) ? colors : []);
      }
    } catch (error) {
      console.error('Materials loading error:', error);
      if (isMounted) {
        setRecords([]);
        setGroupRecords([]);
        setColorRecords([]);
      }
    } finally {
      if (isMounted) setIsLoading(false);
    }
  }

  loadMasterData();

  return () => {
    isMounted = false;
  };
}, []);

  const [selectedKey, setSelectedKey] = useState(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [draftFilter, setDraftFilter] = useState(INITIAL_FILTER);
  const [appliedFilter, setAppliedFilter] = useState(INITIAL_FILTER);

  const [modalMode, setModalMode] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);
  const [isNarrationOpen, setIsNarrationOpen] = useState(false);
  const [narrationDraft, setNarrationDraft] = useState('');

  const [isPrintConfigOpen, setIsPrintConfigOpen] = useState(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [printMode, setPrintMode] = useState('all');
  const [groupFrom, setGroupFrom] = useState({ code: '', name: '' });
  const [groupTo, setGroupTo] = useState({ code: '', name: '' });
  const [itemFrom, setItemFrom] = useState({ code: '', name: '' });
  const [itemTo, setItemTo] = useState({ code: '', name: '' });
  const [showPhotoInPrint, setShowPhotoInPrint] = useState(false);

  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      if (
        appliedFilter.groupCode &&
        String(item.groupCode ?? '').toLowerCase() !== appliedFilter.groupCode.trim().toLowerCase()
      ) {
        return false;
      }
      if (appliedFilter.itemType && item.itemType !== appliedFilter.itemType) {
        return false;
      }
      if (appliedFilter.itemSpecification && item.itemSpecification !== appliedFilter.itemSpecification) {
        return false;
      }
      if (
        appliedFilter.colorCode &&
        String(item.colorCode ?? '').toLowerCase() !== appliedFilter.colorCode.trim().toLowerCase()
      ) {
        return false;
      }
      if (
        appliedFilter.itemName &&
        !String(item.itemName ?? '').toLowerCase().includes(appliedFilter.itemName.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [records, appliedFilter]);

  const selectedRecord = useMemo(
    () => filteredRecords.find((r) => String(r.itemCode) === String(selectedKey)) || null,
    [filteredRecords, selectedKey]
  );

  const selectedIndex = useMemo(
    () => filteredRecords.findIndex((r) => String(r.itemCode) === String(selectedKey)),
    [filteredRecords, selectedKey]
  );

const refreshRecords = useCallback(async () => {
  const data = await masterDataService.getRecords('materials');
  setRecords(Array.isArray(data) ? data : []);
}, []);
  const columns = useMemo(
    () => [
      { key: 'itemCode', label: 'Item Code', width: '130px' },
      { key: 'itemName', label: 'Item Name', width: '240px' },
      { key: 'hsnCode', label: 'HSN Code', width: '110px' },
      { key: 'uom', label: 'UOM', width: '80px' },
      { key: 'itemRate', label: 'Rate', width: '100px', align: 'right' },
      { key: 'openingStock', label: 'Current Stock', width: '120px', align: 'right' },
      { key: 'itemType', label: 'Item Type', width: '120px' },
      { key: 'location', label: 'Location', width: '130px' },
    ],
    []
  );

  function openAddModal() {
    setFormData(INITIAL_FORM);
    setFormErrors({});
    setSubmitError('');
    setModalMode('add');
  }

  function openEditModal(record) {
    if (!record) return;
    setSelectedKey(record.itemCode);
    setFormData({ ...INITIAL_FORM, ...record });
    setFormErrors({});
    setSubmitError('');
    setModalMode('edit');
  }

  function handleCopy() {
    if (!selectedRecord) return;
    setFormData({
      ...INITIAL_FORM,
      ...selectedRecord,
      itemCode: '',
    });
    setFormErrors({});
    setSubmitError('');
    setModalMode('add');
  }

  function handleFieldChange(fieldName, value) {
    setFormData((prev) => ({ ...prev, [fieldName]: value }));
    if (formErrors[fieldName]) {
      setFormErrors((prev) => ({ ...prev, [fieldName]: '' }));
    }
  }

  function handlePictureSelect(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      handleFieldChange('picture', String(reader.result || ''));
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  }

  function validateForm() {
    const errors = {};
    if (!String(formData.itemCode).trim()) {
      errors.itemCode = 'Item Code is required.';
    }
    if (!String(formData.itemName).trim()) {
      errors.itemName = 'Item Name is required.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

async function handleSave(event) {
  event.preventDefault();
  setSubmitError('');

  if (!validateForm()) return;

  try {
    let savedCode = String(formData.itemCode).trim();

    if (modalMode === 'add') {
      const created = await masterDataService.addRecord('materials', 'itemCode', formData);
      savedCode = created?.itemCode || savedCode;
    } else if (modalMode === 'edit') {
      await masterDataService.updateRecord(
        'materials',
        'itemCode',
        formData.itemCode,
        formData
      );
    }

    await refreshRecords();
    setSelectedKey(savedCode);
    setModalMode(null);
  } catch (error) {
    setSubmitError(error.message || 'Unable to save material.');
  }
}
 async function handleConfirmDelete() {
  if (!selectedRecord) return;

  try {
    await masterDataService.deleteRecord(
      'materials',
      'itemCode',
      selectedRecord.itemCode,
      selectedRecord.materialId
    );

    setSelectedKey(null);
    setIsDeleteOpen(false);
    await refreshRecords();
  } catch (error) {
    console.error('Material delete error:', error);
    setSubmitError(error.message || 'Unable to delete material.');
  }
}
  function handleNavigateRecord(offset) {
    const nextIndex = selectedIndex + offset;
    if (nextIndex < 0 || nextIndex >= filteredRecords.length) return;
    openEditModal(filteredRecords[nextIndex]);
  }

  const printRows = useMemo(() => {
    if (printMode === 'all') return filteredRecords;
    if (printMode === 'groupRange' || printMode === 'groupTagging') {
      const from = groupFrom.code.trim().toLowerCase();
      const to = groupTo.code.trim().toLowerCase();
      if (!from && !to) return filteredRecords;
      return filteredRecords.filter((item) => {
        const g = String(item.groupCode ?? '').toLowerCase();
        if (from && g < from) return false;
        if (to && g > to) return false;
        return true;
      });
    }
    if (printMode === 'itemRange') {
      const from = itemFrom.code.trim().toLowerCase();
      const to = itemTo.code.trim().toLowerCase();
      if (!from && !to) return filteredRecords;
      return filteredRecords.filter((item) => {
        const code = String(item.itemCode ?? '').toLowerCase();
        if (from && code < from) return false;
        if (to && code > to) return false;
        return true;
      });
    }
    return filteredRecords;
  }, [filteredRecords, printMode, groupFrom, groupTo, itemFrom, itemTo]);

  const printColumns = useMemo(() => {
    if (!showPhotoInPrint) return columns;
    return [
      ...columns,
      {
        key: 'picture',
        label: 'Photo',
        render: (val) => (val ? 'Attached' : '—'),
      },
    ];
  }, [columns, showPhotoInPrint]);

  return (
    <div className="master-screen">
      <div className="master-screen-header">
        <h2 className="master-screen-title">Materials</h2>
      </div>

      <ActionToolbar
        actions={['add', 'edit', 'delete', 'print', 'copy', 'filter', 'close']}
        hasSelection={Boolean(selectedRecord)}
        isFilterOpen={isFilterOpen}
        onAdd={openAddModal}
        onEdit={() => openEditModal(selectedRecord)}
        onDelete={() => setIsDeleteOpen(true)}
        onPrint={() => setIsPrintConfigOpen(true)}
        onCopy={handleCopy}
        onToggleFilter={() => setIsFilterOpen((prev) => !prev)}
        onClose={() => navigate(parentPath)}
      />

      <FilterBar
        isOpen={isFilterOpen}
        onApply={() => {
          setAppliedFilter(draftFilter);
          setSelectedKey(null);
        }}
        onClear={() => {
          setDraftFilter(INITIAL_FILTER);
          setAppliedFilter(INITIAL_FILTER);
          setSelectedKey(null);
        }}
      >
        <SearchableLookup
          id="filter-mat-group"
          label="Group"
          nameLabel="Group Name"
          codeValue={draftFilter.groupCode}
          nameValue={draftFilter.groupName}
          records={groupRecords}
          codeField="groupCode"
          nameField="groupName"
          popupTitle="Select Group"
          onSelect={(rec) =>
            setDraftFilter((prev) => ({
              ...prev,
              groupCode: rec.groupCode,
              groupName: rec.groupName,
            }))
          }
          onCodeChange={(val) =>
            setDraftFilter((prev) => ({ ...prev, groupCode: val, groupName: '' }))
          }
        />

        <FormField
          id="filter-mat-type"
          label="Item Type"
          type="select"
          value={draftFilter.itemType}
          onChange={(val) => setDraftFilter((prev) => ({ ...prev, itemType: val }))}
          options={ITEM_TYPES}
        />

        <FormField
          id="filter-mat-spec"
          label="Item Specification"
          type="select"
          value={draftFilter.itemSpecification}
          onChange={(val) => setDraftFilter((prev) => ({ ...prev, itemSpecification: val }))}
          options={ITEM_SPECS}
        />

        <SearchableLookup
          id="filter-mat-color"
          label="Color"
          nameLabel="Color Name"
          codeValue={draftFilter.colorCode}
          nameValue={draftFilter.colorName}
          records={colorRecords}
          codeField="colorCode"
          nameField="colorName"
          popupTitle="Select Color"
          onSelect={(rec) =>
            setDraftFilter((prev) => ({
              ...prev,
              colorCode: rec.colorCode,
              colorName: rec.colorName,
            }))
          }
          onCodeChange={(val) =>
            setDraftFilter((prev) => ({ ...prev, colorCode: val, colorName: '' }))
          }
        />

        <FormField
          id="filter-mat-name"
          label="Item Name (Like)"
          value={draftFilter.itemName}
          onChange={(val) => setDraftFilter((prev) => ({ ...prev, itemName: val }))}
          placeholder="Contains text..."
        />
      </FilterBar>

      {isLoading && (
        <div className="auth-alert" role="status">Loading materials...</div>
      )}

      <DataTable
        columns={columns}
        rows={filteredRecords}
        rowKey="itemCode"
        selectedKey={selectedKey}
        onSelectRow={(row) => setSelectedKey(row.itemCode)}
        onDoubleClickRow={(row) => openEditModal(row)}
      />

      <Modal
        isOpen={Boolean(modalMode)}
        onClose={() => setModalMode(null)}
        title={modalMode === 'edit' ? 'Edit an Item' : 'Add an Item'}
        size="lg"
        footer={
          <>
            <div>
              {modalMode === 'edit' && (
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
              <button type="submit" form="materials-form" className="btn btn-primary">
                OK
              </button>
            </div>
          </>
        }
      >
        <form id="materials-form" onSubmit={handleSave} noValidate>
          {submitError && (
            <div className="auth-alert" role="alert">
              {submitError}
            </div>
          )}

          <FormSection title="Basic Information" columns={3}>
            <FormField
              id="mat-itemCode"
              label="Item Code"
              value={formData.itemCode}
              onChange={(val) => handleFieldChange('itemCode', val)}
              required
              disabled={modalMode === 'edit'}
              error={formErrors.itemCode}
              size="compact"
            />
            <FormField
              id="mat-itemName"
              label="Item Name"
              value={formData.itemName}
              onChange={(val) => handleFieldChange('itemName', val)}
              required
              error={formErrors.itemName}
            />
            <FormField
              id="mat-reference"
              label="Reference"
              value={formData.reference}
              onChange={(val) => handleFieldChange('reference', val)}
            />
            <FormField
              id="mat-itemType"
              label="Item Type"
              type="select"
              value={formData.itemType}
              onChange={(val) => handleFieldChange('itemType', val)}
              options={ITEM_TYPES}
            />
            <FormField
              id="mat-uom"
              label="UOM"
              value={formData.uom}
              onChange={(val) => handleFieldChange('uom', val)}
              size="compact"
            />
            <FormField
              id="mat-location"
              label="Location"
              value={formData.location}
              onChange={(val) => handleFieldChange('location', val)}
            />
          </FormSection>

          <FormSection title="Group & Color Classification" columns={1}>
            <SearchableLookup
              id="mat-groupCode"
              label="Group Code"
              nameLabel="Group Name"
              codeValue={formData.groupCode}
              nameValue={formData.groupName}
              records={groupRecords}
              codeField="groupCode"
              nameField="groupName"
              popupTitle="Select Group"
              onSelect={(rec) => {
                handleFieldChange('groupCode', rec.groupCode);
                handleFieldChange('groupName', rec.groupName);
              }}
              onCodeChange={(val) => {
                handleFieldChange('groupCode', val);
                const match = groupRecords.find(
                  (g) => String(g.groupCode).toLowerCase() === val.trim().toLowerCase()
                );
                handleFieldChange('groupName', match ? match.groupName : '');
              }}
            />

            <SearchableLookup
              id="mat-colorCode"
              label="Color"
              nameLabel="Color Name"
              codeValue={formData.colorCode}
              nameValue={formData.colorName}
              records={colorRecords}
              codeField="colorCode"
              nameField="colorName"
              popupTitle="Select Color"
              onSelect={(rec) => {
                handleFieldChange('colorCode', rec.colorCode);
                handleFieldChange('colorName', rec.colorName);
              }}
              onCodeChange={(val) => {
                handleFieldChange('colorCode', val);
                const match = colorRecords.find(
                  (c) => String(c.colorCode).toLowerCase() === val.trim().toLowerCase()
                );
                handleFieldChange('colorName', match ? match.colorName : '');
              }}
            />
          </FormSection>

          <FormSection title="Dimensions, Stock, Tax & Rates" columns={3}>
            <FormField
              id="mat-area"
              label="Area in Sqr.Inch"
              type="number"
              value={formData.areaSqrInch}
              onChange={(val) => handleFieldChange('areaSqrInch', val)}
              size="compact"
            />
            <FormField
              id="mat-length"
              label="Length"
              type="number"
              value={formData.length}
              onChange={(val) => handleFieldChange('length', val)}
              size="compact"
            />
            <FormField
              id="mat-openingStock"
              label="Opening Stock"
              type="number"
              value={formData.openingStock}
              onChange={(val) => handleFieldChange('openingStock', val)}
              size="compact"
            />
            <FormField
              id="mat-openingRate"
              label="Opening Rate"
              type="number"
              value={formData.openingRate}
              onChange={(val) => handleFieldChange('openingRate', val)}
              size="compact"
            />
            <FormField
              id="mat-openingValue"
              label="Opening Value"
              type="number"
              value={formData.openingValue}
              onChange={(val) => handleFieldChange('openingValue', val)}
              size="compact"
            />
            <FormField
              id="mat-itemRate"
              label="Item Rate"
              type="number"
              step="0.001"
              value={formData.itemRate}
              onChange={(val) => handleFieldChange('itemRate', val)}
              size="compact"
            />
            <FormField
              id="mat-gst"
              label="GST (%)"
              type="number"
              value={formData.gstPercent}
              onChange={(val) => handleFieldChange('gstPercent', val)}
              size="compact"
            />
            <FormField
              id="mat-minStock"
              label="Min. Stock Level"
              type="number"
              value={formData.minStockLevel}
              onChange={(val) => handleFieldChange('minStockLevel', val)}
              size="compact"
            />
            <FormField
              id="mat-maxStock"
              label="Max. Stock Level"
              type="number"
              value={formData.maxStockLevel}
              onChange={(val) => handleFieldChange('maxStockLevel', val)}
              size="compact"
            />
            <FormField
              id="mat-wastage"
              label="Wastage (%)"
              type="number"
              value={formData.wastagePercent}
              onChange={(val) => handleFieldChange('wastagePercent', val)}
              size="compact"
            />
            <FormField
              id="mat-reorder"
              label="Reorder Level"
              type="number"
              value={formData.reorderLevel}
              onChange={(val) => handleFieldChange('reorderLevel', val)}
              size="compact"
            />
          </FormSection>

          <FormSection title="Image Upload" columns={1}>
            <div className="picture-panel">
              <div className="picture-preview-box">
                {formData.picture ? (
                  <img src={formData.picture} alt="Material" className="picture-preview-img" />
                ) : (
                  <div className="picture-empty">
                    <ImageIcon size={24} />
                    <span>Picture</span>
                  </div>
                )}
              </div>
              <div className="picture-actions">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handlePictureSelect}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Select
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleFieldChange('picture', '')}
                  disabled={!formData.picture}
                >
                  Delete
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setIsImagePreviewOpen(true)}
                  disabled={!formData.picture}
                >
                  Preview
                </button>
              </div>
            </div>
          </FormSection>

          <FormSection title="Dates & Classification" columns={3}>
            <FormField
              id="mat-lastPurchase"
              label="Last Purchase Date"
              type="date"
              value={formData.lastPurchaseDate}
              onChange={(val) => handleFieldChange('lastPurchaseDate', val)}
              size="compact"
            />
            <FormField
              id="mat-daysLying"
              label="Days Lying from Purchase"
              type="number"
              step="1"
              value={formData.daysLying}
              onChange={(val) => handleFieldChange('daysLying', val)}
              size="compact"
            />
            <FormField
              id="mat-lastConsumption"
              label="Last Consumption Date"
              type="date"
              value={formData.lastConsumptionDate}
              onChange={(val) => handleFieldChange('lastConsumptionDate', val)}
              size="compact"
            />
            <FormField
              id="mat-itemSpec"
              label="Item Specification"
              type="select"
              value={formData.itemSpecification}
              onChange={(val) => handleFieldChange('itemSpecification', val)}
              options={ITEM_SPECS}
            />
            <FormField
              id="mat-hsn"
              label="HSN Code"
              value={formData.hsnCode}
              onChange={(val) => handleFieldChange('hsnCode', val)}
              size="compact"
            />
            <div className="form-field">
              <label className="form-label" htmlFor="mat-narration">
                Narration
              </label>
              <div className="lookup-input-row">
                <input
                  id="mat-narration"
                  type="text"
                  className="input"
                  value={formData.narration}
                  onChange={(e) => handleFieldChange('narration', e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-secondary lookup-btn"
                  onClick={() => {
                    setNarrationDraft(formData.narration);
                    setIsNarrationOpen(true);
                  }}
                  aria-label="Edit Narration"
                >
                  <Search size={15} />
                </button>
              </div>
            </div>
          </FormSection>
        </form>
      </Modal>

      <Modal
        isOpen={isImagePreviewOpen}
        onClose={() => setIsImagePreviewOpen(false)}
        title="Material Picture Preview"
        size="md"
      >
        {formData.picture && (
          <img
            src={formData.picture}
            alt="Material Preview"
            style={{ maxWidth: '100%', maxHeight: '60vh', display: 'block', margin: '0 auto' }}
          />
        )}
      </Modal>

      <Modal
        isOpen={isNarrationOpen}
        onClose={() => setIsNarrationOpen(false)}
        title="Narration Details"
        size="sm"
        footer={
          <>
            <div />
            <div className="modal-footer-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setIsNarrationOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  handleFieldChange('narration', narrationDraft);
                  setIsNarrationOpen(false);
                }}
              >
                OK
              </button>
            </div>
          </>
        }
      >
        <FormField
          id="mat-narration-modal"
          label="Narration"
          type="textarea"
          rows={5}
          value={narrationDraft}
          onChange={setNarrationDraft}
        />
      </Modal>

      <ConfirmationDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Material"
        message={
          selectedRecord
            ? `Are you sure you want to delete "${selectedRecord.itemCode} - ${selectedRecord.itemName}"?`
            : 'Are you sure you want to delete the selected material?'
        }
      />

      <Modal
        isOpen={isPrintConfigOpen}
        onClose={() => setIsPrintConfigOpen(false)}
        title="Materials - Print Listing"
        size="lg"
        footer={
          <>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={showPhotoInPrint}
                onChange={(e) => setShowPhotoInPrint(e.target.checked)}
              />
              <span>Show Photo</span>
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
          <div>
            <span className="form-label">Range Selection</span>
            <div className="radio-row" style={{ flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: 'All' },
                { id: 'groupRange', label: 'By Group Range' },
                { id: 'itemRange', label: 'By Item Range' },
                { id: 'groupTagging', label: 'By Group Tagging' },
              ].map((opt) => (
                <label key={opt.id} className="radio-label">
                  <input
                    type="radio"
                    name="matPrintMode"
                    checked={printMode === opt.id}
                    onChange={() => setPrintMode(opt.id)}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <FormSection title="Group Code Range" columns={1}>
            <SearchableLookup
              id="print-mat-g-from"
              label="From Code"
              nameLabel="Group Name"
              codeValue={groupFrom.code}
              nameValue={groupFrom.name}
              records={groupRecords}
              codeField="groupCode"
              nameField="groupName"
              disabled={printMode !== 'groupRange' && printMode !== 'groupTagging'}
              onSelect={(r) => setGroupFrom({ code: r.groupCode, name: r.groupName })}
              onCodeChange={(val) => setGroupFrom({ code: val, name: '' })}
            />
            <SearchableLookup
              id="print-mat-g-to"
              label="To Code"
              nameLabel="Group Name"
              codeValue={groupTo.code}
              nameValue={groupTo.name}
              records={groupRecords}
              codeField="groupCode"
              nameField="groupName"
              disabled={printMode !== 'groupRange' && printMode !== 'groupTagging'}
              onSelect={(r) => setGroupTo({ code: r.groupCode, name: r.groupName })}
              onCodeChange={(val) => setGroupTo({ code: val, name: '' })}
            />
          </FormSection>

          <FormSection title="Item Code Range" columns={1}>
            <SearchableLookup
              id="print-mat-i-from"
              label="From Code"
              nameLabel="Item Name"
              codeValue={itemFrom.code}
              nameValue={itemFrom.name}
              records={records}
              codeField="itemCode"
              nameField="itemName"
              disabled={printMode !== 'itemRange'}
              onSelect={(r) => setItemFrom({ code: r.itemCode, name: r.itemName })}
              onCodeChange={(val) => setItemFrom({ code: val, name: '' })}
            />
            <SearchableLookup
              id="print-mat-i-to"
              label="To Code"
              nameLabel="Item Name"
              codeValue={itemTo.code}
              nameValue={itemTo.name}
              records={records}
              codeField="itemCode"
              nameField="itemName"
              disabled={printMode !== 'itemRange'}
              onSelect={(r) => setItemTo({ code: r.itemCode, name: r.itemName })}
              onCodeChange={(val) => setItemTo({ code: val, name: '' })}
            />
          </FormSection>
        </div>
      </Modal>

      <PrintPreview
        isOpen={isPrintPreviewOpen}
        onClose={() => setIsPrintPreviewOpen(false)}
        title="Materials"
        columns={printColumns}
        rows={printRows}
        rowKey="itemCode"
      />
    </div>
  );
}