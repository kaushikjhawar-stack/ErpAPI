export default function SidebarResizeHandle({ onMouseDown, isResizing }) {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize sidebar"
      className={`sidebar-resize-handle ${isResizing ? 'sidebar-resize-handle-active' : ''}`}
      onMouseDown={onMouseDown}
    />
  );
}