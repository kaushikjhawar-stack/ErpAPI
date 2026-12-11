
import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Trash2 } from 'lucide-react';

import Modal from '../../../components/common/Modal';
import * as masterDataService from '../../../services/masterDataService';

import {
  round2,
  round4,
  toNumber,
} from '../../../services/costingCalculator';

export default function PackingDetailsModal({
  isOpen,
  onClose,
  styleNo,
  items = [],
  readOnly = false,
  onApply,
}) {
  const navigate = useNavigate();

  // Packing rows
  const [rows, setRows] = useState([]);

  // Materials Master records
  const [materialRecords, setMaterialRecords] = useState([]);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState(false);
  const [materialError, setMaterialError] = useState('');

  // Search and picker state
  const [searchQuery, setSearchQuery] = useState('');
  const [isMaterialPickerOpen, setIsMaterialPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [targetRowIdx, setTargetRowIdx] = useState(null);

  // ============================================
  // LOAD MATERIALS MASTER
  // ============================================

  useEffect(() => {
    let cancelled = false;

    async function loadMaterials() {
      setIsLoadingMaterials(true);
      setMaterialError('');

      try {
        const records = await masterDataService.getRecords('materials');

        if (!Array.isArray(records)) {
          throw new Error(
            'Materials Master API did not return an array.'
          );
        }

        if (!cancelled) {
          setMaterialRecords(records);
        }
      } catch (error) {
        console.error('Failed to load Materials Master:', error);

        if (!cancelled) {
          setMaterialRecords([]);
          setMaterialError(
            error.message || 'Unable to load materials.'
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingMaterials(false);
        }
      }
    }

    loadMaterials();

    return () => {
      cancelled = true;
    };
  }, []);

  // ============================================
  // INITIALIZE PACKING ROWS
  // ============================================

  useEffect(() => {
    if (isOpen) {
      const initialRows = Array.isArray(items)
        ? items.map((item) => ({
            ...item,
            itemCode: item.itemCode ?? '',
            itemName: item.itemName ?? '',
            hsnCode: item.hsnCode ?? '',
            uom: item.uom ?? '',
            qty: item.qty ?? '1.0000',
            rate: item.rate ?? '0.00',
            amount: item.amount ?? 0,
            specification: item.specification ?? '',
          }))
        : [];

      setRows(initialRows);
      setSearchQuery('');
      setPickerSearch('');
      setTargetRowIdx(null);
      setIsMaterialPickerOpen(false);
    }
  }, [isOpen, items]);

  // ============================================
  // TOTAL AMOUNT
  // ============================================

  const totalAmount = useMemo(() => {
    return round2(
      rows.reduce((sum, row) => {
        const quantity = toNumber(row.qty, 0);
        const rate = toNumber(row.rate, 0);

        return sum + round2(quantity * rate);
      }, 0)
    );
  }, [rows]);

  // ============================================
  // FILTER PACKING ROWS
  // ============================================

  const filteredRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const indexedRows = rows.map((row, index) => ({
      ...row,
      _idx: index,
    }));

    if (!query) {
      return indexedRows;
    }

    return indexedRows.filter((row) =>
      String(row.itemCode || '').toLowerCase().includes(query) ||
      String(row.itemName || '').toLowerCase().includes(query) ||
      String(row.specification || '').toLowerCase().includes(query)
    );
  }, [rows, searchQuery]);

  // ============================================
  // FILTER MATERIALS MASTER
  // ============================================

  const filteredMasterMaterials = useMemo(() => {
    const query = pickerSearch.trim().toLowerCase();

    if (!Array.isArray(materialRecords)) {
      return [];
    }

    if (!query) {
      return materialRecords;
    }

    return materialRecords.filter((material) =>
      String(material.itemCode || '').toLowerCase().includes(query) ||
      String(material.itemName || '').toLowerCase().includes(query)
    );
  }, [materialRecords, pickerSearch]);

  // ============================================
  // UPDATE PACKING CELL
  // ============================================

  function handleCellChange(index, field, value) {
    if (readOnly) return;

    if (
      (field === 'qty' || field === 'rate') &&
      Number(value) < 0
    ) {
      return;
    }

    setRows((previousRows) => {
      const nextRows = [...previousRows];

      if (!nextRows[index]) {
        return previousRows;
      }

      const updated = {
        ...nextRows[index],
        [field]: value,
      };

      updated.amount = round2(
        toNumber(updated.qty, 0) *
        toNumber(updated.rate, 0)
      );

      nextRows[index] = updated;

      return nextRows;
    });
  }

  // ============================================
  // PICK MATERIAL
  // ============================================

  function handlePickMaterial(material) {
    if (readOnly) return;

    const rate = toNumber(material.itemRate, 0);

    const newRow = {
      itemCode: material.itemCode || '',
      itemName: material.itemName || '',
      hsnCode: material.hsnCode || '',
      uom: material.uom || '',
      qty: '1.0000',
      rate: rate.toFixed(2),
      amount: round2(rate),
      specification: '',
    };

    setRows((previousRows) => {
      if (
        targetRowIdx !== null &&
        targetRowIdx >= 0 &&
        targetRowIdx < previousRows.length
      ) {
        const nextRows = [...previousRows];
        nextRows[targetRowIdx] = newRow;
        return nextRows;
      }

      return [...previousRows, newRow];
    });

    setIsMaterialPickerOpen(false);
    setTargetRowIdx(null);
    setPickerSearch('');
  }

  // ============================================
  // OPEN MATERIAL PICKER
  // ============================================

  function handleAddRow() {
    setTargetRowIdx(null);
    setPickerSearch('');
    setIsMaterialPickerOpen(true);
  }

  function handleReplaceMaterial(index) {
    setTargetRowIdx(index);
    setPickerSearch('');
    setIsMaterialPickerOpen(true);
  }

  // ============================================
  // DELETE PACKING ROW
  // ============================================

  function handleRemoveRow(index) {
    if (readOnly) return;

    setRows((previousRows) =>
      previousRows.filter((_, rowIndex) => rowIndex !== index)
    );
  }

  // ============================================
  // APPLY PACKING DETAILS
  // ============================================

  function handleApply() {
    if (readOnly) return;

    if (typeof onApply === 'function') {
      onApply(totalAmount, rows);
    }

    onClose();
  }

  // ============================================
  // RENDER
  // ============================================

  return (
    <>
      {/* MAIN PACKING DETAILS MODAL */}

      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`Packing Details for Costing Style No.${
          styleNo ? ` — ${styleNo}` : ''
        }`}
        size="xl"
        footer={
          <>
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
                onClick={() => {
                  onClose();
                  navigate('/master/product-material-setup/materials');
                }}
              >
                <Plus size={14} />
                <span>Add (Materials Master)</span>
              </button>

              {!readOnly && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleAddRow}
                >
                  <Plus size={14} />
                  <span>Add Row</span>
                </button>
              )}
            </div>

            <div className="modal-footer-actions">
              <span
                style={{
                  fontSize: '13px',
                  fontWeight: 700,
                  marginRight: '8px',
                }}
              >
                Total: ₹{totalAmount.toFixed(2)}
              </span>

              {!readOnly && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleApply}
                >
                  OK
                </button>
              )}

              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
              >
                Cancel
              </button>
            </div>
          </>
        }
      >
        {/* SEARCH PACKING ITEMS */}

        <div
          className="lookup-popup-search"
          style={{
            display: 'flex',
            gap: '8px',
            alignItems: 'center',
          }}
        >
          <Search
            size={15}
            style={{ color: 'var(--text-muted)' }}
          />

          <input
            type="text"
            className="input"
            placeholder="Search packing items by Item Code, Item Name, or Specification..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>

        {/* PACKING TABLE */}

        <div
          className="data-table-scroll"
          style={{
            border: '1px solid var(--border-color)',
            borderRadius: '6px',
          }}
        >
          <table className="data-table">
            <thead>
              <tr>
                <th>Item Code</th>
                <th>Item Name</th>
                <th>HSN Code</th>
                <th>UOM</th>
                <th className="text-right">Quantity</th>
                <th className="text-right">Rate</th>
                <th className="text-right">Amount</th>
                <th>Specification</th>
                {!readOnly && <th>Action</th>}
              </tr>
            </thead>

            <tbody>
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={readOnly ? 8 : 9}
                    className="data-table-empty-cell"
                  >
                    No packing items added. Click "Add Row" to select
                    packing materials, or "Add (Materials Master)" to
                    create new materials.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const index = row._idx;

                  const amount = round2(
                    toNumber(row.qty, 0) *
                    toNumber(row.rate, 0)
                  );

                  return (
                    <tr key={`${row.itemCode || 'packing'}-${index}`}>
                      <td>
                        <div
                          className="lookup-input-row"
                          style={{ minWidth: '130px' }}
                        >
                          <input
                            type="text"
                            className="input"
                            value={row.itemCode ?? ''}
                            disabled={readOnly}
                            onChange={(event) =>
                              handleCellChange(
                                index,
                                'itemCode',
                                event.target.value
                              )
                            }
                          />

                          {!readOnly && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() =>
                                handleReplaceMaterial(index)
                              }
                            >
                              ...
                            </button>
                          )}
                        </div>
                      </td>

                      <td style={{ minWidth: '170px' }}>
                        <input
                          type="text"
                          className="input"
                          value={row.itemName ?? ''}
                          disabled={readOnly}
                          onChange={(event) =>
                            handleCellChange(
                              index,
                              'itemName',
                              event.target.value
                            )
                          }
                        />
                      </td>

                      <td style={{ minWidth: '90px' }}>
                        <input
                          type="text"
                          className="input"
                          value={row.hsnCode ?? ''}
                          disabled={readOnly}
                          onChange={(event) =>
                            handleCellChange(
                              index,
                              'hsnCode',
                              event.target.value
                            )
                          }
                        />
                      </td>

                      <td style={{ minWidth: '75px' }}>
                        <input
                          type="text"
                          className="input"
                          value={row.uom ?? ''}
                          disabled={readOnly}
                          onChange={(event) =>
                            handleCellChange(
                              index,
                              'uom',
                              event.target.value
                            )
                          }
                        />
                      </td>

                      <td style={{ minWidth: '95px' }}>
                        <input
                          type="number"
                          step="0.0001"
                          min="0"
                          className="input text-right"
                          value={row.qty ?? ''}
                          disabled={readOnly}
                          onChange={(event) =>
                            handleCellChange(
                              index,
                              'qty',
                              event.target.value
                            )
                          }
                        />
                      </td>

                      <td style={{ minWidth: '90px' }}>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          className="input text-right"
                          value={row.rate ?? ''}
                          disabled={readOnly}
                          onChange={(event) =>
                            handleCellChange(
                              index,
                              'rate',
                              event.target.value
                            )
                          }
                        />
                      </td>

                      <td className="text-right">
                        <strong>{round4(amount).toFixed(2)}</strong>
                      </td>

                      <td style={{ minWidth: '150px' }}>
                        <input
                          type="text"
                          className="input"
                          value={row.specification ?? ''}
                          disabled={readOnly}
                          onChange={(event) =>
                            handleCellChange(
                              index,
                              'specification',
                              event.target.value
                            )
                          }
                        />
                      </td>

                      {!readOnly && (
                        <td>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleRemoveRow(index)}
                            aria-label="Remove packing row"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Modal>

      {/* MATERIAL PICKER MODAL */}

      <Modal
        isOpen={isMaterialPickerOpen}
        onClose={() => {
          setIsMaterialPickerOpen(false);
          setTargetRowIdx(null);
        }}
        title="Select Packing Material"
        size="lg"
      >
        <div className="lookup-popup-search">
          <input
            type="text"
            className="input"
            placeholder="Search Materials Master..."
            value={pickerSearch}
            onChange={(event) => setPickerSearch(event.target.value)}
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
              {isLoadingMaterials ? (
                <tr>
                  <td colSpan={5} className="data-table-empty-cell">
                    Loading materials...
                  </td>
                </tr>
              ) : materialError ? (
                <tr>
                  <td colSpan={5} className="data-table-empty-cell">
                    {materialError}
                  </td>
                </tr>
              ) : filteredMasterMaterials.length === 0 ? (
                <tr>
                  <td colSpan={5} className="data-table-empty-cell">
                    No materials found. Click "Add (Materials Master)"
                    to create materials.
                  </td>
                </tr>
              ) : (
                filteredMasterMaterials.map((material, index) => (
                  <tr
                    key={
                      material.materialId ||
                      material.itemCode ||
                      index
                    }
                    onClick={() => handlePickMaterial(material)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td>{material.itemCode || '—'}</td>
                    <td>{material.itemName || '—'}</td>
                    <td>{material.hsnCode || '—'}</td>
                    <td>{material.uom || '—'}</td>
                    <td className="text-right">
                      {toNumber(material.itemRate, 0).toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Modal>
    </>
  );
}
