export default function FormSection({ title, columns = 2, children }) {
  return (
    <section className="form-section">
      {title && <h3 className="form-section-title">{title}</h3>}
      <div className={`form-grid form-grid-${columns}`}>{children}</div>
    </section>
  );
}