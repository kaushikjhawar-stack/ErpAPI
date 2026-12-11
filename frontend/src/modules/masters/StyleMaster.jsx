import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Image as ImageIcon, Eye, Printer } from 'lucide-react';
import * as masterDataService from '../../services/masterDataService';
import { useAuth } from '../../context/AuthContext';
import ActionToolbar from '../../components/common/ActionToolbar';
import FilterBar from '../../components/forms/FilterBar';
import DataTable from '../../components/tables/DataTable';
import Modal from '../../components/common/Modal';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import Tabs from '../../components/common/Tabs';
import FormSection from '../../components/forms/FormSection';
import FormField from '../../components/forms/FormField';
import SearchableLookup from '../../components/common/SearchableLookup';
import PrintPreview from '../../components/common/PrintPreview';

const LEFT_RATES = [
  ['cuttingRatePerPart', 'Cutting Rate /Part', '0.000'],
  ['cuttingRatePerPcs', 'Cutting Rate /Pcs', '0.00'],
  ['skivingRate', 'Skiving Rate/Pcs', '0.00'],
  ['splittingRate', 'Splitting Rate/Pcs', '0.00'],
  ['clickingRate', 'Clicking Rate/Pcs', '0.00'],
  ['embossingRate', 'Embossing Rate/Pcs', '0.00'],
  ['linningCuttingRate', 'Linning Cutting Rate/Pcs', '0.00'],
  ['stichingRate', 'Stiching Rate/Pcs', '0.00'],
  ['finishingRate', 'Finishing Rate/Pcs', '0.00'],
  ['strapMakingRate', 'Strap Making Rate/Pcs', '0.00'],
  ['rivingEyeletingRate', 'Riving & Eyeleting Rate/Pcs', '0.00'],
  ['embroideryRate', 'Embroidery Rate/Pcs', '0.00'],
  ['adhesiveSprayRate', 'Adhesive Spray Rate/Pcs', '0.00'],
  ['reinforceCuttingRate', 'Reinforce Cutting Rate/Pcs', '0.00'],
  ['designRate', 'Design Rate', '0.00'],
  ['cleaningRate', 'Cleaning Rt/Pcs', '0.00'],
  ['stuffingRate', 'Stuffing Rt/Pcs', '0.00'],
  ['canvasCuttingRate', 'Canvas Cutting Rate / Pcs', '0.00'],
];

const RIGHT_RATES = [
  ['laserCuttingRate', 'Laser Cutting Rate /Pcs', '0.00'],
  ['printingRate', 'Printing Rate / pcs', '0.00'],
  ['liningMakingRate', 'Lining Making Rate / Pcs', '0.00'],
  ['packagingRate', 'Packaging Rate / Pcs', '0.00'],
  ['fittingLastingRate', 'Fitting-Lasting Rate / Pcs', '0.00'],
  ['pastingRate', 'Pasting Rate / Pcs', '0.00'],
  ['sprayFinishRate', 'Spray-Finish Rate / Pcs', '0.00'],
  ['gulchiKhurpaRate', 'Gulchi-Khurpa Rate / Pcs', '0.00'],
  ['edgeInkingRate', 'Edge-Inking Rate / Pcs', '0.00'],
  ['washingRate', 'Washing Rate / Pcs', '0.00'],
  ['dryingRate', 'Drying Rate / Pcs', '0.00'],
  ['rotoRate', 'ROTO Rate / Pcs', '0.00'],
  ['frontPartRate', 'Front Part Rate / Pcs', '0.00'],
  ['backPartRate', 'Back Part Rate / Pcs', '0.00'],
  ['gussetSetPartRate', 'Gusset Set Part Rate / Pcs', '0.00'],
  ['gripHandleRate', 'Grip Handle Rate / Pcs', '0.00'],
  ['assemblingRate', 'Assembling Rate / Pcs', '0.00'],
  ['tagMakingRate', 'Tag Making Rate / Pcs', '0.00'],
  ['flapSetRate', 'Flap Set Rate / Pcs', '0.00'],
  ['frontLiningRate', 'Front Lining Rate / Pcs', '0.00'],
  ['backLiningRate', 'Back Lining Rate / Pcs', '0.00'],
  ['finalCuttingRate', 'Final Cutting Rate / Pcs', '0.00'],
];

const MACHINE_OPERATIONS = [
  'Splitting', 'Clicking', 'Embossing', 'Linning Cutting', 'Stiching', 'Finishing',
  'Design', 'Strap Making', 'Riveting', 'Fitting-Lasting', 'Spray-Finish', 'Washing',
  'Drying', 'Skiving', 'Embroidery', 'Adhesive Spray', 'Reinforce Cutting', 'Cleaning',
  'Stuffing', 'Laser Cut', 'Printing', 'Lining Making', 'Packaging', 'Pasting',
  'Gulchi-Khurpa', 'Edge-Inking', 'ROTO', 'Turning', 'Zig Zag', 'Quality Control',
  'Front Part', 'Back Part', 'Gusset Set Part', 'Grip Handle', 'Assembling', 'Tag Making',
  'Flap Set', 'Front Lining', 'Back Lining', 'Final Cutting', 'Canvas Cutting', 'Counting',
  'Belu Making', 'Talla Making', 'Pouch Making', 'Laser Design', 'Frame Fitting',
  'Zipper Cutting', 'Logo Fitting', 'Quilting', 'Weaving', 'Stopper Fixing', 'Hand Design',
  'Inside Stitching', 'Supervision', 'Binding', 'Cuff Binding', 'Dipping', 'Button Fitting',
];

