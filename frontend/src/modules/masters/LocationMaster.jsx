import { useCallback, useEffect, useMemo, useState } from 'react';
import * as masterDataService from '../../services/masterDataService';

const EMPTY = { locationCode: '', locationName: '', address: '' };

export default function LocationMaster() {
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(false);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const rows = await masterDataService.getRecords('location');
      setRecords(Array.isArray(rows) ? rows : []);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to load records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadRecords(); }, [loadRecords]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return records.filter(row => [row.locationCode, row.locationName, row.address].some(value => String(value ?? '').toLowerCase().includes(q)));
  }, [records, search]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm(current => ({ ...current, [name]: value }));
  }

  function resetForm() {
    setForm(EMPTY);
    setEditing(false);
    setError('');
  }

  function startEdit(row) {
    setForm({ locationId: row.locationId, locationCode: row.locationCode, locationName: row.locationName, address: row.address });
    setEditing(true);
    setError('');
    setMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);
    try {
      if (editing) {
        await masterDataService.updateRecord('location', 'locationCode', form.form.locationCode, form);
        setMessage('Record updated successfully.');
      } else {
        await masterDataService.addRecord('location', 'locationCode', form);
        setMessage('Record saved successfully.');
      }
      resetForm();
      await loadRecords();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to save record.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(row) {
    const label = row.locationCode;
    if (!window.confirm(`Deactivate ${label}?`)) return;
    setError('');
    setMessage('');
    try {
      await masterDataService.deleteRecord('location', 'locationCode', row.row.locationCode, row.locationId);
      setMessage('Record deactivated successfully.');
      await loadRecords();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to deactivate record.');
    }
  }

  const inputClass = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
  const buttonClass = "rounded-lg px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Location</h1>
          <p className="mt-1 text-sm text-slate-500">Manage records stored in SQL Server.</p>
        </div>
        <button type="button" onClick={loadRecords} className={`${buttonClass} border border-slate-300 bg-white text-slate-700`}>Refresh</button>
      </div>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {message && <div role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">{message}</div>}

      <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">{editing ? 'Edit Location' : 'Add Location'}</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="block"><span className="mb-1 block text-sm font-medium text-slate-700">Location Code *</span><input className={inputClass} name="locationCode" type="text" value={form.locationCode} onChange={updateField} placeholder="" required /></label><label className="block"><span className="mb-1 block text-sm font-medium text-slate-700">Location Name *</span><input className={inputClass} name="locationName" type="text" value={form.locationName} onChange={updateField} placeholder="" required /></label><label className="block"><span className="mb-1 block text-sm font-medium text-slate-700">Address</span><input className={inputClass} name="address" type="text" value={form.address} onChange={updateField} placeholder=""  /></label>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button disabled={saving} className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`} type="submit">{saving ? 'Saving...' : editing ? 'Update' : 'Save'}</button>
          <button type="button" onClick={resetForm} className={`${buttonClass} border border-slate-300 bg-white text-slate-700`}>Clear</button>
        </div>
      </form>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
          <h2 className="text-lg font-semibold text-slate-800">Location Records <span className="text-sm font-normal text-slate-500">({filtered.length})</span></h2>
          <input className={`${inputClass} max-w-xs`} value={search} onChange={e => setSearch(e.target.value)} placeholder="Search records..." />
        </div>
        {loading ? <p className="p-6 text-sm text-slate-500">Loading records...</p> :
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50"><tr><th className="px-4 py-3 text-left font-semibold text-slate-600">Code</th><th className="px-4 py-3 text-left font-semibold text-slate-600">Location Name</th><th className="px-4 py-3 text-left font-semibold text-slate-600">Address</th><th className="px-4 py-3 text-right font-semibold text-slate-600">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? <tr><td colSpan="5" className="px-4 py-8 text-center text-slate-500">No records found.</td></tr> :
                  filtered.map(row => <tr key={row.locationId} className="hover:bg-slate-50"><td className="px-4 py-3">{row.locationCode}</td><td className="px-4 py-3">{row.locationName}</td><td className="px-4 py-3">{row.address}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button type="button" onClick={() => startEdit(row)} className="mr-3 font-medium text-blue-600 hover:underline">Edit</button>
                      <button type="button" onClick={() => handleDelete(row)} className="font-medium text-red-600 hover:underline">Delete</button>
                    </td>
                  </tr>)}
              </tbody>
            </table>
          </div>}
      </section>
    </div>
  );
}
