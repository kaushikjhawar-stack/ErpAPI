import { Filter, RotateCcw } from 'lucide-react';

export default function FilterBar({ isOpen, onApply, onClear, children }) {
  if (!isOpen) return null;

  function handleSubmit(event) {
    event.preventDefault();
    onApply();
  }

  return (
    <form className="filter-bar card no-print" onSubmit={handleSubmit}>
      <div className="filter-bar-fields">{children}</div>
      <div className="filter-bar-actions">
        <button type="submit" className="btn btn-primary btn-sm">
          <Filter size={14} />
          <span>Filter</span>
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onClear}>
          <RotateCcw size={14} />
          <span>Clear</span>
        </button>
      </div>
    </form>
  );
}