const ADDITIONAL_RATES = [
  ['countingRate', 'Counting Rate / Pcs'],
  ['beluMakingRate', 'Belu Making Rate / Pcs'],
  ['tallaMakingRate', 'Talla Making Rate / Pcs'],
  ['pouchMakingRate', 'Pouch Making Rate / Pcs'],
  ['laserDesignRate', 'Laser Design Rate / Pcs'],
  ['frameFittingRate', 'Frame Fitting Rate / Pcs'],
  ['zipperCuttingRate', 'Zipper Cutting Rate / Pcs'],
  ['logoFittingRate', 'Logo Fitting Rate / Pcs'],
  ['quiltingRate', 'Quilting Rate / Pcs'],
  ['weavingRate', 'Weaving Rate / Pcs'],
  ['stopperFixingRate', 'Stopper Fixing Rate / Pcs'],
  ['handDesignRate', 'Hand Design Rate / Pcs'],
  ['insideStitchingRate', 'Inside Stitching Rate / Pcs'],
  ['supervisionRate', 'Supervision Rate / Pcs'],
  ['turningRate', 'Turning Rate / Pcs'],
  ['zigZagFixingRate', 'Zig Zag Fixing Rate / Pcs'],
  ['bindingRate', 'Binding Rate / Pcs'],
  ['cuffBindingRate', 'Cuff Binding Rate / Pcs'],
  ['dippingRate', 'Dipping Rate / Pcs'],
  ['buttonFittingRate', 'Button Fitting Rate / Pcs'],
  ['qualityControlRate', 'Quality Control Rate / Pcs'],
];

function createInitialForm() {
  const base = {
    styleNo: '',
    styleName: '',
    buyerStyleNo: '',
    styleDescription: '',
    noOfPart: '0',
    dimension: '',
    productionPart: '0',
    rangeCode: '',
    rangeName: '',
    buyerCode: '',
    buyerName: '',
    categoryCode: '',
    categoryName: '',
    collectionCode: '',
    seasonCode: '',
    colorCode: '',
    colorName: '',
    leatherUsed: '',
    skuRefNo: '',
    patternLocation: '',
    openingStock: '0',
    openingStockSegregation: '',
    unit: '',
    clickingPart: '0',
    splittingPart: '0',
    embossingPart: '0',
    rotoPart: '0',
    canvasCuttingPart: '0',
    embroideryPart: '0',
    patternRecdDate: '',
    clickDieMakingDate: '',
    hsnCode: '',
    picturePath: '',
    picture: '',
    fabricationRateInternal: '0.00',
    fabricationRateExternal: '0.00',
    fabricationInternalNote: '',
    fabricationExternalNote: '',
    labourChargesUpdatedOn: '',
    approved: false,
    approvedBy: '',
    applicableOperations: [],
    createdBy: '',
    createdOn: '',
  };

  [...LEFT_RATES, ...RIGHT_RATES].forEach(([key, , def]) => {
    base[key] = def;
  });
  ADDITIONAL_RATES.forEach(([key]) => {
    base[key] = '0.00';
  });

  return base;
}

const INITIAL_FILTER = {
  rangeCode: '',
  rangeName: '',
  buyerCode: '',
  buyerName: '',
  categoryCode: '',
  categoryName: '',
  colorCode: '',
  colorName: '',
  approved: '',
  styleNo: '',
};

