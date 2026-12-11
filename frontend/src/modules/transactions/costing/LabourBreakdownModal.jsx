import { useState, useMemo, useEffect } from 'react';
import Modal from '../../../components/common/Modal';
import FormField from '../../../components/forms/FormField';
import FormSection from '../../../components/forms/FormSection';
import { toNumber, round2 } from '../../../services/costingCalculator';
import { DEFAULT_LABOUR_BREAKDOWN } from '../../../services/costingService';

const OTHER_OPERATION_FIELDS = [
  ['clickingRate', 'Clicking Rate/Pcs'],
  ['linningCuttingRate', 'Linning Cutting Rate/Pcs'],
  ['stichingRate', 'Stitching Rate/Pcs'],
  ['finishingRate', 'Finishing Rate/Pcs'],
  ['designRate', 'Design Rate'],
  ['strapMakingRate', 'Strap Making Rate/Pcs'],
  ['rivingEyeletingRate', 'Riving & Eyeleting Rate/Pcs'],
  ['embroideryRate', 'Embroidery Rate/Pcs'],
  ['adhesiveSprayRate', 'Adhesive Spray Rate/Pcs'],
  ['reinforceCuttingRate', 'Reinforce Cutting Rate/Pcs'],
  ['cleaningRate', 'Cleaning Rate/Pcs'],
  ['stuffingRate', 'Stuffing Rate/Pcs'],
  ['frontPartRate', 'Front Part Rate / Pcs'],
  ['backPartRate', 'Back Part Rate / Pcs'],
  ['gussetSetPartRate', 'Gusset Set Part Rate / Pcs'],
  ['gripHandleRate', 'Grip Handle Rate / Pcs'],
  ['assemblingRate', 'Assembling Rate / Pcs'],
  ['beluMakingRate', 'Belu Making Rate / Pcs'],
  ['pouchMakingRate', 'Pouch Making Rate / Pcs'],
  ['laserCuttingRate', 'Laser Cutting Rate / Pcs'],
  ['printingRate', 'Printing Rate / pcs'],
  ['liningMakingRate', 'Lining Making Rate / Pcs'],
  ['packagingRate', 'Packaging Rate / Pcs'],
  ['fittingLastingRate', 'Fitting-Lasting Rate / Pcs'],
  ['pastingRate', 'Pasting Rate / Pcs'],
  ['sprayFinishRate', 'Spray-Finish Rate / Pcs'],
  ['gulchiKhurpaRate', 'Gulchi-Khurpa Rate / Pcs'],
  ['edgeInkingRate', 'Edge-Inking Rate / Pcs'],
  ['washingRate', 'Washing Rate / Pcs'],
  ['dryingRate', 'Drying Rate / Pcs'],
  ['rotoRate', 'ROTO Rate / Pcs'],
  ['tagMakingRate', 'Tag Making Rate / Pcs'],
  ['flapSetRate', 'Flap Set Rate / Pcs'],
  ['frontLiningRate', 'Front Lining Rate / Pcs'],
  ['backLiningRate', 'Back Lining Rate / Pcs'],
  ['finalCuttingRate', 'Final Cutting Rate / Pcs'],
  ['countingRate', 'Counting Rate / Pcs'],
  ['tallaMakingRate', 'Talla Making Rate / Pcs'],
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
  ['cuffBindingRate', 'Cuff Binding Stitching Rate / Pcs'],
  ['dippingRate', 'Dipping Rate / Pcs'],
  ['buttonFittingRate', 'Button Fitting Rate / Pcs'],
  ['qualityControlRate', 'Quality Control Rate / Pcs'],
];

