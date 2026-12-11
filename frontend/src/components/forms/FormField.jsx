export default function FormField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  options = [],
  placeholder = '',
  disabled = false,
  required = false,
  error = '',
  step = 'any',
  rows = 3,
  size = 'full', // 'compact' | 'medium' | 'full'
  colSpan, // 2 | 'full'
}) {
  const spanClass =
    colSpan === 'full' ? 'form-col-span-full' : colSpan === 2 ? 'form-col-span-2' : '';
  const sizeClass =
    size === 'compact' ? 'input-compact' : size === 'medium' ? 'input-medium' : '';

  if (type === 'checkbox') {
    return (
      <div className={`form-field form-field-checkbox ${spanClass}`.trim()}>
        <label className="checkbox-label" htmlFor={id}>
          <input
            id={id}
            type="checkbox"
            checked={Boolean(value)}
            onChange={(e) => onChange(e.target.checked)}
            disabled={disabled}
          />
          <span>{label}</span>
        </label>
        {error && <p className="form-error">{error}</p>}
      </div>
    );
  }

  return (
    <div className={`form-field ${spanClass}`.trim()}>
      {label && (
        <label className="form-label" htmlFor={id}>
          {label}
          {required && <span className="form-required"> *</span>}
        </label>
      )}

      {type === 'select' ? (
        <select
          id={id}
          className={`select ${sizeClass} ${error ? 'input-error' : ''}`.trim()}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
        >
          <option value="">{placeholder || 'Select...'}</option>
          {options.map((opt) => {
            const optVal = typeof opt === 'object' ? opt.value : opt;
            const optLabel = typeof opt === 'object' ? opt.label : opt;
            return (
              <option key={optVal} value={optVal}>
                {optLabel}
              </option>
            );
          })}
        </select>
      ) : type === 'textarea' ? (
        <textarea
          id={id}
          className={`textarea ${error ? 'input-error' : ''}`.trim()}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          rows={rows}
        />
      ) : (
        <input
          id={id}
          type={type}
          step={type === 'number' ? step : undefined}
          className={`input ${sizeClass} ${error ? 'input-error' : ''}`.trim()}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
        />
      )}

      {error && <p className="form-error">{error}</p>}
    </div>
  );
}