export default function StyleMaster({ parentPath }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const fileInputRef = useRef(null);

  const [records, setRecords] = useState([]);
  const [rangeRecords, setRangeRecords] = useState([]);
  // Buyer API is not yet integrated; keep the existing lookup UI empty until it is.
  const [buyerRecords, setBuyerRecords] = useState([]);
  const [categoryRecords, setCategoryRecords] = useState([]);
  const [colorRecords, setColorRecords] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [selectedKey, setSelectedKey] = useState(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [draftFilter, setDraftFilter] = useState(INITIAL_FILTER);
  const [appliedFilter, setAppliedFilter] = useState(INITIAL_FILTER);

  const [modalMode, setModalMode] = useState(null);
  const [activeTab, setActiveTab] = useState('style');
  const [formData, setFormData] = useState(() => createInitialForm());
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);
  const [detailModal, setDetailModal] = useState(null);
  const [detailDraft, setDetailDraft] = useState('');

  const [isPrintConfigOpen, setIsPrintConfigOpen] = useState(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [printMode, setPrintMode] = useState('all');
  const [printRangeFrom, setPrintRangeFrom] = useState({ code: '', name: '' });
  const [printRangeTo, setPrintRangeTo] = useState({ code: '', name: '' });
  const [stylePrintSubMode, setStylePrintSubMode] = useState('range');
  const [printStyleFrom, setPrintStyleFrom] = useState('');
  const [printStyleTo, setPrintStyleTo] = useState('');
  const [printStyleTag, setPrintStyleTag] = useState('');
  const [printBuyerFrom, setPrintBuyerFrom] = useState({ code: '', name: '' });
  const [printBuyerTo, setPrintBuyerTo] = useState({ code: '', name: '' });

  const filteredRecords = useMemo(() => {
    return records.filter((item) => {
      if (appliedFilter.rangeCode && item.rangeCode !== appliedFilter.rangeCode) return false;
      if (appliedFilter.buyerCode && item.buyerCode !== appliedFilter.buyerCode) return false;
      if (appliedFilter.categoryCode && item.categoryCode !== appliedFilter.categoryCode) return false;
      if (appliedFilter.colorCode && item.colorCode !== appliedFilter.colorCode) return false;
      if (appliedFilter.approved === 'yes' && !item.approved) return false;
      if (appliedFilter.approved === 'no' && item.approved) return false;
      if (
        appliedFilter.styleNo &&
        !String(item.styleNo ?? '').toLowerCase().includes(appliedFilter.styleNo.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [records, appliedFilter]);

  const selectedRecord = useMemo(
    () => filteredRecords.find((r) => String(r.styleNo) === String(selectedKey)) || null,
    [filteredRecords, selectedKey]
  );

  const refreshRecords = useCallback(async () => {
    setLoadError('');
    setIsLoading(true);

    try {
      const [styles, ranges, categories, colors] = await Promise.all([
        masterDataService.getRecords('style'),
        masterDataService.getRecords('range'),
        masterDataService.getRecords('category'),
        masterDataService.getRecords('colors'),
      ]);
      console.log("STYLE API RESPONSE:", styles);
console.log("IS ARRAY:", Array.isArray(styles));
console.log("STYLE DATA:", styles?.data);

      setRecords(Array.isArray(styles) ? styles : []);
      setRangeRecords(Array.isArray(ranges) ? ranges : []);
      setCategoryRecords(Array.isArray(categories) ? categories : []);
      setColorRecords(Array.isArray(colors) ? colors : []);
      setBuyerRecords([]);
      
    } catch (error) {
      console.error('Style Master loading error:', error);
      setLoadError(error?.message || 'Unable to load Style Master records.');
      throw error;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshRecords().catch(() => {
      // The error is displayed in the page-level loadError message.
    });
  }, [refreshRecords]);

  const printRows = useMemo(() => {
    const compare = (value, boundary) =>
      String(value ?? '').localeCompare(String(boundary ?? ''), undefined, {
        numeric: true,
        sensitivity: 'base',
      });

    if (printMode === 'range') {
      return filteredRecords.filter((row) => {
        const code = row.rangeCode ?? '';
        if (printRangeFrom.code && compare(code, printRangeFrom.code) < 0) return false;
        if (printRangeTo.code && compare(code, printRangeTo.code) > 0) return false;
        return true;
      });
    }

    if (printMode === 'style') {
      if (stylePrintSubMode === 'tag') {
        return filteredRecords.filter(
          (row) => String(row.styleNo) === String(printStyleTag)
        );
      }
      return filteredRecords.filter((row) => {
        const styleNo = row.styleNo ?? '';
        if (printStyleFrom && compare(styleNo, printStyleFrom) < 0) return false;
        if (printStyleTo && compare(styleNo, printStyleTo) > 0) return false;
        return true;
      });
    }

    if (printMode === 'buyer') {
      return filteredRecords.filter((row) => {
        const code = row.buyerCode ?? '';
        if (printBuyerFrom.code && compare(code, printBuyerFrom.code) < 0) return false;
        if (printBuyerTo.code && compare(code, printBuyerTo.code) > 0) return false;
        return true;
      });
    }

    return filteredRecords;
  }, [
    filteredRecords,
    printMode,
    printRangeFrom.code,
    printRangeTo.code,
    stylePrintSubMode,
    printStyleFrom,
    printStyleTo,
    printStyleTag,
    printBuyerFrom.code,
    printBuyerTo.code,
  ]);

  const columns = useMemo(
    () => [
      { key: 'styleNo', label: 'Style No.', width: '140px' },
      { key: 'buyerStyleNo', label: 'Buyer Style No.', width: '130px' },
      { key: 'styleName', label: 'Style Name', width: '180px' },
      { key: 'colorCode', label: 'Color Code', width: '100px' },
      { key: 'colorName', label: 'Color Name', width: '130px' },
      { key: 'hsnCode', label: 'HSN Code', width: '100px' },
      { key: 'leatherUsed', label: 'Leather Used', width: '160px' },
      { key: 'buyerCode', label: 'Buy Code', width: '100px' },
      { key: 'buyerName', label: 'Buyer', width: '150px' },
      { key: 'noOfPart', label: 'No of Part', width: '100px', align: 'right' },
      { key: 'fabricationRateExternal', label: 'Fab Rt(External)', width: '130px', align: 'right' },
      { key: 'fabricationRateInternal', label: 'Fab.Rt(Internal)', width: '130px', align: 'right' },
      { key: 'openingStock', label: 'Current Stock', width: '110px', align: 'right' },
      { key: 'createdBy', label: 'Created By', width: '120px' },
      { key: 'createdOn', label: 'Created On', width: '120px' },
    ],
    []
  );

  function openAddModal() {
    setFormData(createInitialForm());
    setActiveTab('style');
    setFormErrors({});
    setSubmitError('');
    setModalMode('add');
  }

  function openEditModal(record) {
    if (!record) return;
    setSelectedKey(record.styleNo);
    setFormData({ ...createInitialForm(), ...record });
    setActiveTab('style');
    setFormErrors({});
    setSubmitError('');
    setModalMode('edit');
  }

  function handleCopy() {
    if (!selectedRecord) return;
    setFormData({
      ...createInitialForm(),
      ...selectedRecord,
      styleNo: '',
      createdBy: '',
      createdOn: '',
    });
    setActiveTab('style');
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

  function toggleOperation(opName) {
    setFormData((prev) => {
      const exists = prev.applicableOperations.includes(opName);
      return {
        ...prev,
        applicableOperations: exists
          ? prev.applicableOperations.filter((op) => op !== opName)
          : [...prev.applicableOperations, opName],
      };
    });
  }

  function handlePictureSelect(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setFormData((prev) => ({
        ...prev,
        picture: String(reader.result || ''),
        picturePath: file.name,
      }));
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  }

 
async function handleSave(event) {
  event.preventDefault();
  setSubmitError('');

  const errors = {};

  if (!String(formData.styleNo ?? '').trim()) {
    errors.styleNo = 'Style No. is required.';
  }

  if (!String(formData.styleName ?? '').trim()) {
    errors.styleName = 'Style Name is required.';
  }

  setFormErrors(errors);

  if (Object.keys(errors).length > 0) {
    setActiveTab('style');
    return;
  }

  setIsSaving(true);

  try {
    if (modalMode === 'add') {
      const payload = {
        ...formData,
        createdBy: user?.name || 'Admin User',
        createdOn: new Date().toLocaleDateString('en-GB'),
      };

      await masterDataService.addRecord(
        'style',
        'styleNo',
        payload
      );

      setSelectedKey(String(formData.styleNo).trim());
    } else if (modalMode === 'edit') {
      await masterDataService.updateRecord(
        'style',
        'styleNo',
        formData.styleNo,
        formData
      );
    }

    await refreshRecords();
    setModalMode(null);
  } catch (error) {
    console.error('Style save error:', error);
    setSubmitError(error.message || 'Unable to save style.');
  } finally {
    setIsSaving(false);
  }
}


 async function handleConfirmDelete() {
  if (!selectedRecord) return;

  setSubmitError('');

  try {
    await masterDataService.deleteRecord(
      'style',
      'styleNo',
      selectedRecord.styleNo,
      selectedRecord.styleId
    );

    setSelectedKey(null);
    setIsDeleteOpen(false);

    await refreshRecords();
  } catch (error) {
    console.error('Style delete error:', error);
    setSubmitError(error.message || 'Unable to delete style.');
  }
}
  return (
    <div className="master-screen">
      <div className="master-screen-header">
        <h2 className="master-screen-title">Style</h2>
      </div>
      {isLoading && <div className="workspace-subtitle">Loading Style Master records...</div>}
      {loadError && (
        <div className="auth-alert" role="alert">
          {loadError}
        </div>
      )}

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
          id="filter-style-range"
          label="Range"
          nameLabel="Range Name"
          codeValue={draftFilter.rangeCode}
          nameValue={draftFilter.rangeName}
          records={rangeRecords}
          codeField="rangeCode"
          nameField="rangeName"
          onSelect={(r) => setDraftFilter((p) => ({ ...p, rangeCode: r.rangeCode, rangeName: r.rangeName }))}
          onCodeChange={(v) => setDraftFilter((p) => ({ ...p, rangeCode: v, rangeName: '' }))}
        />
        <SearchableLookup
          id="filter-style-buyer"
          label="Buyer"
          nameLabel="Buyer Name"
          codeValue={draftFilter.buyerCode}
          nameValue={draftFilter.buyerName}
          records={buyerRecords}
          codeField="code"
          nameField="name"
          onSelect={(r) => setDraftFilter((p) => ({ ...p, buyerCode: r.code, buyerName: r.name }))}
          onCodeChange={(v) => setDraftFilter((p) => ({ ...p, buyerCode: v, buyerName: '' }))}
        />
        <SearchableLookup
          id="filter-style-cat"
          label="Category"
          nameLabel="Category Name"
          codeValue={draftFilter.categoryCode}
          nameValue={draftFilter.categoryName}
          records={categoryRecords}
          codeField="categoryCode"
          nameField="categoryName"
          onSelect={(r) => setDraftFilter((p) => ({ ...p, categoryCode: r.categoryCode, categoryName: r.categoryName }))}
          onCodeChange={(v) => setDraftFilter((p) => ({ ...p, categoryCode: v, categoryName: '' }))}
        />
        <SearchableLookup
          id="filter-style-color"
          label="Color"
          nameLabel="Color Name"
          codeValue={draftFilter.colorCode}
          nameValue={draftFilter.colorName}
          records={colorRecords}
          codeField="colorCode"
          nameField="colorName"
          onSelect={(r) => setDraftFilter((p) => ({ ...p, colorCode: r.colorCode, colorName: r.colorName }))}
          onCodeChange={(v) => setDraftFilter((p) => ({ ...p, colorCode: v, colorName: '' }))}
        />
        <FormField
          id="filter-style-approved"
          label="Approved"
          type="select"
          value={draftFilter.approved}
          onChange={(v) => setDraftFilter((p) => ({ ...p, approved: v }))}
          options={[
            { value: 'yes', label: 'Yes' },
            { value: 'no', label: 'No' },
          ]}
        />
        <FormField
          id="filter-style-no"
          label="Style No. (Like)"
          value={draftFilter.styleNo}
          onChange={(v) => setDraftFilter((p) => ({ ...p, styleNo: v }))}
        />
      </FilterBar>

      <DataTable
        columns={columns}
        rows={filteredRecords}
        rowKey="styleNo"
        selectedKey={selectedKey}
        onSelectRow={(row) => setSelectedKey(row.styleNo)}
        onDoubleClickRow={(row) => openEditModal(row)}
      />

      <Modal
        isOpen={Boolean(modalMode)}
        onClose={() => setModalMode(null)}
        title={modalMode === 'edit' ? 'Edit a Style' : 'Add a Style'}
        size="xl"
        footer={
          <>
            <div />
            <div className="modal-footer-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setModalMode(null)}>
                Cancel
              </button>
              <button
  type="submit"
  form="style-form"
  className="btn btn-primary"
  disabled={isSaving}
>
  {isSaving ? 'Saving...' : 'OK'}
</button>
            </div>
          </>
        }
      >
        <form id="style-form" onSubmit={handleSave} noValidate>
          {submitError && (
            <div className="auth-alert" role="alert">
              {submitError}
            </div>
          )}

          <Tabs
            tabs={[
              { id: 'style', label: 'Style' },
              { id: 'rates', label: 'Rate Details' },
              { id: 'other', label: 'Other' },
            ]}
            activeTab={activeTab}
            onChange={setActiveTab}
          />

          {activeTab === 'style' && (
            <div className="style-tab1-layout">
              <div>
                <FormSection title="Basic Information" columns={2}>
                  <FormField
                    id="st-styleNo"
                    label="Style No."
                    value={formData.styleNo}
                    onChange={(v) => handleFieldChange('styleNo', v)}
                    required
                    disabled={modalMode === 'edit'}
                    error={formErrors.styleNo}
                  />
                  <FormField
                    id="st-styleName"
                    label="Style Name"
                    value={formData.styleName}
                    onChange={(v) => handleFieldChange('styleName', v)}
                    required
                    error={formErrors.styleName}
                  />
                  <FormField
                    id="st-buyerStyleNo"
                    label="Buyer Style No."
                    value={formData.buyerStyleNo}
                    onChange={(v) => handleFieldChange('buyerStyleNo', v)}
                  />
                  <FormField
                    id="st-styleDesc"
                    label="Style Description"
                    value={formData.styleDescription}
                    onChange={(v) => handleFieldChange('styleDescription', v)}
                  />
                  <FormField
                    id="st-noOfPart"
                    label="No. of Part"
                    type="number"
                    step="1"
                    value={formData.noOfPart}
                    onChange={(v) => handleFieldChange('noOfPart', v)}
                  />
                  <FormField
                    id="st-dimension"
                    label="Dimension"
                    value={formData.dimension}
                    onChange={(v) => handleFieldChange('dimension', v)}
                  />
                  <FormField
                    id="st-prodPart"
                    label="Production Part"
                    type="number"
                    step="1"
                    value={formData.productionPart}
                    onChange={(v) => handleFieldChange('productionPart', v)}
                  />
                </FormSection>

                <FormSection title="Classifications & Lookups" columns={1}>
                  <SearchableLookup
                    id="st-rangeCode"
                    label="Range Code"
                    nameLabel="Range Name"
                    codeValue={formData.rangeCode}
                    nameValue={formData.rangeName}
                    records={rangeRecords}
                    codeField="rangeCode"
                    nameField="rangeName"
                    onSelect={(r) => {
                      handleFieldChange('rangeCode', r.rangeCode);
                      handleFieldChange('rangeName', r.rangeName);
                    }}
                    onCodeChange={(v) => handleFieldChange('rangeCode', v)}
                  />
                  <SearchableLookup
                    id="st-buyerCode"
                    label="Buyer Code"
                    nameLabel="Buyer Name"
                    codeValue={formData.buyerCode}
                    nameValue={formData.buyerName}
                    records={buyerRecords}
                    codeField="code"
                    nameField="name"
                    onSelect={(r) => {
                      handleFieldChange('buyerCode', r.code);
                      handleFieldChange('buyerName', r.name);
                    }}
                    onCodeChange={(v) => handleFieldChange('buyerCode', v)}
                  />
                  <SearchableLookup
                    id="st-categoryCode"
                    label="Category Code"
                    nameLabel="Category Name"
                    codeValue={formData.categoryCode}
                    nameValue={formData.categoryName}
                    records={categoryRecords}
                    codeField="categoryCode"
                    nameField="categoryName"
                    onSelect={(r) => {
                      handleFieldChange('categoryCode', r.categoryCode);
                      handleFieldChange('categoryName', r.categoryName);
                    }}
                    onCodeChange={(v) => handleFieldChange('categoryCode', v)}
                  />
                  <FormSection columns={2}>
                    <FormField
                      id="st-collectionCode"
                      label="Collection Code"
                      value={formData.collectionCode}
                      onChange={(v) => handleFieldChange('collectionCode', v)}
                    />
                    <FormField
                      id="st-seasonCode"
                      label="Season Code"
                      value={formData.seasonCode}
                      onChange={(v) => handleFieldChange('seasonCode', v)}
                    />
                  </FormSection>
                  <SearchableLookup
                    id="st-colorCode"
                    label="Color"
                    nameLabel="Color Name"
                    codeValue={formData.colorCode}
                    nameValue={formData.colorName}
                    records={colorRecords}
                    codeField="colorCode"
                    nameField="colorName"
                    onSelect={(r) => {
                      handleFieldChange('colorCode', r.colorCode);
                      handleFieldChange('colorName', r.colorName);
                    }}
                    onCodeChange={(v) => handleFieldChange('colorCode', v)}
                  />
                </FormSection>

                <FormSection title="Material, Stock & Dates" columns={2}>
                  <FormField
                    id="st-leatherUsed"
                    label="Leather Used"
                    value={formData.leatherUsed}
                    onChange={(v) => handleFieldChange('leatherUsed', v)}
                  />
                  <FormField
                    id="st-skuRef"
                    label="SKU/Ref No"
                    value={formData.skuRefNo}
                    onChange={(v) => handleFieldChange('skuRefNo', v)}
                  />
                  <FormField
                    id="st-patternLoc"
                    label="Pattern Location"
                    value={formData.patternLocation}
                    onChange={(v) => handleFieldChange('patternLocation', v)}
                  />
                  <FormField
                    id="st-unit"
                    label="Unit"
                    value={formData.unit}
                    onChange={(v) => handleFieldChange('unit', v)}
                  />
                  <FormField
                    id="st-openingStock"
                    label="Opening Stock"
                    type="number"
                    step="1"
                    value={formData.openingStock}
                    onChange={(v) => handleFieldChange('openingStock', v)}
                  />
                  <div className="form-field" style={{ display: 'flex', alignItems: 'flex-end' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setDetailDraft(formData.openingStockSegregation);
                        setDetailModal('segregation');
                      }}
                    >
                      Opening Stock Segregation
                    </button>
                  </div>
                  <FormField
                    id="st-clickingPart"
                    label="Clicking Part"
                    type="number"
                    step="1"
                    value={formData.clickingPart}
                    onChange={(v) => handleFieldChange('clickingPart', v)}
                  />
                  <FormField
                    id="st-splittingPart"
                    label="Splitting Part"
                    type="number"
                    step="1"
                    value={formData.splittingPart}
                    onChange={(v) => handleFieldChange('splittingPart', v)}
                  />
                  <FormField
                    id="st-embossingPart"
                    label="Embossing Part"
                    type="number"
                    step="1"
                    value={formData.embossingPart}
                    onChange={(v) => handleFieldChange('embossingPart', v)}
                  />
                  <FormField
                    id="st-rotoPart"
                    label="ROTO Part"
                    type="number"
                    step="1"
                    value={formData.rotoPart}
                    onChange={(v) => handleFieldChange('rotoPart', v)}
                  />
                  <FormField
                    id="st-canvasPart"
                    label="Canvas Cutting Part"
                    type="number"
                    step="1"
                    value={formData.canvasCuttingPart}
                    onChange={(v) => handleFieldChange('canvasCuttingPart', v)}
                  />
                  <FormField
                    id="st-embroideryPart"
                    label="Embroidery Part"
                    type="number"
                    step="1"
                    value={formData.embroideryPart}
                    onChange={(v) => handleFieldChange('embroideryPart', v)}
                  />
                  <FormField
                    id="st-patternRecdDate"
                    label="Pattern Recd. Date"
                    type="date"
                    value={formData.patternRecdDate}
                    onChange={(v) => handleFieldChange('patternRecdDate', v)}
                  />
                  <FormField
                    id="st-clickDieDate"
                    label="Click Die Making Date"
                    type="date"
                    value={formData.clickDieMakingDate}
                    onChange={(v) => handleFieldChange('clickDieMakingDate', v)}
                  />
                  <FormField
                    id="st-hsnCode"
                    label="HSN Code"
                    value={formData.hsnCode}
                    onChange={(v) => handleFieldChange('hsnCode', v)}
                  />
                  <FormField
                    id="st-picturePath"
                    label="Picture Path"
                    value={formData.picturePath}
                    disabled
                    onChange={() => {}}
                  />
                </FormSection>
              </div>

              <div className="style-picture-sidebar">
                <span className="form-label">Style Picture</span>
                <div className="picture-preview-box" style={{ width: '100%', height: '180px' }}>
                  {formData.picture ? (
                    <img src={formData.picture} alt="Style" className="picture-preview-img" />
                  ) : (
                    <div className="picture-empty">
                      <ImageIcon size={28} />
                      <span>Style Picture</span>
                    </div>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handlePictureSelect}
                />
                <div className="picture-actions" style={{ flexDirection: 'row', marginTop: '8px' }}>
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
                    disabled={!formData.picture}
                    onClick={() => {
                      handleFieldChange('picture', '');
                      handleFieldChange('picturePath', '');
                    }}
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={!formData.picture}
                    onClick={() => setIsImagePreviewOpen(true)}
                  >
                    Preview
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'rates' && (
            <div>
              <FormSection title="Labour Charges at Different Stages of Production" columns={2}>
                <div className="form-grid form-grid-1">
                  {LEFT_RATES.map(([key, label, stepDefault]) => (
                    <FormField
                      key={key}
                      id={`st-${key}`}
                      label={label}
                      type="number"
                      step={stepDefault === '0.000' ? '0.001' : '0.01'}
                      value={formData[key]}
                      onChange={(v) => handleFieldChange(key, v)}
                    />
                  ))}

                  <div className="form-field">
                    <label className="form-label" htmlFor="st-fabInt">
                      Fabrication Rate (Internal)
                    </label>
                    <div className="lookup-input-row">
                      <input
                        id="st-fabInt"
                        type="number"
                        step="0.01"
                        className="input"
                        value={formData.fabricationRateInternal}
                        onChange={(e) => handleFieldChange('fabricationRateInternal', e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-secondary lookup-btn"
                        onClick={() => {
                          setDetailDraft(formData.fabricationInternalNote);
                          setDetailModal('fabInt');
                        }}
                      >
                        ...
                      </button>
                    </div>
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="st-fabExt">
                      Fabrication Rate (External)
                    </label>
                    <div className="lookup-input-row">
                      <input
                        id="st-fabExt"
                        type="number"
                        step="0.01"
                        className="input"
                        value={formData.fabricationRateExternal}
                        onChange={(e) => handleFieldChange('fabricationRateExternal', e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn btn-secondary lookup-btn"
                        onClick={() => {
                          setDetailDraft(formData.fabricationExternalNote);
                          setDetailModal('fabExt');
                        }}
                      >
                        ...
                      </button>
                    </div>
                  </div>

                  <FormField
                    id="st-labourUpdatedOn"
                    label="Labour charges updated on"
                    type="date"
                    value={formData.labourChargesUpdatedOn}
                    onChange={(v) => handleFieldChange('labourChargesUpdatedOn', v)}
                  />
                  <FormField
                    id="st-approved"
                    label="Approved"
                    type="checkbox"
                    value={formData.approved}
                    onChange={(v) => handleFieldChange('approved', v)}
                  />
                  <FormField
                    id="st-approvedBy"
                    label="Approved By"
                    value={formData.approvedBy}
                    onChange={(v) => handleFieldChange('approvedBy', v)}
                  />
                </div>

                <div className="form-grid form-grid-1">
                  {RIGHT_RATES.map(([key, label]) => (
                    <FormField
                      key={key}
                      id={`st-${key}`}
                      label={label}
                      type="number"
                      step="0.01"
                      value={formData[key]}
                      onChange={(v) => handleFieldChange(key, v)}
                    />
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setDetailModal('rateHistory')}
                    >
                      Rate History
                    </button>
                  </div>
                </div>
              </FormSection>
            </div>
          )}

          {activeTab === 'other' && (
            <FormSection title="Machine Operations & Additional Rates" columns={2}>
              <div>
                <h4 className="form-label" style={{ marginBottom: '10px' }}>
                  Applicable Machine Operation
                </h4>
                <div className="ops-checklist">
                  {MACHINE_OPERATIONS.map((op) => (
                    <label key={op} className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={formData.applicableOperations.includes(op)}
                        onChange={() => toggleOperation(op)}
                      />
                      <span>{op}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="form-grid form-grid-1">
                <h4 className="form-label">Additional Rates</h4>
                {ADDITIONAL_RATES.map(([key, label]) => (
                  <FormField
                    key={key}
                    id={`st-${key}`}
                    label={label}
                    type="number"
                    step="0.01"
                    value={formData[key]}
                    onChange={(v) => handleFieldChange(key, v)}
                  />
                ))}
              </div>
            </FormSection>
          )}
        </form>
      </Modal>

      <Modal
        isOpen={isImagePreviewOpen}
        onClose={() => setIsImagePreviewOpen(false)}
        title="Style Picture Preview"
        size="md"
      >
        {formData.picture && (
          <img
            src={formData.picture}
            alt="Style Preview"
            style={{ maxWidth: '100%', maxHeight: '60vh', display: 'block', margin: '0 auto' }}
          />
        )}
      </Modal>

      <Modal
        isOpen={Boolean(detailModal)}
        onClose={() => setDetailModal(null)}
        title={
          detailModal === 'segregation'
            ? 'Opening Stock Segregation'
            : detailModal === 'fabInt'
            ? 'Fabrication Rate (Internal) Details'
            : detailModal === 'fabExt'
            ? 'Fabrication Rate (External) Details'
            : 'Rate History'
        }
        size="sm"
        footer={
          <>
            <div />
            <div className="modal-footer-actions">
              <button type="button" className="btn btn-secondary" onClick={() => setDetailModal(null)}>
                Close
              </button>
              {detailModal !== 'rateHistory' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    if (detailModal === 'segregation') handleFieldChange('openingStockSegregation', detailDraft);
                    if (detailModal === 'fabInt') handleFieldChange('fabricationInternalNote', detailDraft);
                    if (detailModal === 'fabExt') handleFieldChange('fabricationExternalNote', detailDraft);
                    setDetailModal(null);
                  }}
                >
                  OK
                </button>
              )}
            </div>
          </>
        }
      >
        {detailModal === 'rateHistory' ? (
          <p className="workspace-subtitle">
            Last labour charges update: {formData.labourChargesUpdatedOn || 'Not recorded'}
          </p>
        ) : (
          <FormField
            id="style-detail-notes"
            label="Details"
            type="textarea"
            rows={4}
            value={detailDraft}
            onChange={setDetailDraft}
          />
        )}
      </Modal>

      <ConfirmationDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Style"
        message={
          selectedRecord
            ? `Are you sure you want to delete "${selectedRecord.styleNo} - ${selectedRecord.styleName}"?`
            : 'Are you sure you want to delete the selected style?'
        }
      />

      <Modal
        isOpen={isPrintConfigOpen}
        onClose={() => setIsPrintConfigOpen(false)}
        title="Styles - Print Listing"
        size="lg"
        footer={
          <>
            <div />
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
            <span className="form-label">Records Selection</span>
            <div className="radio-row" style={{ flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: 'All' },
                { id: 'range', label: 'By Range Code' },
                { id: 'style', label: 'By Style No.' },
                { id: 'buyer', label: 'By Buyer' },
              ].map((opt) => (
                <label key={opt.id} className="radio-label">
                  <input
                    type="radio"
                    name="stylePrintMode"
                    checked={printMode === opt.id}
                    onChange={() => setPrintMode(opt.id)}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <FormSection title="Range Code" columns={1}>
            <SearchableLookup
              id="pr-st-r-from"
              label="From Code"
              nameLabel="Range Name"
              codeValue={printRangeFrom.code}
              nameValue={printRangeFrom.name}
              records={rangeRecords}
              codeField="rangeCode"
              nameField="rangeName"
              disabled={printMode !== 'range'}
              onSelect={(r) => setPrintRangeFrom({ code: r.rangeCode, name: r.rangeName })}
              onCodeChange={(v) => setPrintRangeFrom({ code: v, name: '' })}
            />
            <SearchableLookup
              id="pr-st-r-to"
              label="To Code"
              nameLabel="Range Name"
              codeValue={printRangeTo.code}
              nameValue={printRangeTo.name}
              records={rangeRecords}
              codeField="rangeCode"
              nameField="rangeName"
              disabled={printMode !== 'range'}
              onSelect={(r) => setPrintRangeTo({ code: r.rangeCode, name: r.rangeName })}
              onCodeChange={(v) => setPrintRangeTo({ code: v, name: '' })}
            />
          </FormSection>

          <FormSection title="Style No." columns={1}>
            <div className="radio-row">
              <label className="radio-label">
                <input
                  type="radio"
                  name="styleSubMode"
                  checked={stylePrintSubMode === 'range'}
                  onChange={() => setStylePrintSubMode('range')}
                  disabled={printMode !== 'style'}
                />
                <span>Range</span>
              </label>
              <label className="radio-label">
                <input
                  type="radio"
                  name="styleSubMode"
                  checked={stylePrintSubMode === 'tag'}
                  onChange={() => setStylePrintSubMode('tag')}
                  disabled={printMode !== 'style'}
                />
                <span>Tag</span>
              </label>
            </div>
            <SearchableLookup
              id="pr-st-s-from"
              label="From No."
              nameLabel={null}
              codeValue={printStyleFrom}
              records={records}
              codeField="styleNo"
              nameField="styleName"
              disabled={printMode !== 'style' || stylePrintSubMode !== 'range'}
              onSelect={(r) => setPrintStyleFrom(r.styleNo)}
              onCodeChange={setPrintStyleFrom}
            />
            <SearchableLookup
              id="pr-st-s-to"
              label="To No."
              nameLabel={null}
              codeValue={printStyleTo}
              records={records}
              codeField="styleNo"
              nameField="styleName"
              disabled={printMode !== 'style' || stylePrintSubMode !== 'range'}
              onSelect={(r) => setPrintStyleTo(r.styleNo)}
              onCodeChange={setPrintStyleTo}
            />
            <SearchableLookup
              id="pr-st-s-tag"
              label="Tag"
              nameLabel={null}
              codeValue={printStyleTag}
              records={records}
              codeField="styleNo"
              nameField="styleName"
              disabled={printMode !== 'style' || stylePrintSubMode !== 'tag'}
              onSelect={(r) => setPrintStyleTag(r.styleNo)}
              onCodeChange={setPrintStyleTag}
            />
          </FormSection>

          <FormSection title="Buyer" columns={1}>
            <SearchableLookup
              id="pr-st-b-from"
              label="From Code"
              nameLabel="Buyer Name"
              codeValue={printBuyerFrom.code}
              nameValue={printBuyerFrom.name}
              records={buyerRecords}
              codeField="code"
              nameField="name"
              disabled={printMode !== 'buyer'}
              onSelect={(r) => setPrintBuyerFrom({ code: r.code, name: r.name })}
              onCodeChange={(v) => setPrintBuyerFrom({ code: v, name: '' })}
            />
            <SearchableLookup
              id="pr-st-b-to"
              label="To Code"
              nameLabel="Buyer Name"
              codeValue={printBuyerTo.code}
              nameValue={printBuyerTo.name}
              records={buyerRecords}
              codeField="code"
              nameField="name"
              disabled={printMode !== 'buyer'}
              onSelect={(r) => setPrintBuyerTo({ code: r.code, name: r.name })}
              onCodeChange={(v) => setPrintBuyerTo({ code: v, name: '' })}
            />
          </FormSection>
        </div>
      </Modal>

      <PrintPreview
        isOpen={isPrintPreviewOpen}
        onClose={() => setIsPrintPreviewOpen(false)}
        title="Style"
        columns={columns.slice(0, 8)}
        rows={printRows}
        rowKey="styleNo"
      />
    </div>
  );
}