export default function LabourBreakdownModal({
  isOpen,
  onClose,
  value,
  styleRecord,
  readOnly = false,
  onApply,
}) {
  const [draft, setDraft] = useState({ ...DEFAULT_LABOUR_BREAKDOWN, ...value });
  const [isOtherOpen, setIsOtherOpen] = useState(false);
  const [otherDraft, setOtherDraft] = useState({});

  useEffect(() => {
    if (isOpen) {
      setDraft({ ...DEFAULT_LABOUR_BREAKDOWN, ...value });
    }
  }, [isOpen, value]);

  const totalLabour = useMemo(() => {
    return round2(
      toNumber(draft.cuttingCharges) +
        toNumber(draft.skivingCharges) +
        toNumber(draft.splittingCharges) +
        toNumber(draft.fabricationCharges) +
        toNumber(draft.embossingCharges) +
        toNumber(draft.otherCharges) +
        toNumber(draft.extraCharges) +
        toNumber(draft.miscCharges)
    );
  }, [draft]);

  const totalOtherCharges = useMemo(() => {
    return round2(
      OTHER_OPERATION_FIELDS.reduce(
        (sum, [key]) => sum + Math.max(0, toNumber(otherDraft[key], 0)),
        0
      )
    );
  }, [otherDraft]);

  function handleGetFromStyle() {
    if (!styleRecord) return;
    const nextOps = {};
    OTHER_OPERATION_FIELDS.forEach(([key]) => {
      nextOps[key] = styleRecord[key] ?? '0.00';
    });

    const otherSum = round2(
      OTHER_OPERATION_FIELDS.reduce((sum, [key]) => sum + Math.max(0, toNumber(nextOps[key], 0)), 0)
    );

    setDraft((prev) => ({
      ...prev,
      cuttingCharges: styleRecord.cuttingRatePerPcs || styleRecord.cuttingRatePerPart || '0.00',
      skivingCharges: styleRecord.skivingRate || '0.00',
      splittingCharges: styleRecord.splittingRate || '0.00',
      fabricationCharges:
        styleRecord.fabricationRateInternal || styleRecord.fabricationRateExternal || '0.00',
      embossingCharges: styleRecord.embossingRate || '0.00',
      otherCharges: String(otherSum.toFixed(2)),
      otherOperationRates: nextOps,
    }));
  }

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Labour Charges"
        size="lg"
        footer={
          <>
            <div>
              {!readOnly && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={!styleRecord}
                  onClick={handleGetFromStyle}
                  title={styleRecord ? 'Pull rates from selected Style' : 'Select a Style first'}
                >
                  Get Data From Style
                </button>
              )}
            </div>
            <div className="modal-footer-actions">
              <strong style={{ marginRight: '8px' }}>Total: ₹{totalLabour.toFixed(2)}</strong>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              {!readOnly && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    onApply(totalLabour, draft);
                    onClose();
                  }}
                >
                  OK
                </button>
              )}
            </div>
          </>
        }
      >
        <FormSection title="Operation Charges" columns={3}>
          <FormField
            id="lb-cut"
            label="Cutting Charges"
            type="number"
            value={draft.cuttingCharges}
            onChange={(v) => setDraft((p) => ({ ...p, cuttingCharges: v }))}
            disabled={readOnly}
            size="compact"
          />
          <FormField
            id="lb-skiv"
            label="Skiving Charges"
            type="number"
            value={draft.skivingCharges}
            onChange={(v) => setDraft((p) => ({ ...p, skivingCharges: v }))}
            disabled={readOnly}
            size="compact"
          />
          <FormField
            id="lb-split"
            label="Splitting Charges"
            type="number"
            value={draft.splittingCharges}
            onChange={(v) => setDraft((p) => ({ ...p, splittingCharges: v }))}
            disabled={readOnly}
            size="compact"
          />
          <FormField
            id="lb-fab"
            label="Fabrication Charges"
            type="number"
            value={draft.fabricationCharges}
            onChange={(v) => setDraft((p) => ({ ...p, fabricationCharges: v }))}
            disabled={readOnly}
            size="compact"
          />
          <FormField
            id="lb-emb"
            label="Embossing Charges"
            type="number"
            value={draft.embossingCharges}
            onChange={(v) => setDraft((p) => ({ ...p, embossingCharges: v }))}
            disabled={readOnly}
            size="compact"
          />
          <div className="form-field">
            <label className="form-label" htmlFor="lb-other">
              Other Charges
            </label>
            <div className="lookup-input-row">
              <input
                id="lb-other"
                type="number"
                step="any"
                className="input input-compact"
                value={draft.otherCharges}
                onChange={(e) => setDraft((p) => ({ ...p, otherCharges: e.target.value }))}
                disabled={readOnly}
              />
              <button
                type="button"
                className="btn btn-secondary lookup-btn"
                onClick={() => {
                  setOtherDraft(draft.otherOperationRates || {});
                  setIsOtherOpen(true);
                }}
                aria-label="Open Labour Other Charges"
              >
                ...
              </button>
            </div>
          </div>
          <FormField
            id="lb-extra"
            label="Extra Charges"
            type="number"
            value={draft.extraCharges}
            onChange={(v) => setDraft((p) => ({ ...p, extraCharges: v }))}
            disabled={readOnly}
            size="compact"
          />
          <FormField
            id="lb-misc"
            label="Misc Charges"
            type="number"
            value={draft.miscCharges}
            onChange={(v) => setDraft((p) => ({ ...p, miscCharges: v }))}
            disabled={readOnly}
            size="compact"
          />
        </FormSection>

        <FormSection title="Specifications" columns={2}>
          <FormField
            id="lb-cut-sp"
            label="Cutting Specification"
            value={draft.cuttingSpec}
            onChange={(v) => setDraft((p) => ({ ...p, cuttingSpec: v }))}
            disabled={readOnly}
          />
          <FormField
            id="lb-skiv-sp"
            label="Skiving Specification"
            value={draft.skivingSpec}
            onChange={(v) => setDraft((p) => ({ ...p, skivingSpec: v }))}
            disabled={readOnly}
          />
          <FormField
            id="lb-split-sp"
            label="Splitting Specification"
            value={draft.splittingSpec}
            onChange={(v) => setDraft((p) => ({ ...p, splittingSpec: v }))}
            disabled={readOnly}
          />
          <FormField
            id="lb-emb-sp"
            label="Embossing Specification"
            value={draft.embossingSpec}
            onChange={(v) => setDraft((p) => ({ ...p, embossingSpec: v }))}
            disabled={readOnly}
          />
          <FormField
            id="lb-fab-sp"
            label="Fabricating Specification"
            value={draft.fabricationSpec}
            onChange={(v) => setDraft((p) => ({ ...p, fabricationSpec: v }))}
            disabled={readOnly}
          />
          <FormField
            id="lb-other-sp"
            label="Other Chrg Specification"
            value={draft.otherSpec}
            onChange={(v) => setDraft((p) => ({ ...p, otherSpec: v }))}
            disabled={readOnly}
          />
          <FormField
            id="lb-extra-sp"
            label="Extra Chrg Specification"
            value={draft.extraSpec}
            onChange={(v) => setDraft((p) => ({ ...p, extraSpec: v }))}
            disabled={readOnly}
          />
          <FormField
            id="lb-misc-sp"
            label="Misc Chrg Specification"
            value={draft.miscSpec}
            onChange={(v) => setDraft((p) => ({ ...p, miscSpec: v }))}
            disabled={readOnly}
          />
        </FormSection>
      </Modal>

      <Modal
        isOpen={isOtherOpen}
        onClose={() => setIsOtherOpen(false)}
        title="Labour Other Charges"
        size="xl"
        footer={
          <>
            <strong>Total Other Charges: ₹{totalOtherCharges.toFixed(2)}</strong>
            <div className="modal-footer-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setIsOtherOpen(false)}
              >
                Cancel
              </button>
              {!readOnly && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setDraft((p) => ({
                      ...p,
                      otherCharges: totalOtherCharges.toFixed(2),
                      otherOperationRates: otherDraft,
                    }));
                    setIsOtherOpen(false);
                  }}
                >
                  OK
                </button>
              )}
            </div>
          </>
        }
      >
        <div className="form-grid form-grid-3">
          {OTHER_OPERATION_FIELDS.map(([key, label]) => (
            <FormField
              key={key}
              id={`other-op-${key}`}
              label={label}
              type="number"
              value={otherDraft[key] ?? '0.00'}
              onChange={(val) => setOtherDraft((p) => ({ ...p, [key]: val }))}
              disabled={readOnly}
              size="compact"
            />
          ))}
        </div>
      </Modal>
    </>
  );
}