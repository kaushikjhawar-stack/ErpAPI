import { Inbox } from 'lucide-react';

export default function DataTable({
  columns = [],
  rows = [],
  rowKey,
  selectedKey,
  onSelectRow,
  onDoubleClickRow,
  emptyMessage = 'No records found. Click Add to create your first record.',
}) {
  return (
    <div className="data-table-container card">
      <div className="data-table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  style={col.width ? { minWidth: col.width } : undefined}
                  className={col.align === 'right' ? 'text-right' : ''}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="data-table-empty-cell">
                  <div className="data-table-empty">
                    <Inbox size={28} />
                    <span>{emptyMessage}</span>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const keyVal = row[rowKey];
                const isSelected =
                  selectedKey !== null &&
                  selectedKey !== undefined &&
                  String(keyVal) === String(selectedKey);

                return (
                  <tr
                    key={keyVal}
                    className={isSelected ? 'data-table-row-selected' : ''}
                    onClick={() => onSelectRow?.(row)}
                    onDoubleClick={() => onDoubleClickRow?.(row)}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={col.align === 'right' ? 'text-right' : ''}
                      >
                        {col.render ? col.render(row[col.key], row) : row[col.key] ?? ''}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="data-table-footer">
        <span>
          {rows.length} {rows.length === 1 ? 'Record' : 'Records'}
        </span>
      </div>
    </div>
  );
}