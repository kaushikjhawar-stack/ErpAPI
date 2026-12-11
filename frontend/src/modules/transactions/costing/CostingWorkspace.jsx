
import { useState } from 'react';
import CostingRegister from './CostingRegister';
import CostingSheetForm from './CostingSheetForm';

export default function CostingWorkspace({ parentPath }) {
  const [viewMode, setViewMode] = useState('register');
  const [editingId, setEditingId] = useState(null);

  const getRecordId = (record) =>
    record?.costing_id ?? record?.id ?? null;

  function handleOpenAdd() {
    setEditingId(null);
    setViewMode('form');
  }

  function handleOpenEdit(record) {
    const id = getRecordId(record);

    if (!id) {
      alert('Costing record ID not found.');
      return;
    }

    setEditingId(id);
    setViewMode('form');
  }

  function handleBack() {
    setEditingId(null);
    setViewMode('register');
  }

  function handleSaved(saved) {
    const id = getRecordId(saved);

    if (id) {
      setEditingId(id);
    }

    setViewMode('register');
  }

  return (
    <>
      {viewMode === 'form' ? (
        <CostingSheetForm
          editingId={editingId}
          onBack={handleBack}
          onSaved={handleSaved}
        />
      ) : (
        <CostingRegister
          parentPath={parentPath}
          onAdd={handleOpenAdd}
          onEdit={handleOpenEdit}
        />
      )}
    </>
  );
}
