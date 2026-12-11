import { Plus, Pencil, Trash2, Printer, Copy, Filter, X } from 'lucide-react';

export default function ActionToolbar({
  actions = ['add', 'edit', 'delete', 'print', 'close'],
  hasSelection = false,
  isFilterOpen = false,
  onAdd,
  onEdit,
  onDelete,
  onPrint,
  onCopy,
  onToggleFilter,
  onClose,
}) {
  return (
    <div className="action-toolbar no-print">
      <div className="action-toolbar-left">
        {actions.includes('add') && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onAdd}>
            <Plus size={15} />
            <span>Add</span>
          </button>
        )}

        {actions.includes('edit') && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onEdit}
            disabled={!hasSelection}
          >
            <Pencil size={15} />
            <span>Edit</span>
          </button>
        )}

        {actions.includes('delete') && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onDelete}
            disabled={!hasSelection}
          >
            <Trash2 size={15} />
            <span>Delete</span>
          </button>
        )}

        {actions.includes('print') && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={onPrint}>
            <Printer size={15} />
            <span>Print</span>
          </button>
        )}

        {actions.includes('copy') && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onCopy}
            disabled={!hasSelection}
          >
            <Copy size={15} />
            <span>Copy</span>
          </button>
        )}

        {actions.includes('filter') && (
          <button
            type="button"
            className={`btn btn-sm ${isFilterOpen ? 'btn-primary' : 'btn-secondary'}`}
            onClick={onToggleFilter}
          >
            <Filter size={15} />
            <span>Filter</span>
          </button>
        )}
      </div>

      {actions.includes('close') && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
          <X size={15} />
          <span>Close</span>
        </button>
      )}
    </div>
  );
}