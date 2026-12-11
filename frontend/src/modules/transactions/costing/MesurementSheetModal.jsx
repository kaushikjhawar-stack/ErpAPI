import { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Modal from '../../../components/common/Modal';
import * as masterDataService from '../../../services/masterDataService';
import { round2, round4, toNumber } from '../../../services/costingCalculator';

export function getMeasurementSheetType(itemCode) {
  const code = String(itemCode || '').trim();
  if (!code) return null;
  if (code.startsWith('30')) return 'none';
  if (code.startsWith('20')) return 'linning';
  if (code.startsWith('60')) return 'reinforce';
  if (code.endsWith('001')) return 'leather';
  return null;
}

function createEmptyRow() {
  return {
    componentName: '',
    lengthInch: '0.0000',
    widthInch: '0.0000',
    noOfPart: '0',
    remarks: '',
  };
}

export default function MeasurementSheetModal({
  isOpen,
  onClose,
  sheetType,
  itemCode,
  initialData,
  readOnly = false,
  onApply,
}) {
  const componentRecords = useMemo(() => masterDataService.getRecords('components'), []);

  const [rows, setRows] = useState([createEmptyRow()]);
  const [wastagePercent, setWastagePercent] = useState('0.00');
  const [calcOn, setCalcOn] = useState('Sqft');
  const [linningWidthInch, setLinningWidthInch] = useState('44.00');
  const [rfAreaSqInch, setRfAreaSqInch] = useState('2418.0000');

  useEffect(() => {
    if (!isOpen || !sheetType || sheetType === 'none') return;

    const defaultWastage =
      sheetType === 'leather' ? '30.00' : sheetType === 'linning' ? '10.00' : '0.00';

    setRows(
      Array.isArray(initialData?.rows) && initialData.rows.length > 0
        ? initialData.rows
        : [createEmptyRow()]
    );
    setWastagePercent(initialData?.wastagePercent ?? defaultWastage);
    setCalcOn(initialData?.calcOn ?? 'Sqft');
    setLinningWidthInch(initialData?.linningWidthInch ?? '44.00');
    setRfAreaSqInch(initialData?.rfAreaSqInch ?? '2418.0000');
  }, [isOpen, sheetType, initialData]);

  const computed = useMemo(() => {
    const computedRows = rows.map((r) => {
      const l = Math.max(0, toNumber(r.lengthInch, 0));
      const w = Math.max(0, toNumber(r.widthInch, 0));
      const parts = Math.max(0, toNumber(r.noOfPart, 0));
      const area = round4(l * w * parts);
      return { ...r, area };
    });

    const totalParts = computedRows.reduce((sum, r) => sum + Math.max(0, toNumber(r.noOfPart, 0)), 0);
    const totalAreaSqIn = round4(computedRows.reduce((sum, r) => sum + r.area, 0));
    const wastagePct = Math.max(0, toNumber(wastagePercent, 0));
    const wastageArea = round4((totalAreaSqIn * wastagePct) / 100);
    const grossAreaSqIn = totalAreaSqIn + wastageArea;

    let finalQty = 0;
    let totalSqMtr = 0;

    if (sheetType === 'leather') {
      finalQty =
        calcOn === 'SqDcm'
          ? round4(grossAreaSqIn * 0.064516)
          : round4(grossAreaSqIn / 144);
    } else if (sheetType === 'linning') {
      totalSqMtr = round4(grossAreaSqIn / 1550.0031);
      const widthIn = Math.max(0.01, toNumber(linningWidthInch, 44));
      const widthMtr = widthIn * 0.0254;
      finalQty = round4((grossAreaSqIn / 1550.0031) / widthMtr);
    } else if (sheetType === 'reinforce') {
      const rfArea = Math.max(0.01, toNumber(rfAreaSqInch, 2418));
      finalQty = round4(grossAreaSqIn / rfArea);
    }

    return {
      computedRows,
      totalParts,
      totalAreaSqIn,
      wastageArea,
      totalSqMtr,
      finalQty,
    };
  }, [rows, wastagePercent, sheetType, calcOn, linningWidthInch, rfAreaSqInch]);

  if (!isOpen || !sheetType || sheetType === 'none') return null;

  const title =
    sheetType === 'leather'
      ? `Measurement Sheet of Leather (${itemCode})`
      : sheetType === 'linning'
      ? `Measurement Sheet of Linning (${itemCode})`
      : `Measurement Sheet of Reinforce (${itemCode})`;

  function updateRow(idx, field, val) {
    if (readOnly) return;
    if ((field === 'lengthInch' || field === 'widthInch' || field === 'noOfPart') && Number(val) < 0) {
      return;
    }
    setRows((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: val };
      return next;
    });
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="xl"
      footer={
        <>
          <div>
            {!readOnly && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setRows((p) => [...p, createEmptyRow()])}
              >
                <Plus size={14} /> <span>Add Row</span>
              </button>
            )}
          </div>
          <div className="modal-footer-actions">
            {!readOnly && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  onApply(computed.finalQty.toFixed(4), {
                    rows,
                    wastagePercent,
                    calcOn,
                    linningWidthInch,
                    rfAreaSqInch,
                  });
                  onClose();
                }}
              >
                OK
              </button>
            )}
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
          </div>
        </>
      }
    >
      <div className="data-table-scroll" style={{ border: '1px solid var(--border-color)', borderRadius: '6px' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Component Name</th>
              <th className="text-right">Length (In Inch)</th>
              <th className="text-right">Width (In Inch)</th>
              <th className="text-right">No. of Part</th>
              <th className="text-right">Area (In Sq. Inch)</th>
              <th>Remarks</th>
              {!readOnly && <th>Action</th>}
            </tr>
          </thead>
          <tbody>
            {computed.computedRows.map((row, idx) => (
              <tr key={idx}>
                <td style={{ minWidth: '180px' }}>
                  <input
                    list="erp-components-datalist"
                    className="input"
                    value={row.componentName}
                    disabled={readOnly}
                    placeholder="Select or type component..."
                    onChange={(e) => updateRow(idx, 'componentName', e.target.value)}
                  />
                </td>
                <td style={{ minWidth: '110px' }}>
                  <input
                    type="number"
                    step="0.0001"
                    min="0"
                    className="input text-right"
                    value={row.lengthInch}
                    disabled={readOnly}
                    onChange={(e) => updateRow(idx, 'lengthInch', e.target.value)}
                  />
                </td>
                <td style={{ minWidth: '110px' }}>
                  <input
                    type="number"
                    step="0.0001"
                    min="0"
                    className="input text-right"
                    value={row.widthInch}
                    disabled={readOnly}
                    onChange={(e) => updateRow(idx, 'widthInch', e.target.value)}
                  />
                </td>
                <td style={{ minWidth: '90px' }}>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    className="input text-right"
                    value={row.noOfPart}
                    disabled={readOnly}
                    onChange={(e) => updateRow(idx, 'noOfPart', e.target.value)}
                  />
                </td>
                <td className="text-right">
                  <strong>{row.area.toFixed(4)}</strong>
                </td>
                <td style={{ minWidth: '150px' }}>
                  <input
                    type="text"
                    className="input"
                    value={row.remarks}
                    disabled={readOnly}
                    onChange={(e) => updateRow(idx, 'remarks', e.target.value)}
                  />
                </td>
                {!readOnly && (
                  <td>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={rows.length <= 1}
                      onClick={() => setRows((p) => p.filter((_, i) => i !== idx))}
                      aria-label="Remove row"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <datalist id="erp-components-datalist">
        {componentRecords.map((c) => (
          <option key={c.componentName} value={c.componentName} />
        ))}
      </datalist>

      <div
        className="card"
        style={{
          marginTop: '14px',
          padding: '12px 14px',
          backgroundColor: 'var(--bg-subtle)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '12px',
          alignItems: 'end',
        }}
      >
        {sheetType === 'leather' && (
          <div>
            <label className="form-label">Leather Consumption Calculation On</label>
            <select
              className="select"
              value={calcOn}
              disabled={readOnly}
              onChange={(e) => setCalcOn(e.target.value)}
            >
              <option value="Sqft">Sqft</option>
              <option value="SqDcm">SqDcm</option>
            </select>
          </div>
        )}

        {sheetType === 'linning' && (
          <div>
            <label className="form-label">Width of Linning (In Inch)</label>
            <input
              type="number"
              step="0.01"
              className="input"
              value={linningWidthInch}
              disabled={readOnly}
              onChange={(e) => setLinningWidthInch(e.target.value)}
            />
          </div>
        )}

        {sheetType === 'reinforce' && (
          <div>
            <label className="form-label">RF Area Sqr Inch</label>
            <input
              type="number"
              step="0.0001"
              className="input"
              value={rfAreaSqInch}
              disabled={readOnly}
              onChange={(e) => setRfAreaSqInch(e.target.value)}
            />
          </div>
        )}

        <div>
          <label className="form-label">Total Parts / Area (Sq. In.)</label>
          <input
            type="text"
            className="input"
            readOnly
            disabled
            value={`${computed.totalParts}  |  ${computed.totalAreaSqIn.toFixed(4)}`}
          />
        </div>

        <div>
          <label className="form-label">Wastage% (Area: {computed.wastageArea.toFixed(4)})</label>
          <input
            type="number"
            step="0.01"
            min="0"
            className="input"
            value={wastagePercent}
            disabled={readOnly}
            onChange={(e) => setWastagePercent(e.target.value)}
          />
        </div>

        {sheetType === 'linning' && (
          <div>
            <label className="form-label">Total in Sqr Mtr.</label>
            <input
              type="text"
              className="input"
              readOnly
              disabled
              value={computed.totalSqMtr.toFixed(4)}
            />
          </div>
        )}

        <div>
          <label className="form-label">
            {sheetType === 'leather' ? `Total in ${calcOn}` : 'Total in Mtr.'}
          </label>
          <input
            type="text"
            className="input"
            readOnly
            disabled
            style={{ fontWeight: 700, color: 'var(--color-primary)' }}
            value={round2(computed.finalQty) === 0 ? computed.finalQty.toFixed(4) : computed.finalQty.toFixed(4)}
          />
        </div>
      </div>
    </Modal>
  );
}