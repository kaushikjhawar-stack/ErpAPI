import { useState, useMemo, useEffect } from 'react';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Calculator,
  CheckCircle2,
  RotateCcw,
  GitBranch,
  Info,
  Save,
  Search,
  Pencil,
} from 'lucide-react';
import * as masterDataService from '../../../services/masterDataService';
import * as costingService from '../../../services/costingService';
import {
  calculateCostingSheet,
  formatCurrency,
} from '../../../services/costingCalculator';
import { useAuth } from '../../../context/AuthContext';
import FormSection from '../../../components/forms/FormSection';
import FormField from '../../../components/forms/FormField';
import SearchableLookup from '../../../components/common/SearchableLookup';
import Modal from '../../../components/common/Modal';
import ConfirmationDialog from '../../../components/common/ConfirmationDialog';
import LabourBreakdownModal from './LabourBreakdownModal';
import PackingDetailsModal from './packingDetaliModal';
import MeasurementSheetModal, { getMeasurementSheetType } from './MesurementSheetModal';

const EMPTY_SHEET = {
  styleNo: '',
  buyerStyleNo: '',
  styleName: '',
  rangeCode: '',
  buyerCode: '',
  costingType: 'Production',
  color: '',
  leather: '',
  technicalRemark: '',
  materials: [],
  packingItems: [],
  packingPercent: '0.00',
  packingValue: '0.00',
  labourCharges: '0.00',
  labourBreakdown: costingService.DEFAULT_LABOUR_BREAKDOWN,
  overheadPercent: '0.00',
  escalationPercent: '0.00',
  profitPercent: '0.00',
  commissionPercent: '0.00',
  transportPercent: '0.00',
  weightKg: '0.000',
  freightRatePerKg: '0.00',
  dispatchMode: 'Air',
  insurancePercent: '0.00',
  currency: 'INR',
  conversionRate: '1.00',
};

