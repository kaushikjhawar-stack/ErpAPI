
import { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Trash2,
  Filter,
  Printer,
  FileSpreadsheet,
  Layers,
  CreditCard,
  X,
  ArrowUpDown,
  Inbox,
  RefreshCw,
} from 'lucide-react';

import * as costingService from '../../../services/costingService';
import * as masterDataService from '../../../services/masterDataService';
import { formatCurrency } from '../../../services/costingCalculator';
import { useAuth } from '../../../context/AuthContext';

import Modal from '../../../components/common/Modal';
import ConfirmationDialog from '../../../components/common/ConfirmationDialog';
import SearchableLookup from '../../../components/common/SearchableLookup';
import FormField from '../../../components/forms/FormField';
import CostingPrintModal from './CostingPrintModal';

const PAGE_SIZE = 15;

const INITIAL_FILTER = {
  itemCode: '',
  buyerCode: '',
  buyerName: '',
  buyerStyleNo: '',
  costingType: '',
  styleNoLike: '',
  rangeCode: '',
  rangeName: '',
  color: '',
  leather: '',
  approvalStatus: '',
};

const getId = (record) =>
  record?.costing_id ?? record?.id ?? null;

const toNumber = (value) => {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
};

/**
 * Converts SQL Server API records into the shape used by this screen.
 * The database uses snake_case; the UI uses camelCase.
 */
function normalizeCosting(record) {
  const calculated = {
    ...(record.calculated || {}),
    primeCost: toNumber(record.prime_cost ?? record.calculated?.primeCost),
    labourTotal: toNumber(record.labour_total ?? record.calculated?.labourTotal),
    packingValue: toNumber(record.packing_value ?? record.calculated?.packingValue),
    escalationValue: toNumber(record.escalation_value ?? record.calculated?.escalationValue),
    overheadValue: toNumber(record.overhead_value ?? record.calculated?.overheadValue),
    bankMiscValue: toNumber(record.bank_misc_value ?? record.calculated?.bankMiscValue),
    transportHandlingValue: toNumber(
      record.transport_handling_value ??
      record.calculated?.transportHandlingValue
    ),
    profitValue: toNumber(record.profit_value ?? record.calculated?.profitValue),
    basicCost: toNumber(record.basic_cost ?? record.calculated?.basicCost),
    exFactoryPrice: toNumber(record.ex_factory_price ?? record.calculated?.exFactoryPrice),
    commissionValue: toNumber(record.commission_value ?? record.calculated?.commissionValue),
    fobPrice: toNumber(record.fob_price ?? record.calculated?.fobPrice),
    cnfPrice: toNumber(record.cnf_price ?? record.calculated?.cnfPrice),
    cifPrice: toNumber(record.cif_price ?? record.calculated?.cifPrice),
    insuranceValue: toNumber(record.insurance_value ?? record.calculated?.insuranceValue),
    valueInEuro: toNumber(record.value_in_euro ?? record.calculated?.valueInEuro),
  };

  return {
    ...record,
    id: getId(record),
    costingId: getId(record),

    costingNo: record.costing_no ?? record.costingNo ?? '',
    styleId: record.style_id ?? record.styleId ?? null,
    styleNo:
      record.style_no ??
      record.styleNo ??
      record.style_code ??
      record.styleCode ??
      '',
    styleName:
      record.style_name ??
      record.styleName ??
      '',
    buyerId: record.buyer_id ?? record.buyerId ?? null,
    buyerCode: record.buyer_code ?? record.buyerCode ?? '',
    buyerName: record.buyer_name ?? record.buyerName ?? '',
    buyerStyleNo: record.buyer_style_no ?? record.buyerStyleNo ?? '',
    costingType: record.costing_type ?? record.costingType ?? 'FOB',
    costingDate: record.costing_date ?? record.costingDate ?? '',
    orderQuantity: toNumber(record.order_quantity ?? record.orderQuantity),
    approvalStatus: record.approval_status ?? record.approvalStatus ?? 'Draft',
    updatedOn:
      record.updated_at ??
      record.updatedOn ??
      record.created_at ??
      record.createdAt ??
      '',
    color:
      record.colour_name ??
      record.color_name ??
      record.color ??
      record.colour ??
      '',
    leather:
      record.material_name ??
      record.leather ??
      '',
    version: record.version ?? 1,
    materials: Array.isArray(record.materials) ? record.materials : [],
    calculated,
  };
}

