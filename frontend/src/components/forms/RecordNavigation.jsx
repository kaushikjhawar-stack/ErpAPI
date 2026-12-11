import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function RecordNavigation({
  canPrev = false,
  canNext = false,
  onPrev,
  onNext,
}) {
  return (
    <div className="record-nav">
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={onPrev}
        disabled={!canPrev}
        aria-label="Previous record"
        title="Previous record"
      >
        <ChevronLeft size={16} />
      </button>
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={onNext}
        disabled={!canNext}
        aria-label="Next record"
        title="Next record"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}