export default function CostingSheetForm({ editingId, onBack, onSaved }) {
  const { user } = useAuth();

  const [isLoadingRecord, setIsLoadingRecord] = useState(Boolean(editingId));
  const [recordLoadFailed, setRecordLoadFailed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [styleRecords, setStyleRecords] = useState([]);
  const [materialRecords, setMaterialRecords] = useState([]);
  const [currencyRecords, setCurrencyRecords] = useState([]);
  const [colorRecords, setColorRecords] = useState([]);
  const [buyerRecords, setBuyerRecords] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      masterDataService.getRecords('style'),
      masterDataService.getRecords('materials'),
      masterDataService.getRecords('currency'),
      masterDataService.getRecords('colors'),
      masterDataService.getRecords('buyer'),
    ]).then(([styles, materials, currencies, colors, buyers]) => {
      if (!active) return;
      setStyleRecords(styles || []); setMaterialRecords(materials || []);
      setCurrencyRecords(currencies || []); setColorRecords(colors || []); setBuyerRecords(buyers || []);
    }).catch((error) => setErrorMsg(error.message || 'Unable to load master data.'));
    return () => { active = false; };
  }, []);

  const [form, setForm] = useState(() => ({ ...EMPTY_SHEET, materials: [], packingItems: [], labourBreakdown: { ...costingService.DEFAULT_LABOUR_BREAKDOWN } }));

  useEffect(() => {
    let active = true;
    if (!editingId) {
      setRecordLoadFailed(false);
      setErrorMsg('');
      setIsDirty(false);
      setForm({ ...EMPTY_SHEET, materials: [], packingItems: [], labourBreakdown: { ...costingService.DEFAULT_LABOUR_BREAKDOWN } });
      setIsLoadingRecord(false);
      return () => { active = false; };
    }
    setIsLoadingRecord(true);
    setRecordLoadFailed(false);
    setErrorMsg('');
    costingService.getCostingSheetById(editingId)
      .then((record) => {
        if (!active) return;
        if (!record || !(record.id ?? record.costing_id)) {
          throw new Error('Costing record was not found or the API returned no record ID.');
        }
        setForm({
          ...EMPTY_SHEET,
          ...record,
          id: record.id ?? record.costing_id,
          materials: Array.isArray(record.materials) ? record.materials : [],
          packingItems: Array.isArray(record.packingItems) ? record.packingItems : [],
          labourBreakdown: { ...costingService.DEFAULT_LABOUR_BREAKDOWN, ...(record.labourBreakdown || {}) },
        });
        setIsDirty(false);
      })
      .catch((error) => {
        if (!active) return;
        setRecordLoadFailed(true);
        setErrorMsg(error.message || 'Unable to load costing sheet.');
      })
      .finally(() => { if (active) setIsLoadingRecord(false); });
    return () => { active = false; };
  }, [editingId]);
  const [isDirty, setIsDirty] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [isStylePickerOpen, setIsStylePickerOpen] = useState(false);
  const [styleSearch, setStyleSearch] = useState('');

  const [isMaterialLookupOpen, setIsMaterialLookupOpen] = useState(false);
  const [materialSearch, setMaterialSearch] = useState('');
  const [activeRowIndex, setActiveRowIndex] = useState(null);
  const [removeRowIndex, setRemoveRowIndex] = useState(null);

  const [measurementState, setMeasurementState] = useState({
    isOpen: false,
    rowIndex: null,
    sheetType: null,
    itemCode: '',
    initialData: null,
  });

  const [isPackingModalOpen, setIsPackingModalOpen] = useState(false);
  const [isLabourOpen, setIsLabourOpen] = useState(false);
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);

  const isApproved = form.approvalStatus === 'Approved';
  const userCanApprove = costingService.canApproveCosting(user);

  const selectedStyleMaster = useMemo(
    () => styleRecords.find((s) => s.styleNo === form.styleNo || String(s.styleId) === String(form.styleId)) || null,
    [styleRecords, form.styleNo]
  );

  const calc = useMemo(() => calculateCostingSheet(form), [form]);
  const activeCurrency = calc.currency;
  const isForeignCurrency = activeCurrency !== 'INR';

  function updateField(field, value) {
    if (isApproved) return;
    setForm((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);
    setSuccessMsg('');
  }

  function applyStyleDetails(style) {
    setForm((prev) => ({
      ...prev,
      styleId: style.styleId || style.style_id || null,
      styleNo: style.styleNo || '',
      buyerStyleNo: style.buyerStyleNo || '',
      styleName: style.styleName || '',
      color: style.colorName || prev.color,
      leather: style.leatherUsed || prev.leather,
      rangeCode: style.rangeCode || '',
      buyerCode: style.buyerCode || '',
      buyerId: buyerRecords.find((b) => String(b.code || b.buyerCode || '') === String(style.buyerCode || ''))?.buyerId || null,
    }));
    setIsDirty(true);
  }

  function handleCurrencySelect(curr) {
    if (isApproved) return;
    const code = String(curr.currency || 'INR').trim().toUpperCase();
    setForm((prev) => ({
      ...prev,
      currency: code,
      currencyId: curr.currencyId || null,
      conversionRate: code === 'INR' ? '1.00' : curr.conversionRate || prev.conversionRate,
    }));
    setIsDirty(true);
  }

  function handleCurrencyCodeChange(val) {
    if (isApproved) return;
    const upper = val.toUpperCase();
    const match = currencyRecords.find(
      (c) => String(c.currency || '').trim().toUpperCase() === upper.trim()
    );

    setForm((prev) => ({
      ...prev,
      currency: upper,
      currencyId: match?.currencyId || null,
      conversionRate:
        upper.trim() === 'INR'
          ? '1.00'
          : match
          ? match.conversionRate
          : prev.conversionRate,
    }));
    setIsDirty(true);
  }

  function handleOpenAddMaterial() {
    if (isApproved) return;
    setActiveRowIndex(null);
    setStyleSearch('');
    setIsStylePickerOpen(true);
  }

  function handleStylePickedForMaterial(style) {
    applyStyleDetails(style);
    setIsStylePickerOpen(false);
    setMaterialSearch('');
    setIsMaterialLookupOpen(true);
  }

  function handleAddMaterialRow(material = null) {
    if (isApproved) return;
    const newRow = {
      itemCode: material?.itemCode || '',
      itemName: material?.itemName || '',
      hsnCode: material?.hsnCode || '',
      uom: material?.uom || '',
      taxTreatment: 'included',
      qty: '1.0000',
      rate: material?.itemRate || '0.00',
      specification: '',
      measurementData: null,
    };

    if (activeRowIndex !== null) {
      const duplicate = form.materials.some(
        (m, idx) =>
          idx !== activeRowIndex &&
          newRow.itemCode &&
          m.itemCode.toLowerCase() === newRow.itemCode.toLowerCase()
      );
      if (duplicate) {
        setErrorMsg(
          `Material "${newRow.itemCode}" is already in the table. Update its quantity instead.`
        );
        setIsMaterialLookupOpen(false);
        setActiveRowIndex(null);
        return;
      }

      setForm((prev) => {
        const next = [...prev.materials];
        next[activeRowIndex] = { ...next[activeRowIndex], ...newRow };
        return { ...prev, materials: next };
      });
    } else {
      setForm((prev) => ({
        ...prev,
        materials: [...prev.materials, newRow],
      }));
    }

    setIsDirty(true);
    setIsMaterialLookupOpen(false);
    setActiveRowIndex(null);
  }

  function handleMaterialCellChange(index, field, val) {
    if (isApproved) return;
    if ((field === 'qty' || field === 'rate') && Number(val) < 0) return;

    setForm((prev) => {
      const next = [...prev.materials];
      next[index] = { ...next[index], [field]: val };
      return { ...prev, materials: next };
    });
    setIsDirty(true);
  }

  function handlePencilClick(idx, row) {
    const code = String(row.itemCode || '').trim();
    if (!code) {
      setActiveRowIndex(idx);
      setMaterialSearch('');
      setIsMaterialLookupOpen(true);
      return;
    }

    const type = getMeasurementSheetType(code);
    if (!type || type === 'none') {
      return; // Item codes starting with 30 show nothing per specification
    }

    setMeasurementState({
      isOpen: true,
      rowIndex: idx,
      sheetType: type,
      itemCode: code,
      initialData: row.measurementData || null,
    });
  }

  function validateBeforeSave() {
    if (!String(form.styleNo || '').trim()) {
      return 'Style No. is required.';
    }
    if (!calc.isConversionRateValid) {
      return 'Conversion Rate in INR must be greater than zero.';
    }
    if (Number(form.weightKg) < 0 || Number(form.freightRatePerKg) < 0) {
      return 'Weight and Freight Rate cannot be negative.';
    }
    if (form.costingType === 'Production' && form.materials.length === 0) {
      return 'At least one material row is required for a Production costing.';
    }
    return '';
  }

  function getSavedRecordId(record) {
    return record?.id ?? record?.costing_id ?? null;
  }

  async function handleSaveDraft() {
    setErrorMsg('');
    setSuccessMsg('');
    if (isLoadingRecord || recordLoadFailed || isSaving) return;
    const validationError = validateBeforeSave();
    if (validationError) { setErrorMsg(validationError); return; }

    setIsSaving(true);
    try {
      const saved = await costingService.saveCostingSheet(form, user);
      const savedId = getSavedRecordId(saved) ?? form.id ?? form.costing_id;
      if (!savedId) throw new Error('The saved costing response did not contain a record ID.');
      const normalized = { ...EMPTY_SHEET, ...saved, id: savedId };
      setForm(normalized);
      setIsDirty(false);
      setSuccessMsg(`Draft costing ${saved.costingNo || ''} saved successfully.`);
      onSaved?.(normalized);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to save costing sheet.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleApprove() {
    setErrorMsg('');
    setSuccessMsg('');
    if (isLoadingRecord || recordLoadFailed || isSaving) return;
    if (!userCanApprove) { setErrorMsg('You do not have permission to approve costing.'); return; }
    const validationError = validateBeforeSave();
    if (validationError) { setErrorMsg(validationError); return; }

    setIsSaving(true);
    try {
      const saved = await costingService.saveCostingSheet(form, user);
      const savedId = getSavedRecordId(saved) ?? form.id ?? form.costing_id;
      if (!savedId) throw new Error('The saved costing response did not contain a record ID.');
      const approved = await costingService.approveCostingSheet(savedId, user);
      const approvedId = getSavedRecordId(approved) || savedId;
      const normalized = { ...EMPTY_SHEET, ...approved, id: approvedId };
      setForm(normalized);
      setIsDirty(false);
      setSuccessMsg(`Costing ${approved.costingNo || ''} approved.`);
      onSaved?.(normalized);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to approve costing sheet.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSetDraft() {
    setErrorMsg('');
    setSuccessMsg('');
    const id = form.id ?? form.costing_id;
    if (!id || isSaving) return;
    setIsSaving(true);
    try {
      const draftRecord = await costingService.setDraftCostingSheet(id, user);
      const normalized = { ...EMPTY_SHEET, ...draftRecord, id: getSavedRecordId(draftRecord) || id };
      setForm(normalized);
      setIsDirty(false);
      setSuccessMsg('Costing status changed to Draft.');
      onSaved?.(normalized);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to set costing to Draft.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleRevise() {
    setErrorMsg('');
    setSuccessMsg('');
    const id = form.id ?? form.costing_id;
    if (!id || isSaving) return;
    setIsSaving(true);
    try {
      const revised = await costingService.reviseCostingSheet(id, user);
      const revisedId = getSavedRecordId(revised);
      if (!revisedId) throw new Error('The revised costing response did not contain a new record ID.');
      const normalized = { ...EMPTY_SHEET, ...revised, id: revisedId };
      setForm(normalized);
      setIsDirty(false);
      setSuccessMsg('New draft revision created.');
      onSaved?.(normalized);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to create revision.');
    } finally {
      setIsSaving(false);
    }
  }

  const filteredStyles = useMemo(() => {
    const q = styleSearch.trim().toLowerCase();
    if (!q) return styleRecords;
    return styleRecords.filter(
      (s) =>
        String(s.styleNo || '').toLowerCase().includes(q) ||
        String(s.styleName || '').toLowerCase().includes(q) ||
        String(s.buyerStyleNo || '').toLowerCase().includes(q)
    );
  }, [styleRecords, styleSearch]);

  const filteredMasterMaterials = useMemo(() => {
    const q = materialSearch.trim().toLowerCase();
    if (!q) return materialRecords;
    return materialRecords.filter(
      (m) =>
        String(m.itemCode || '').toLowerCase().includes(q) ||
        String(m.itemName || '').toLowerCase().includes(q)
    );
  }, [materialRecords, materialSearch]);

  const ladderSummaryTiers = [
    {
      label: 'Prime Cost',
      sub: 'Sum of all material line amounts',
      formula: 'Prime Cost = Σ (Material Qty × Rate)',
      inr: calc.primeCost,
      conv: calc.converted.primeCost,
    },
    {
      label: 'Basic Cost',
      sub: `${calc.primeCost.toFixed(2)} + ${calc.packingValue.toFixed(2)} + ${calc.labourCharges.toFixed(2)} + ${calc.overheadValue.toFixed(2)} + ${calc.escalationValue.toFixed(2)}`,
      formula: 'Basic Cost = Prime + Packing + Labour + Overhead + Escalation',
      inr: calc.basicCost,
      conv: calc.converted.basicCost,
      highlight: true,
    },
    {
      label: 'Ex-Factory Price',
      sub: 'Factory gate price including profit margin',
      formula: `Ex-Factory = Basic Cost (₹${calc.basicCost.toFixed(2)}) + Profit (₹${calc.profitValue.toFixed(2)})`,
      inr: calc.exFactoryPrice,
      conv: calc.converted.exFactoryPrice,
    },
    {
      label: 'FOB Price',
      sub: 'Free On Board — includes commission & local handling',
      formula: `FOB = Ex-Factory (₹${calc.exFactoryPrice.toFixed(2)}) + Commission (₹${calc.commissionValue.toFixed(2)}) + Transport (₹${calc.transportValue.toFixed(2)})`,
      inr: calc.fobPrice,
      conv: calc.converted.fobPrice,
    },
    {
      label: 'C&F Price',
      sub: 'Cost & Freight — includes international freight',
      formula: `C&F = FOB (₹${calc.fobPrice.toFixed(2)}) + Freight (₹${calc.freightAmount.toFixed(2)})`,
      inr: calc.cfPrice,
      conv: calc.converted.cfPrice,
    },
  ];

  if (isLoadingRecord) {
    return (
      <div className="card" style={{ padding: '30px', textAlign: 'center' }}>
        Loading costing sheet...
      </div>
    );
  }

  if (recordLoadFailed && editingId) {
    return (
      <div className="master-screen" style={{ gap: '12px' }}>
        <div className="card" style={{ padding: '18px' }}>
          <div className="auth-alert">{errorMsg || 'Unable to load the requested costing record.'}</div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
            <ArrowLeft size={14} /> <span>Back to Costing Register</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="master-screen" style={{ gap: '12px' }}>
      {/* Top Action Header */}
      <div
        className="card"
        style={{
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
            <ArrowLeft size={14} /> <span>Back</span>
          </button>
          <strong style={{ fontSize: '15px' }}>
            {(form.id || form.costing_id)
              ? `Costing Sheet (${form.styleNo} • v${form.version || 1})`
              : 'Add Costing Sheet'}
          </strong>
          <span
            className={`status-pill ${
              isApproved ? 'status-pill-approved' : 'status-pill-draft'
            }`}
          >
            {form.approvalStatus || 'Draft'}
          </span>
          {isDirty && !isApproved && <span className="search-level-badge">Unsaved</span>}
        </div>

        <div className="modal-footer-actions" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setIsBreakdownOpen(true)}
          >
            <Info size={14} /> <span>Breakdown</span>
          </button>
          {!isApproved && (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setForm((p) => ({ ...p }))}
              >
                <Calculator size={14} /> <span>Recalculate</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={isSaving || isLoadingRecord || recordLoadFailed}
                onClick={handleSaveDraft}
              >
                <Save size={14} /> <span>Save Draft</span>
              </button>
            </>
          )}
          {userCanApprove && (
            <>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={isApproved || isSaving || isLoadingRecord || recordLoadFailed}
                onClick={handleApprove}
              >
                <CheckCircle2 size={14} /> <span>Approve</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={!isApproved || isSaving}
                onClick={handleSetDraft}
              >
                <RotateCcw size={14} /> <span>Set Draft</span>
              </button>
            </>
          )}
          {isApproved && (
            <button type="button" className="btn btn-secondary btn-sm" disabled={isSaving} onClick={handleRevise}>
              <GitBranch size={14} /> <span>Revise (v{(form.version || 1) + 1})</span>
            </button>
          )}
        </div>
      </div>

      {errorMsg && <div className="auth-alert">{errorMsg}</div>}
      {successMsg && (
        <div
          className="card"
          style={{
            padding: '8px 14px',
            backgroundColor: 'var(--color-success-soft)',
            color: 'var(--color-success)',
            fontWeight: 500,
          }}
        >
          {successMsg}
        </div>
      )}

      {/* Section 1: Style & Costing Details */}
      <div className="card" style={{ padding: '14px' }}>
        <FormSection title="1. Style & Costing Details" columns={3}>
          <SearchableLookup
            id="cst-styleNo"
            label="Style No."
            nameLabel="Style Name"
            codeValue={form.styleNo}
            nameValue={form.styleName}
            records={styleRecords}
            codeField="styleNo"
            nameField="styleName"
            popupTitle="Select Style from Style Master"
            onSelect={applyStyleDetails}
            onCodeChange={(v) => {
              const match = styleRecords.find((item) => String(item.styleNo).toLowerCase() === String(v).toLowerCase());
              setForm((prev) => ({ ...prev, styleNo: v, styleId: match?.styleId || null, styleName: match?.styleName || prev.styleName }));
              setIsDirty(true);
            }}
            disabled={isApproved}
          />
          <SearchableLookup
            id="cst-buyer"
            label="Buyer"
            nameLabel="Buyer Name"
            codeValue={form.buyerCode}
            nameValue={form.buyerName}
            records={buyerRecords}
            codeField="code"
            nameField="name"
            popupTitle="Select Buyer from Buyer Master"
            onSelect={(buyer) => {
              setForm((prev) => ({ ...prev, buyerId: buyer.buyerId, buyerCode: buyer.code, buyerName: buyer.name }));
              setIsDirty(true);
            }}
            onCodeChange={(value) => {
              const buyer = buyerRecords.find((item) => String(item.code).toLowerCase() === String(value).toLowerCase());
              setForm((prev) => ({ ...prev, buyerCode: value, buyerId: buyer?.buyerId || null, buyerName: buyer?.name || '' }));
              setIsDirty(true);
            }}
            disabled={isApproved}
          />
          <FormField
            id="cst-buyerStyleNo"
            label="Buyer Style No."
            value={form.buyerStyleNo}
            onChange={(v) => updateField('buyerStyleNo', v)}
            disabled={isApproved}
            size="medium"
          />
          <FormField
            id="cst-type"
            label="Costing Type"
            type="select"
            value={form.costingType}
            onChange={(v) => updateField('costingType', v)}
            options={['Production', 'Sample']}
            disabled={isApproved}
            size="compact"
          />
          <SearchableLookup
            id="cst-color"
            label="Colour"
            nameLabel={null}
            codeValue={form.color}
            records={colorRecords}
            codeField="colorName"
            nameField="colorCode"
            popupTitle="Select Colour"
            onSelect={(r) => updateField('color', r.colorName)}
            onCodeChange={(v) => updateField('color', v)}
            disabled={isApproved}
          />
          <FormField
            id="cst-leather"
            label="Leather"
            value={form.leather}
            onChange={(v) => updateField('leather', v)}
            disabled={isApproved}
          />
          <FormField
            id="cst-remark"
            label="Technical Remark"
            type="textarea"
            rows={2}
            value={form.technicalRemark}
            onChange={(v) => updateField('technicalRemark', v)}
            disabled={isApproved}
            colSpan="full"
          />
        </FormSection>
      </div>

      {/* Section 2: Material Consumption (1 Unit) */}
      <div className="card" style={{ padding: '14px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '10px',
          }}
        >
          <h3 className="form-section-title" style={{ marginBottom: 0, borderBottom: 'none' }}>
            2. Material Consumption (Per 1 Unit — INR)
          </h3>
          {!isApproved && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleOpenAddMaterial}
            >
              <Plus size={14} /> <span>Add Material</span>
            </button>
          )}
        </div>

        <div
          className="data-table-scroll"
          style={{ border: '1px solid var(--border-color)', borderRadius: '6px' }}
        >
          <table className="data-table">
            <thead>
              <tr>
                <th>Item Code</th>
                <th>Item Name</th>
                <th>HSN Code</th>
                <th>UOM</th>
                <th>Qty.</th>
                <th>Rate (₹)</th>
                <th className="text-right">Amount (₹)</th>
                <th>Specification</th>
                {!isApproved && <th>Action</th>}
              </tr>
            </thead>
            <tbody>
              {calc.materials.length === 0 ? (
                <tr>
                  <td colSpan={isApproved ? 8 : 9} className="data-table-empty-cell">
                    No materials added. Click “Add Material” to select a Style and add material rows.
                  </td>
                </tr>
              ) : (
                calc.materials.map((row, idx) => (
                  <tr key={`${row.itemCode}-${idx}`}>
                    <td>
                      <div className="lookup-input-row" style={{ minWidth: '135px' }}>
                        <input
                          type="text"
                          className="input"
                          value={row.itemCode}
                          disabled={isApproved}
                          onChange={(e) => handleMaterialCellChange(idx, 'itemCode', e.target.value)}
                        />
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handlePencilClick(idx, row)}
                          title="Open Measurement Sheet"
                          aria-label="Open Measurement Sheet"
                        >
                          <Pencil size={13} />
                        </button>
                      </div>
                    </td>
                    <td style={{ minWidth: '180px' }}>
                      <input
                        type="text"
                        className="input"
                        value={row.itemName}
                        disabled={isApproved}
                        onChange={(e) => handleMaterialCellChange(idx, 'itemName', e.target.value)}
                      />
                    </td>
                    <td style={{ minWidth: '90px' }}>
                      <input
                        type="text"
                        className="input"
                        value={row.hsnCode}
                        disabled={isApproved}
                        onChange={(e) => handleMaterialCellChange(idx, 'hsnCode', e.target.value)}
                      />
                    </td>
                    <td style={{ minWidth: '75px' }}>
                      <input
                        type="text"
                        className="input"
                        value={row.uom}
                        disabled={isApproved}
                        onChange={(e) => handleMaterialCellChange(idx, 'uom', e.target.value)}
                      />
                    </td>
                    <td style={{ minWidth: '95px' }}>
                      <input
                        type="number"
                        step="0.0001"
                        min="0"
                        className="input text-right"
                        value={row.qty}
                        disabled={isApproved}
                        onChange={(e) => handleMaterialCellChange(idx, 'qty', e.target.value)}
                      />
                    </td>
                    <td style={{ minWidth: '95px' }}>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        className="input text-right"
                        value={row.rate}
                        disabled={isApproved}
                        onChange={(e) => handleMaterialCellChange(idx, 'rate', e.target.value)}
                      />
                    </td>
                    <td className="text-right">
                      <strong>{formatCurrency(row.amount, '₹')}</strong>
                    </td>
                    <td style={{ minWidth: '150px' }}>
                      <input
                        type="text"
                        className="input"
                        value={row.specification || ''}
                        disabled={isApproved}
                        onChange={(e) =>
                          handleMaterialCellChange(idx, 'specification', e.target.value)
                        }
                      />
                    </td>
                    {!isApproved && (
                      <td>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setRemoveRowIndex(idx)}
                          aria-label="Remove material row"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
          <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-primary)' }}>
            Prime Cost: {formatCurrency(calc.primeCost, '₹')}
          </div>
        </div>
      </div>

      {/* Sections 3-6: Balanced Side-by-Side Entry (Left) & Summary Price Ladder (Right) */}
      <div className="costing-split-grid">
        {/* Left: Entry Inputs + Inline Component Values (Balanced 3 Subsections) */}
        <div className="card costing-entry-grid" style={{ padding: '14px' }}>
          <h3 className="form-section-title" style={{ marginBottom: '10px' }}>
            3. Factory Conversion, Margins & Export Parameters (INR)
          </h3>

          <div className="costing-subsection-label">A. Factory Conversion & Overheads</div>
          <div className="form-grid form-grid-3">
            <div className="form-field">
              <div className="costing-field-meta">
                <label className="form-label" htmlFor="cst-packVal" style={{ marginBottom: 0 }}>
                  Packing Value (₹)
                </label>
                <span className="costing-field-val">{formatCurrency(calc.packingValue, '₹')}</span>
              </div>
              <div className="lookup-input-row">
                <input
                  id="cst-packVal"
                  type="number"
                  step="0.01"
                  min="0"
                  className="input"
                  value={form.packingValue}
                  onChange={(e) => updateField('packingValue', e.target.value)}
                  disabled={isApproved}
                />
                <button
                  type="button"
                  className="btn btn-secondary lookup-btn"
                  onClick={() => setIsPackingModalOpen(true)}
                  aria-label="Open Packing Details"
                  title="Packing Details"
                >
                  <Search size={14} />
                </button>
              </div>
            </div>

            <FormField
              id="cst-packPct"
              label="Packing (%)"
              type="number"
              value={form.packingPercent}
              onChange={(v) => updateField('packingPercent', v)}
              disabled={isApproved}
            />

            <div className="form-field">
              <div className="costing-field-meta">
                <label className="form-label" htmlFor="cst-labour" style={{ marginBottom: 0 }}>
                  Labour Charges (₹)
                </label>
                <span className="costing-field-val">{formatCurrency(calc.labourCharges, '₹')}</span>
              </div>
              <div className="lookup-input-row">
                <input
                  id="cst-labour"
                  type="number"
                  step="0.01"
                  min="0"
                  className="input"
                  value={form.labourCharges}
                  onChange={(e) => updateField('labourCharges', e.target.value)}
                  disabled={isApproved}
                />
                <button
                  type="button"
                  className="btn btn-secondary lookup-btn"
                  onClick={() => setIsLabourOpen(true)}
                  aria-label="Labour Breakdown"
                  title="Labour Breakdown"
                >
                  ...
                </button>
              </div>
            </div>

            <div className="form-field">
              <div className="costing-field-meta">
                <label className="form-label" htmlFor="cst-ohPct" style={{ marginBottom: 0 }}>
                  Over Head Cost (%)
                </label>
                <span className="costing-field-val">{formatCurrency(calc.overheadValue, '₹')}</span>
              </div>
              <input
                id="cst-ohPct"
                type="number"
                step="any"
                className="input"
                value={form.overheadPercent}
                onChange={(e) => updateField('overheadPercent', e.target.value)}
                disabled={isApproved}
              />
            </div>

            <div className="form-field">
              <div className="costing-field-meta">
                <label className="form-label" htmlFor="cst-escPct" style={{ marginBottom: 0 }}>
                  Escalation (%)
                </label>
                <span className="costing-field-val">{formatCurrency(calc.escalationValue, '₹')}</span>
              </div>
              <input
                id="cst-escPct"
                type="number"
                step="any"
                className="input"
                value={form.escalationPercent}
                onChange={(e) => updateField('escalationPercent', e.target.value)}
                disabled={isApproved}
              />
            </div>
          </div>

          <div className="costing-subsection">
            <div className="costing-subsection-label">B. Profit Margin, Commission & Local Handling</div>
            <div className="form-grid form-grid-3">
              <div className="form-field">
                <div className="costing-field-meta">
                  <label className="form-label" htmlFor="cst-profitPct" style={{ marginBottom: 0 }}>
                    Add Profit (%)
                  </label>
                  <span className="costing-field-val">{formatCurrency(calc.profitValue, '₹')}</span>
                </div>
                <input
                  id="cst-profitPct"
                  type="number"
                  step="any"
                  className="input"
                  value={form.profitPercent}
                  onChange={(e) => updateField('profitPercent', e.target.value)}
                  disabled={isApproved}
                />
              </div>

              <div className="form-field">
                <div className="costing-field-meta">
                  <label className="form-label" htmlFor="cst-commPct" style={{ marginBottom: 0 }}>
                    Commission (%)
                  </label>
                  <span className="costing-field-val">{formatCurrency(calc.commissionValue, '₹')}</span>
                </div>
                <input
                  id="cst-commPct"
                  type="number"
                  step="any"
                  className="input"
                  value={form.commissionPercent}
                  onChange={(e) => updateField('commissionPercent', e.target.value)}
                  disabled={isApproved}
                />
              </div>

              <div className="form-field">
                <div className="costing-field-meta">
                  <label className="form-label" htmlFor="cst-transPct" style={{ marginBottom: 0 }}>
                    Transport & Hand. (%)
                  </label>
                  <span className="costing-field-val">{formatCurrency(calc.transportValue, '₹')}</span>
                </div>
                <input
                  id="cst-transPct"
                  type="number"
                  step="any"
                  className="input"
                  value={form.transportPercent}
                  onChange={(e) => updateField('transportPercent', e.target.value)}
                  disabled={isApproved}
                />
              </div>
            </div>
          </div>

          <div className="costing-subsection">
            <div className="costing-subsection-label">C. Freight, Insurance & Foreign Currency</div>
            <div className="form-grid form-grid-3">
              <FormField
                id="cst-weight"
                label="Weight (KG)"
                type="number"
                step="0.001"
                value={form.weightKg}
                onChange={(v) => updateField('weightKg', v)}
                disabled={isApproved}
              />

              <FormField
                id="cst-dispatch"
                label="Despatch Mode"
                type="select"
                value={form.dispatchMode}
                onChange={(v) => updateField('dispatchMode', v)}
                options={['Air', 'Sea', 'Road']}
                disabled={isApproved}
              />

              <div className="form-field">
                <div className="costing-field-meta">
                  <label className="form-label" htmlFor="cst-rateKg" style={{ marginBottom: 0 }}>
                    Rate / Kg (₹)
                  </label>
                  <span className="costing-field-val">{formatCurrency(calc.freightAmount, '₹')}</span>
                </div>
                <input
                  id="cst-rateKg"
                  type="number"
                  step="any"
                  className="input"
                  value={form.freightRatePerKg}
                  onChange={(e) => updateField('freightRatePerKg', e.target.value)}
                  disabled={isApproved}
                />
              </div>

              <div className="form-field">
                <div className="costing-field-meta">
                  <label className="form-label" htmlFor="cst-insPct" style={{ marginBottom: 0 }}>
                    Insurance (%)
                  </label>
                  <span className="costing-field-val">{formatCurrency(calc.insuranceValue, '₹')}</span>
                </div>
                <input
                  id="cst-insPct"
                  type="number"
                  step="any"
                  className="input"
                  value={form.insurancePercent}
                  onChange={(e) => updateField('insurancePercent', e.target.value)}
                  disabled={isApproved}
                />
              </div>

              <div className="currency-lookup-wide">
                <SearchableLookup
                  id="cst-currency"
                  label="Currency"
                  nameLabel={null}
                  codeValue={form.currency}
                  records={currencyRecords}
                  codeField="currency"
                  nameField="conversionRate"
                  popupTitle="Select Currency"
                  onSelect={handleCurrencySelect}
                  onCodeChange={handleCurrencyCodeChange}
                  disabled={isApproved}
                />
              </div>

              <FormField
                id="cst-convRate"
                label="Conv. Rate (₹)"
                type="number"
                value={form.conversionRate}
                onChange={(v) => updateField('conversionRate', v)}
                disabled={isApproved || activeCurrency === 'INR'}
              />
            </div>
          </div>
        </div>

        {/* Right: Clean 7-Tier Cost & Export Price Ladder with Hoverable Formula Badges */}
        <div className="card costing-ladder-card">
          <div className="costing-ladder-header">
            <div>
              <strong style={{ fontSize: '13px', letterSpacing: '0.03em', display: 'block' }}>
                COST & EXPORT PRICE LADDER
              </strong>
              <span style={{ fontSize: '11px', opacity: 0.78 }}>
                Hover “Formula” on any tier to inspect how costs stack
              </span>
            </div>
            <span
              className="search-level-badge"
              style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', border: 'none' }}
            >
              Mode: {form.dispatchMode}
            </span>
          </div>

          <div className="costing-ladder-body">
            {ladderSummaryTiers.map((tier) => (
              <div
                key={tier.label}
                className={`costing-ladder-row costing-ladder-cols ${
                  tier.highlight ? 'costing-ladder-row-highlight' : ''
                }`}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <strong>{tier.label}</strong>
                    <span className="formula-badge-wrap">
                      <span className="formula-badge">Formula</span>
                      <span className="formula-tooltip">{tier.formula}</span>
                    </span>
                  </div>
                  <div className="costing-ladder-sub">{tier.sub}</div>
                </div>

                <strong className="costing-ladder-val">{formatCurrency(tier.inr, '₹')}</strong>
                {isForeignCurrency && (
                  <strong className="costing-ladder-val">
                    {activeCurrency} {tier.conv.toFixed(2)}
                  </strong>
                )}
              </div>
            ))}

            {/* CIF Price (Highlighted when INR is selected) */}
            <div
              className={`costing-ladder-row costing-ladder-cols ${
                !isForeignCurrency ? 'costing-ladder-active-total' : ''
              }`}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <strong>CIF Price (INR)</strong>
                  <span className="formula-badge-wrap">
                    <span className="formula-badge">Formula</span>
                    <span className="formula-tooltip">
                      CIF = C&F (₹{calc.cfPrice.toFixed(2)}) + Insurance (₹{calc.insuranceValue.toFixed(2)})
                    </span>
                  </span>
                </div>
                <div className="costing-ladder-sub">Cost, Insurance & Freight up to destination port</div>
              </div>
              <strong className="costing-ladder-val" style={{ fontSize: !isForeignCurrency ? '15px' : '13px' }}>
                {formatCurrency(calc.cifPrice, '₹')}
              </strong>
              {isForeignCurrency && (
                <strong className="costing-ladder-val">
                  {activeCurrency} {calc.foreignCurrencyValue.toFixed(2)}
                </strong>
              )}
            </div>

            {/* Converted Currency Total (Highlighted when Foreign Currency is selected) */}
            {isForeignCurrency && (
              <div className="costing-ladder-row costing-ladder-active-total">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <strong>VALUE IN {activeCurrency}</strong>
                    <span className="formula-badge-wrap">
                      <span className="formula-badge">Formula</span>
                      <span className="formula-tooltip">
                        {activeCurrency} = CIF (₹{calc.cifPrice.toFixed(2)}) ÷ Conv. Rate (₹{calc.conversionRate})
                      </span>
                    </span>
                  </div>
                  <div className="costing-ladder-sub">
                    CIF (₹{calc.cifPrice.toFixed(2)}) ÷ Rate (₹{calc.conversionRate})
                  </div>
                </div>
                <strong style={{ fontSize: '16px' }}>
                  {calc.foreignCurrencyValue.toFixed(2)} {activeCurrency}
                </strong>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Step 1 of Add Material: Style Selection Modal */}
      <Modal
        isOpen={isStylePickerOpen}
        onClose={() => setIsStylePickerOpen(false)}
        title="Step 1: Select Style (Style Master)"
        size="lg"
      >
        <div className="lookup-popup-search">
          <input
            type="text"
            className="input"
            placeholder="Search Style Master by Style No., Buyer Style No., or Style Name..."
            value={styleSearch}
            onChange={(e) => setStyleSearch(e.target.value)}
            autoFocus
          />
        </div>
        <div className="lookup-popup-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Style No.</th>
                <th>Buyer Style No.</th>
                <th>Style Name</th>
                <th>Colour</th>
                <th>Leather</th>
              </tr>
            </thead>
            <tbody>
              {filteredStyles.length === 0 ? (
                <tr>
                  <td colSpan={5} className="data-table-empty-cell">
                    No styles found in Style Master.
                  </td>
                </tr>
              ) : (
                filteredStyles.map((s) => (
                  <tr key={s.styleNo} onClick={() => handleStylePickedForMaterial(s)}>
                    <td><strong>{s.styleNo}</strong></td>
                    <td>{s.buyerStyleNo || '—'}</td>
                    <td>{s.styleName}</td>
                    <td>{s.colorName || '—'}</td>
                    <td>{s.leatherUsed || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Modal>

      {/* Step 2 of Add Material: Material Master Lookup Modal */}
      <Modal
        isOpen={isMaterialLookupOpen}
        onClose={() => setIsMaterialLookupOpen(false)}
        title="Step 2: Select Material from Material Master"
        size="lg"
      >
        <div className="lookup-popup-search">
          <input
            type="text"
            className="input"
            placeholder="Search by Item Code or Item Name..."
            value={materialSearch}
            onChange={(e) => setMaterialSearch(e.target.value)}
            autoFocus
          />
        </div>
        <div className="lookup-popup-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Item Code</th>
                <th>Item Name</th>
                <th>HSN</th>
                <th>UOM</th>
                <th className="text-right">Rate</th>
              </tr>
            </thead>
            <tbody>
              {filteredMasterMaterials.length === 0 ? (
                <tr>
                  <td colSpan={5} className="data-table-empty-cell">
                    No materials found. Add materials in Master → Materials or click “Blank Row”.
                  </td>
                </tr>
              ) : (
                filteredMasterMaterials.map((m) => (
                  <tr key={m.itemCode} onClick={() => handleAddMaterialRow(m)}>
                    <td>{m.itemCode}</td>
                    <td>{m.itemName}</td>
                    <td>{m.hsnCode || '—'}</td>
                    <td>{m.uom || '—'}</td>
                    <td className="text-right">{m.itemRate || '0.00'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => handleAddMaterialRow(null)}
          >
            Insert Blank Row
          </button>
        </div>
      </Modal>

      <ConfirmationDialog
        isOpen={removeRowIndex !== null}
        onClose={() => setRemoveRowIndex(null)}
        onConfirm={() => {
          setForm((prev) => ({
            ...prev,
            materials: prev.materials.filter((_, i) => i !== removeRowIndex),
          }));
          setRemoveRowIndex(null);
          setIsDirty(true);
        }}
        title="Remove Material Row"
        message="Are you sure you want to remove this material row from the costing sheet?"
      />

      <MeasurementSheetModal
        isOpen={measurementState.isOpen}
        onClose={() =>
          setMeasurementState((p) => ({ ...p, isOpen: false }))
        }
        sheetType={measurementState.sheetType}
        itemCode={measurementState.itemCode}
        initialData={measurementState.initialData}
        readOnly={isApproved}
        onApply={(qty, measurementData) => {
          if (measurementState.rowIndex === null) return;
          setForm((prev) => {
            const next = [...prev.materials];
            next[measurementState.rowIndex] = {
              ...next[measurementState.rowIndex],
              qty,
              measurementData,
            };
            return { ...prev, materials: next };
          });
          setIsDirty(true);
        }}
      />

      <PackingDetailsModal
        isOpen={isPackingModalOpen}
        onClose={() => setIsPackingModalOpen(false)}
        styleNo={form.styleNo}
        items={form.packingItems}
        readOnly={isApproved}
        onApply={(total, items) => {
          setForm((prev) => ({
            ...prev,
            packingValue: total.toFixed(2),
            packingItems: items,
          }));
          setIsDirty(true);
        }}
      />

      <LabourBreakdownModal
        isOpen={isLabourOpen}
        onClose={() => setIsLabourOpen(false)}
        value={form.labourBreakdown}
        styleRecord={selectedStyleMaster}
        readOnly={isApproved}
        onApply={(total, breakdown) => {
          setForm((prev) => ({
            ...prev,
            labourCharges: total.toFixed(2),
            labourBreakdown: breakdown,
          }));
          setIsDirty(true);
        }}
      />

      <Modal
        isOpen={isBreakdownOpen}
        onClose={() => setIsBreakdownOpen(false)}
        title="Transparent Calculation Breakdown"
        size="xl"
      >
        <div className="data-table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Component</th>
                <th>Base</th>
                <th className="text-right">Rate / %</th>
                <th>Formula</th>
                <th className="text-right">Unrounded</th>
                <th className="text-right">Rounded (INR)</th>
              </tr>
            </thead>
            <tbody>
              {calc.breakdown.map((row) => (
                <tr key={row.step}>
                  <td><strong>{row.step}</strong></td>
                  <td>{row.baseLabel}</td>
                  <td className="text-right">{row.percentage !== null ? `${row.percentage}%` : '—'}</td>
                  <td>{row.formula}</td>
                  <td className="text-right">{row.unrounded.toFixed(4)}</td>
                  <td className="text-right"><strong>{row.rounded.toFixed(2)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
}