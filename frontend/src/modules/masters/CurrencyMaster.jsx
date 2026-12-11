
import { useCallback, useEffect, useMemo, useState } from 'react';
import * as masterDataService from '../../services/masterDataService';

const EMPTY = {
  currency: '',
  conversionRate: '0',
};

export default function CurrencyMaster() {
    console.log('NEW CURRENCY MASTER COMPONENT LOADED');
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(false);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // ============================================
  // LOAD CURRENCIES FROM SQL SERVER
  // ============================================

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const rows = await masterDataService.getRecords('currency');

      if (!Array.isArray(rows)) {
        throw new Error('Invalid currency records received from server.');
      }

      setRecords(rows);
    } catch (err) {
      setRecords([]);
      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to load currencies.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  // ============================================
  // SEARCH
  // ============================================

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return records;

    return records.filter((row) =>
      [
        row.currency,
        row.conversionRate,
      ].some((value) =>
        String(value ?? '').toLowerCase().includes(query)
      )
    );
  }, [records, search]);

  // ============================================
  // FORM HANDLING
  // ============================================

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function resetForm() {
    setForm({ ...EMPTY });
    setEditing(false);
    setError('');
  }

  function startEdit(row) {
    setForm({
      currencyId: row.currencyId,
      currency: row.currency ?? '',
      conversionRate: String(row.conversionRate ?? '0'),
    });

    setEditing(true);
    setError('');
    setMessage('');

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  }

  // ============================================
  // ADD / UPDATE CURRENCY
  // ============================================

  async function handleSubmit(event) {
    event.preventDefault();

    setError('');
    setMessage('');

    const currency = String(form.currency ?? '').trim();
    const conversionRate = Number(form.conversionRate);

    if (!currency) {
      setError('Please enter a currency.');
      return;
    }

    if (
      form.conversionRate === '' ||
      !Number.isFinite(conversionRate) ||
      conversionRate < 0
    ) {
      setError('Please enter a valid non-negative conversion rate.');
      return;
    }

    if (editing && !form.currencyId) {
      setError('Currency database ID is missing. Reload the records.');
      return;
    }

    const payload = {
      ...form,
      currency,
      conversionRate: String(conversionRate),
    };

    setSaving(true);

    try {
      if (editing) {
        await masterDataService.updateRecord(
          'currency',
          'currency',
          form.currency,
          payload
        );

        setMessage('Currency updated successfully.');
      } else {
        await masterDataService.addRecord(
          'currency',
          'currency',
          payload
        );

        setMessage('Currency saved successfully.');
      }

      setForm({ ...EMPTY });
      setEditing(false);

      await loadRecords();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to save currency.'
      );
    } finally {
      setSaving(false);
    }
  }

  // ============================================
  // DEACTIVATE CURRENCY
  // ============================================

  async function handleDelete(row) {
    if (!row.currencyId) {
      setError('Currency database ID is missing.');
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to deactivate "${row.currency}"?`
    );

    if (!confirmed) return;

    setError('');
    setMessage('');
    setDeletingId(row.currencyId);

    try {
      await masterDataService.deleteRecord(
        'currency',
        'currency',
        row.currency,
        row.currencyId
      );

      setMessage(`${row.currency} deactivated successfully.`);

      if (editing && form.currencyId === row.currencyId) {
        setForm({ ...EMPTY });
        setEditing(false);
      }

      await loadRecords();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Unable to deactivate currency.'
      );
    } finally {
      setDeletingId(null);
    }
  }

  // ============================================
  // STYLES
  // ============================================

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

  const buttonClass =
    'rounded-lg px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50';

  // ============================================
  // UI
  // ============================================

  return (
    <div className="space-y-6 p-4 md:p-6">

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Currency Master
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage currency and conversion rates stored in SQL Server.
          </p>
        </div>

        <button
          type="button"
          onClick={loadRecords}
          disabled={loading}
          className={`${buttonClass} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* ALERTS */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {message && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
        >
          {message}
        </div>
      )}

      {/* FORM */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:p-6"
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-800">
            {editing ? 'Edit Currency' : 'Add Currency'}
          </h2>

          {editing && (
            <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700">
              Editing
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

          {/* CURRENCY */}
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              Currency *
            </span>

            <input
              className={inputClass}
              name="currency"
              type="text"
              value={form.currency}
              onChange={updateField}
              placeholder="e.g. INR, USD, EUR"
              maxLength={80}
              required
            />
          </label>

          {/* CONVERSION RATE */}
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">
              Conversion Rate (in Rs.) *
            </span>

            <input
              className={inputClass}
              name="conversionRate"
              type="number"
              min="0"
              step="0.000001"
              value={form.conversionRate}
              onChange={updateField}
              placeholder="Enter conversion rate"
              required
            />
          </label>

        </div>

        {/* BUTTONS */}
        <div className="mt-5 flex flex-wrap gap-2">

          <button
            disabled={saving}
            className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
            type="submit"
          >
            {saving
              ? 'Saving...'
              : editing
                ? 'Update Currency'
                : 'Save Currency'}
          </button>

          <button
            type="button"
            onClick={resetForm}
            disabled={saving}
            className={`${buttonClass} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}
          >
            Clear
          </button>

        </div>
      </form>

      {/* CURRENCY TABLE */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
          <h2 className="text-lg font-semibold text-slate-800">
            Currency Records

            <span className="ml-2 text-sm font-normal text-slate-500">
              ({filtered.length})
            </span>
          </h2>

          <input
            className={`${inputClass} max-w-xs`}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search currencies..."
          />
        </div>

        {loading ? (
          <p className="p-6 text-sm text-slate-500">
            Loading currencies from SQL Server...
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">

              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">
                    Currency
                  </th>

                  <th className="px-4 py-3 text-left font-semibold text-slate-600">
                    Conversion Rate (in Rs.)
                  </th>

                  <th className="px-4 py-3 text-right font-semibold text-slate-600">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={3}
                      className="px-4 py-8 text-center text-slate-500"
                    >
                      {search
                        ? 'No matching currencies found.'
                        : 'No currency records found in SQL Server.'}
                    </td>
                  </tr>
                ) : (
                  filtered.map((row) => (
                    <tr
                      key={row.currencyId}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {row.currency}
                      </td>

                      <td className="px-4 py-3 text-slate-700">
                        {Number(row.conversionRate).toFixed(2)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-right">

                        <button
                          type="button"
                          onClick={() => startEdit(row)}
                          disabled={deletingId === row.currencyId}
                          className="mr-3 font-medium text-blue-600 hover:underline"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(row)}
                          disabled={deletingId === row.currencyId}
                          className="font-medium text-red-600 hover:underline disabled:opacity-50"
                        >
                          {deletingId === row.currencyId
                            ? 'Deleting...'
                            : 'Deactivate'}
                        </button>

                      </td>
                    </tr>
                  ))
                )}

              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
          Showing {filtered.length} of {records.length} currency records
        </div>

      </section>
    </div>
  );
}
