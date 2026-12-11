import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';

export default function ConfirmationDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm Delete',
  message,
  confirmLabel = 'Delete',
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <div />
          <div className="modal-footer-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger" onClick={onConfirm}>
              {confirmLabel}
            </button>
          </div>
        </>
      }
    >
      <div className="confirm-body">
        <div className="confirm-icon">
          <AlertTriangle size={20} />
        </div>
        <p className="confirm-message">{message}</p>
      </div>
    </Modal>
  );
}