export default function CostingRegister({ parentPath, onAdd, onEdit }) {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [actionMessage, setActionMessage] = useState('');

  const [quickSearch, setQuickSearch] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [draftFilter, setDraftFilter] = useState(INITIAL_FILTER);
  const [appliedFilter, setAppliedFilter] = useState(INITIAL_FILTER);

  const [sortField, setSortField] = useState('updatedOn');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isGroupWiseOpen, setIsGroupWiseOpen] = useState(false);
  const [isMasterCardOpen, setIsMasterCardOpen] = useState(false);
  const [printReportType, setPrintReportType] = useState(null);

  // Master lookups are loaded asynchronously from SQL Server-backed APIs.
  const [styleRecords, setStyleRecords] = useState([]);
  const [materialRecords, setMaterialRecords] = useState([]);
  const [buyerRecords, setBuyerRecords] = useState([]);
  const [rangeRecords, setRangeRecords] = useState([]);
  const [taxRecords, setTaxRecords] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      masterDataService.getRecords('style'),
      masterDataService.getRecords('materials'),
      masterDataService.getRecords('buyer'),
      masterDataService.getRecords('range'),
      masterDataService.getRecords('tax'),
    ]).then(([styles, materials, buyers, ranges, taxes]) => {
      if (!active) return;
      setStyleRecords(styles || []); setMaterialRecords(materials || []);
      setBuyerRecords(buyers || []); setRangeRecords(ranges || []); setTaxRecords(taxes || []);
    }).catch((error) => console.error('Costing master lookup load failed:', error));
    return () => { active = false; };
  }, []);

  const refreshRecords = useCallback(async (showRefresh = false) => {
    try {
      if (showRefresh) setRefreshing(true);
      else setLoading(true);

      setActionMessage('');

      // This service method must call GET /api/costing.
      const response = await costingService.getCostingSheets();

      // Supports either an array or common API response formats.
      const rows = Array.isArray(response)
        ? response
        : response?.data?.costings ??
          response?.data?.records ??
          response?.costings ??
          response?.records ??
          response?.data ??
          [];

      if (!Array.isArray(rows)) {
        throw new Error('The costing API did not return a valid records array.');
      }

      const normalized = rows
        .map(normalizeCosting)
        .filter((item) => item.id !== null && item.id !== undefined);

      setRecords(normalized);

      setSelectedId((currentId) => {
        if (currentId && normalized.some((item) => String(item.id) === String(currentId))) {
          return currentId;
        }
        return null;
      });
    } catch (error) {
      console.error('Load costing register error:', error);
      setRecords([]);
      setActionMessage(
        error?.message || 'Unable to load costing records from the server.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    refreshRecords();
  }, [refreshRecords]);

  const selectedRecord = useMemo(
    () =>
      records.find((record) => String(record.id) === String(selectedId)) || null,
    [records, selectedId]
  );

  const defaultGstRate = useMemo(() => {
    const igst = taxRecords.find((tax) => tax.type === 'IGST');
    if (igst) return toNumber(igst.percentage);

    return taxRecords[0] ? toNumber(taxRecords[0].percentage) : 0;
  }, [taxRecords]);

  const approvedCount = useMemo(
    () => records.filter((record) => record.approvalStatus === 'Approved').length,
    [records]
  );

  const pendingCount = records.length - approvedCount;

  const filteredRecords = useMemo(() => {
    const query = quickSearch.trim().toLowerCase();

    return records.filter((item) => {
      if (query) {
        const matchesQuick =
          String(item.styleNo).toLowerCase().includes(query) ||
          String(item.buyerStyleNo).toLowerCase().includes(query) ||
          String(item.styleName).toLowerCase().includes(query) ||
          String(item.costingNo).toLowerCase().includes(query);

        if (!matchesQuick) return false;
      }

      if (appliedFilter.itemCode) {
        const hasItem = (item.materials || []).some((material) =>
          String(material.item_code ?? material.itemCode ?? '')
            .toLowerCase()
            .includes(appliedFilter.itemCode.trim().toLowerCase())
        );

        if (!hasItem) return false;
      }

      if (
        appliedFilter.buyerCode &&
        String(item.buyerCode).toLowerCase() !==
          appliedFilter.buyerCode.trim().toLowerCase()
      ) {
        return false;
      }

      if (
        appliedFilter.buyerStyleNo &&
        !String(item.buyerStyleNo)
          .toLowerCase()
          .includes(appliedFilter.buyerStyleNo.trim().toLowerCase())
      ) {
        return false;
      }

      if (
        appliedFilter.costingType &&
        item.costingType !== appliedFilter.costingType
      ) {
        return false;
      }

      if (
        appliedFilter.styleNoLike &&
        !String(item.styleNo)
          .toLowerCase()
          .includes(appliedFilter.styleNoLike.trim().toLowerCase())
      ) {
        return false;
      }

      if (
        appliedFilter.rangeCode &&
        String(item.range_code ?? item.rangeCode ?? '')
          .toLowerCase() !== appliedFilter.rangeCode.trim().toLowerCase()
      ) {
        return false;
      }

      if (
        appliedFilter.color &&
        !String(item.color)
          .toLowerCase()
          .includes(appliedFilter.color.trim().toLowerCase())
      ) {
        return false;
      }

      if (
        appliedFilter.leather &&
        !String(item.leather)
          .toLowerCase()
          .includes(appliedFilter.leather.trim().toLowerCase())
      ) {
        return false;
      }

      if (
        appliedFilter.approvalStatus &&
        item.approvalStatus !== appliedFilter.approvalStatus
      ) {
        return false;
      }

      return true;
    });
  }, [records, quickSearch, appliedFilter]);

  const sortedRecords = useMemo(() => {
    const rows = [...filteredRecords];

    rows.sort((a, b) => {
      let valueA;
      let valueB;

      if (sortField === 'fobPrice') {
        valueA = a.calculated.fobPrice;
        valueB = b.calculated.fobPrice;
      } else if (sortField === 'cnfPrice') {
        valueA = a.calculated.cnfPrice;
        valueB = b.calculated.cnfPrice;
      } else {
        valueA = a[sortField];
        valueB = b[sortField];
      }

      if (
        typeof valueA === 'number' ||
        typeof valueB === 'number'
      ) {
        const aNumber = toNumber(valueA);
        const bNumber = toNumber(valueB);
        return sortDir === 'asc'
          ? aNumber - bNumber
          : bNumber - aNumber;
      }

      const aText = String(valueA ?? '').toLowerCase();
      const bText = String(valueB ?? '').toLowerCase();

      return sortDir === 'asc'
        ? aText.localeCompare(bText)
        : bText.localeCompare(aText);
    });

    return rows;
  }, [filteredRecords, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedRecords.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pagedRecords = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return sortedRecords.slice(start, start + PAGE_SIZE);
  }, [sortedRecords, safePage]);

  function handleSort(field) {
    if (sortField === field) {
      setSortDir((previous) => (previous === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  }

  async function handleConfirmDelete() {
    if (!selectedRecord) return;

    try {
      setActionMessage('');

      // This service method must call DELETE /api/costing/:id.
      await costingService.deleteCostingSheet(selectedRecord.id);

      setIsDeleteOpen(false);
      setSelectedId(null);

      await refreshRecords(true);
      setActionMessage('Costing record deleted successfully.');
    } catch (error) {
      console.error('Delete costing error:', error);
      setIsDeleteOpen(false);
      setActionMessage(
        error?.message || 'Unable to delete the costing record.'
      );
    }
  }

  function handleExportExcel() {
    if (sortedRecords.length === 0) {
      setActionMessage('No costing records available to export.');
      return;
    }

    const headers = [
      'Costing No.',
      'Style No.',
      'Buyer Style No.',
      'Style Name',
      'Colour',
      'Leather',
      'FOB Amount (INR)',
      'C&F Amount (INR)',
      'Costing Type',
      'Approval Status',
      'Last Updated',
    ];

    const rows = sortedRecords.map((record) => [
      record.costingNo,
      record.styleNo,
      record.buyerStyleNo,
      record.styleName,
      record.color,
      record.leather,
      record.calculated.fobPrice,
      record.calculated.cnfPrice,
      record.costingType,
      record.approvalStatus,
      record.updatedOn
        ? new Date(record.updatedOn).toLocaleDateString('en-GB')
        : '',
    ]);

    const csv = [headers, ...rows]
      .map((line) =>
        line
          .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n');

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `costing-register-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }

  const groupWiseSummary = useMemo(() => {
    const groups = new Map();

    sortedRecords.forEach((record) => {
      const type = record.costingType || 'Other';

      if (!groups.has(type)) {
        groups.set(type, {
          type,
          count: 0,
          approved: 0,
          pending: 0,
        });
      }

      const entry = groups.get(type);
      entry.count += 1;

      if (record.approvalStatus === 'Approved') {
        entry.approved += 1;
      } else {
        entry.pending += 1;
      }
    });

    return Array.from(groups.values());
  }, [sortedRecords]);

  const linkedStyleMaster = useMemo(() => {
    if (!selectedRecord) return null;

    return styleRecords.find((style) => {
      const styleId = style.style_id ?? style.styleId;
      if (selectedRecord.styleId && styleId) {
        return String(styleId) === String(selectedRecord.styleId);
      }

      const styleNo =
        style.style_code ??
        style.styleNo ??
        style.styleCode ??
        '';

      return String(styleNo) === String(selectedRecord.styleNo);
    }) || null;
  }, [selectedRecord, styleRecords]);

  function applyFilter(event) {
    event.preventDefault();
    setAppliedFilter(draftFilter);
    setPage(1);
  }

  function clearFilter() {
    setDraftFilter(INITIAL_FILTER);
    setAppliedFilter(INITIAL_FILTER);
    setPage(1);
  }

  function openEdit(record) {
    if (!record || !getId(record)) {
      setActionMessage('Costing record ID is missing.');
      return;
    }

    onEdit?.(record);
  }

  return (
    <div className="master-screen">
      <div className="master-screen-header">
        <div>
          <h2 className="master-screen-title">Costing Register</h2>
          <p className="workspace-subtitle">
            Approved: <strong>{approvedCount}</strong>
            {' • '}
            Pending / Draft: <strong>{pendingCount}</strong>
            {' • '}
            Total: <strong>{records.length}</strong>
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => refreshRecords(true)}
          disabled={loading || refreshing}
        >
          <RefreshCw size={14} />
          <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
        </button>
      </div>

      {actionMessage && (
        <div className="auth-alert" role="alert">
          {actionMessage}
        </div>
      )}

      <div className="action-toolbar no-print">
        <div className="action-toolbar-left">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onAdd}
          >
            <Plus size={14} />
            <span>Add</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!selectedRecord}
            onClick={() => openEdit(selectedRecord)}
          >
            <Pencil size={14} />
            <span>Edit</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!selectedRecord}
            onClick={() => setIsDeleteOpen(true)}
          >
            <Trash2 size={14} />
            <span>Delete</span>
          </button>

          <button
            type="button"
            className={`btn btn-sm ${
              isFilterOpen ? 'btn-primary' : 'btn-secondary'
            }`}
            onClick={() => setIsFilterOpen((previous) => !previous)}
          >
            <Filter size={14} />
            <span>Filter</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!selectedRecord}
            onClick={() => setPrintReportType('costing')}
          >
            <Printer size={14} />
            <span>Print</span>
          </button>

          {[
            ['technical', 'Print Technical Sheet'],
            ['rm', 'Print RM'],
            ['packing', 'Print Packing'],
            ['hsn', 'Print With HSN'],
            ['gst', 'Print Costing W/GST'],
            ['measurement', 'Print Measurement'],
          ].map(([type, label]) => (
            <button
              key={type}
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={!selectedRecord}
              onClick={() => setPrintReportType(type)}
            >
              <span>{label}</span>
            </button>
          ))}

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setIsGroupWiseOpen(true)}
          >
            <Layers size={14} />
            <span>Group Wise Costing</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!selectedRecord}
            onClick={() => setIsMasterCardOpen(true)}
          >
            <CreditCard size={14} />
            <span>Master Card</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleExportExcel}
          >
            <FileSpreadsheet size={14} />
            <span>Excel</span>
          </button>
        </div>

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => navigate(parentPath || '/')}
        >
          <X size={14} />
          <span>Close</span>
        </button>
      </div>

      <div
        className="filter-bar card no-print"
        style={{ padding: '12px 16px' }}
      >
        <div className="filter-bar-fields">
          <FormField
            id="costing-quick-search"
            label="Quick Search (Costing No. / Style No. / Buyer Style No. / Style Name)"
            value={quickSearch}
            onChange={(value) => {
              setQuickSearch(value);
              setPage(1);
            }}
            placeholder="Type to search..."
          />

          <FormField
            id="costing-quick-type"
            label="Costing Type"
            type="select"
            value={appliedFilter.costingType}
            onChange={(value) => {
              setDraftFilter((previous) => ({
                ...previous,
                costingType: value,
              }));
              setAppliedFilter((previous) => ({
                ...previous,
                costingType: value,
              }));
              setPage(1);
            }}
            options={['FOB', 'Production', 'Sample']}
            size="compact"
          />

          <FormField
            id="costing-quick-status"
            label="Approval Status"
            type="select"
            value={appliedFilter.approvalStatus}
            onChange={(value) => {
              setDraftFilter((previous) => ({
                ...previous,
                approvalStatus: value,
              }));
              setAppliedFilter((previous) => ({
                ...previous,
                approvalStatus: value,
              }));
              setPage(1);
            }}
            options={['Draft', 'Approved']}
            size="compact"
          />
        </div>
      </div>

      {isFilterOpen && (
        <form
          className="filter-bar card no-print"
          onSubmit={applyFilter}
        >
          <div className="filter-bar-fields">
            <SearchableLookup
              id="flt-cst-item"
              label="Enter Item Code"
              nameLabel={null}
              codeValue={draftFilter.itemCode}
              records={materialRecords}
              codeField="item_code"
              nameField="item_name"
              onSelect={(record) =>
                setDraftFilter((previous) => ({
                  ...previous,
                  itemCode: record.item_code ?? record.itemCode ?? '',
                }))
              }
              onCodeChange={(value) =>
                setDraftFilter((previous) => ({
                  ...previous,
                  itemCode: value,
                }))
              }
            />

            <SearchableLookup
              id="flt-cst-buyer"
              label="Buyer Code"
              nameLabel="Buyer Name"
              codeValue={draftFilter.buyerCode}
              nameValue={draftFilter.buyerName}
              records={buyerRecords}
              codeField="buyer_code"
              nameField="buyer_name"
              onSelect={(record) =>
                setDraftFilter((previous) => ({
                  ...previous,
                  buyerCode: record.buyer_code ?? record.code ?? '',
                  buyerName: record.buyer_name ?? record.name ?? '',
                }))
              }
              onCodeChange={(value) =>
                setDraftFilter((previous) => ({
                  ...previous,
                  buyerCode: value,
                  buyerName: '',
                }))
              }
            />

            <FormField
              id="flt-cst-bstyle"
              label="Buyer Style No."
              value={draftFilter.buyerStyleNo}
              onChange={(value) =>
                setDraftFilter((previous) => ({
                  ...previous,
                  buyerStyleNo: value,
                }))
              }
            />

            <FormField
              id="flt-cst-style-like"
              label="Style No. (Like)"
              value={draftFilter.styleNoLike}
              onChange={(value) =>
                setDraftFilter((previous) => ({
                  ...previous,
                  styleNoLike: value,
                }))
              }
            />

            <SearchableLookup
              id="flt-cst-range"
              label="Range Code"
              nameLabel="Range Name"
              codeValue={draftFilter.rangeCode}
              nameValue={draftFilter.rangeName}
              records={rangeRecords}
              codeField="range_code"
              nameField="range_name"
              onSelect={(record) =>
                setDraftFilter((previous) => ({
                  ...previous,
                  rangeCode: record.range_code ?? record.rangeCode ?? '',
                  rangeName: record.range_name ?? record.rangeName ?? '',
                }))
              }
              onCodeChange={(value) =>
                setDraftFilter((previous) => ({
                  ...previous,
                  rangeCode: value,
                  rangeName: '',
                }))
              }
            />

            <FormField
              id="flt-cst-color"
              label="Colour"
              value={draftFilter.color}
              onChange={(value) =>
                setDraftFilter((previous) => ({
                  ...previous,
                  color: value,
                }))
              }
            />

            <FormField
              id="flt-cst-leather"
              label="Leather"
              value={draftFilter.leather}
              onChange={(value) =>
                setDraftFilter((previous) => ({
                  ...previous,
                  leather: value,
                }))
              }
            />
          </div>

          <div className="filter-bar-actions">
            <button type="submit" className="btn btn-primary btn-sm">
              Filter
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={clearFilter}
            >
              Clear
            </button>
          </div>
        </form>
      )}

      <div className="data-table-container card">
        <div className="data-table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                {[
                  ['styleNo', 'Style No.'],
                  ['buyerStyleNo', 'Buyer Style No.'],
                  ['styleName', 'Style Name'],
                  ['color', 'Colour'],
                  ['leather', 'Leather'],
                  ['fobPrice', 'FOB Amount (INR)'],
                  ['cnfPrice', 'C&F Amount (INR)'],
                  ['costingType', 'Costing Type'],
                  ['approvalStatus', 'Approval Status'],
                  ['updatedOn', 'Last Updated'],
                ].map(([key, label]) => (
                  <th
                    key={key}
                    onClick={() => handleSort(key)}
                    style={{ cursor: 'pointer' }}
                  >
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      {label}
                      <ArrowUpDown size={12} />
                    </span>
                  </th>
                ))}
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={11} className="data-table-empty-cell">
                    Loading costing records...
                  </td>
                </tr>
              ) : pagedRecords.length === 0 ? (
                <tr>
                  <td colSpan={11} className="data-table-empty-cell">
                    <div className="data-table-empty">
                      <Inbox size={28} />
                      <span>
                        No costing sheets found. Click Add to create a costing sheet.
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                pagedRecords.map((row) => {
                  const isSelected =
                    String(row.id) === String(selectedId);

                  return (
                    <tr
                      key={row.id}
                      className={
                        isSelected ? 'data-table-row-selected' : ''
                      }
                      onClick={() => setSelectedId(row.id)}
                      onDoubleClick={() => openEdit(row)}
                    >
                      <td>
                        <strong>{row.styleNo || row.costingNo || '—'}</strong>
                        <span className="search-level-badge">
                          v{row.version}
                        </span>
                      </td>

                      <td>{row.buyerStyleNo || '—'}</td>
                      <td>{row.styleName || '—'}</td>
                      <td>{row.color || '—'}</td>
                      <td>{row.leather || '—'}</td>

                      <td className="text-right">
                        {formatCurrency(row.calculated.fobPrice, '₹')}
                      </td>

                      <td className="text-right">
                        {formatCurrency(row.calculated.cnfPrice, '₹')}
                      </td>

                      <td>{row.costingType}</td>

                      <td>
                        <span
                          className={`status-pill ${
                            row.approvalStatus === 'Approved'
                              ? 'status-pill-approved'
                              : 'status-pill-draft'
                          }`}
                        >
                          {row.approvalStatus}
                        </span>
                      </td>

                      <td>
                        {row.updatedOn
                          ? new Date(row.updatedOn).toLocaleDateString('en-GB')
                          : '—'}
                      </td>

                      <td>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={(event) => {
                            event.stopPropagation();
                            openEdit(row);
                          }}
                        >
                          {row.approvalStatus === 'Approved' ? 'View' : 'Edit'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div
          className="data-table-footer"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <span>
            Showing {pagedRecords.length} of {sortedRecords.length} filtered
            {' '}({records.length} total)
          </span>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={safePage <= 1}
              onClick={() => setPage((previous) => Math.max(1, previous - 1))}
            >
              Prev
            </button>

            <span>
              Page {safePage} / {totalPages}
            </span>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={safePage >= totalPages}
              onClick={() =>
                setPage((previous) => Math.min(totalPages, previous + 1))
              }
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <ConfirmationDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Costing Sheet"
        message={
          selectedRecord
            ? `Delete costing record "${selectedRecord.costingNo || selectedRecord.styleNo}"?`
            : 'Delete selected costing sheet?'
        }
      />

      <Modal
        isOpen={isGroupWiseOpen}
        onClose={() => setIsGroupWiseOpen(false)}
        title="Group Wise Costing Summary"
        size="md"
      >
        <table className="data-table">
          <thead>
            <tr>
              <th>Costing Type</th>
              <th className="text-right">Total</th>
              <th className="text-right">Approved</th>
              <th className="text-right">Draft / Pending</th>
            </tr>
          </thead>

          <tbody>
            {groupWiseSummary.length === 0 ? (
              <tr>
                <td colSpan={4}>No costing records available.</td>
              </tr>
            ) : (
              groupWiseSummary.map((row) => (
                <tr key={row.type}>
                  <td>{row.type}</td>
                  <td className="text-right">{row.count}</td>
                  <td className="text-right">{row.approved}</td>
                  <td className="text-right">{row.pending}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Modal>

      <Modal
        isOpen={isMasterCardOpen}
        onClose={() => setIsMasterCardOpen(false)}
        title={`Style Master Card — ${selectedRecord?.styleNo || ''}`}
        size="md"
      >
        {linkedStyleMaster ? (
          <div className="form-grid form-grid-2">
            <div>
              <strong>Style No.:</strong>{' '}
              {linkedStyleMaster.style_code ??
                linkedStyleMaster.styleNo ??
                '—'}
            </div>

            <div>
              <strong>Style Name:</strong>{' '}
              {linkedStyleMaster.style_name ??
                linkedStyleMaster.styleName ??
                '—'}
            </div>

            <div>
              <strong>Buyer Style No.:</strong>{' '}
              {linkedStyleMaster.buyer_style_no ??
                linkedStyleMaster.buyerStyleNo ??
                '—'}
            </div>

            <div>
              <strong>Color:</strong>{' '}
              {linkedStyleMaster.colour_name ??
                linkedStyleMaster.colorName ??
                '—'}
            </div>

            <div>
              <strong>Leather Used:</strong>{' '}
              {linkedStyleMaster.leather_used ??
                linkedStyleMaster.leatherUsed ??
                '—'}
            </div>

            <div>
              <strong>HSN Code:</strong>{' '}
              {linkedStyleMaster.hsn_code ??
                linkedStyleMaster.hsnCode ??
                '—'}
            </div>

            <div>
              <strong>No. of Part:</strong>{' '}
              {linkedStyleMaster.no_of_part ??
                linkedStyleMaster.noOfPart ??
                '0'}
            </div>

            <div>
              <strong>Approved:</strong>{' '}
              {linkedStyleMaster.approved ? 'Yes' : 'No'}
            </div>
          </div>
        ) : (
          <p className="workspace-subtitle">
            No matching record found in Style Master for “
            {selectedRecord?.styleNo}”.
          </p>
        )}
      </Modal>

      <CostingPrintModal
        isOpen={Boolean(printReportType)}
        onClose={() => setPrintReportType(null)}
        record={selectedRecord}
        reportType={printReportType || 'costing'}
        styleMaster={linkedStyleMaster}
        taxRate={defaultGstRate}
      />
    </div>
  );
}
