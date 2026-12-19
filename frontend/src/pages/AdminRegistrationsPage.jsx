import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Download, Users, RotateCcw } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import EmptyState from '../components/EmptyState';
import {
  exportRegistrationsToCsv,
  formatDate,
  formatDateTime,
  getCategoryMeta,
} from '../utils/eventHelpers';

export default function AdminRegistrationsPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [registrations, setRegistrations] = useState([]);
  const [events, setEvents] = useState([]);
  const [eventId, setEventId] = useState(searchParams.get('event_id') || 'all');
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getAdminEvents()
      .then((data) => setEvents(data.events || []))
      .catch(() => {});
  }, []);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAdminRegistrations({
        event_id: eventId === 'all' ? '' : eventId,
        status,
        search: search.trim(),
      });
      setRegistrations(data.registrations || []);
    } catch (err) {
      showToast(err.message || 'Could not load registrations.', 'error');
    } finally {
      setLoading(false);
    }
  }, [eventId, status, search, showToast]);

  useEffect(() => {
    const timer = setTimeout(loadRegistrations, 180);
    return () => clearTimeout(timer);
  }, [loadRegistrations]);

  const handleEventChange = (value) => {
    setEventId(value);
    if (value === 'all') {
      searchParams.delete('event_id');
    } else {
      searchParams.set('event_id', value);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const handleReset = () => {
    setEventId('all');
    setStatus('all');
    setSearch('');
    setSearchParams({}, { replace: true });
  };

  const handleExport = () => {
    if (registrations.length === 0) {
      showToast('No registrations to export.', 'info');
      return;
    }
    exportRegistrationsToCsv(registrations);
    showToast(`Exported ${registrations.length} registrations to CSV.`, 'success');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Student Registrations</h1>
          <p className="page-subtitle">
            View, search, filter, and export participant lists across all campus events.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleExport}
          disabled={registrations.length === 0}
        >
          <Download size={15} />
          Export CSV
        </button>
      </div>

      <div className="filter-bar">
        <div className="filter-controls" style={{ gridTemplateColumns: 'minmax(0, 1.4fr) 230px 160px auto' }}>
          <div className="input-with-icon">
            <span className="input-icon"><Search size={16} /></span>
            <input
              type="search"
              className="input"
              placeholder="Search student name, email, or event title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select"
            value={eventId}
            onChange={(e) => handleEventChange(e.target.value)}
            aria-label="Filter by event"
          >
            <option value="all">All Events</option>
            {events.map((ev) => (
              <option key={ev.id} value={String(ev.id)}>
                {ev.title}
              </option>
            ))}
          </select>

          <select
            className="select"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="all">All Statuses</option>
            <option value="registered">Registered</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <button type="button" className="btn btn-secondary btn-sm" style={{ height: 40 }} onClick={handleReset}>
            <RotateCcw size={14} />
            Reset
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading-screen" style={{ minHeight: 240 }}>
          <div className="spinner" />
          <span>Loading participants...</span>
        </div>
      ) : registrations.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching registrations"
          description="Try clearing your filters or selecting another event."
          action={
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
              Clear Filters
            </button>
          }
        />
      ) : (
        <>
          <p className="text-muted" style={{ fontSize: '12.5px', marginBottom: 14 }}>
            Showing <strong style={{ color: 'var(--text-primary)' }} className="tabular">{registrations.length}</strong>{' '}
            {registrations.length === 1 ? 'record' : 'records'}
          </p>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Event</th>
                  <th>Category</th>
                  <th>Event Date</th>
                  <th>Registered On</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {registrations.map((reg) => {
                  const catMeta = getCategoryMeta(reg.event?.category);
                  return (
                    <tr key={reg.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{reg.student?.name}</div>
                        <div className="text-subtle" style={{ fontSize: 12 }}>
                          {reg.student?.email}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{reg.event?.title}</div>
                      </td>
                      <td>
                        <span
                          className="category-tag"
                          style={{
                            background: catMeta.bg,
                            color: catMeta.color,
                            borderColor: catMeta.border,
                          }}
                        >
                          {reg.event?.category}
                        </span>
                      </td>
                      <td className="tabular">{formatDate(reg.event?.event_date)}</td>
                      <td className="text-muted tabular" style={{ fontSize: 12.5 }}>
                        {formatDateTime(reg.registration_date)}
                      </td>
                      <td>
                        <span className={`badge ${reg.status === 'registered' ? 'badge-accent' : 'badge-muted'}`}>
                          {reg.status === 'registered' ? 'Registered' : 'Cancelled'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
