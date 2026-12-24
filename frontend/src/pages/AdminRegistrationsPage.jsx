import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Download, Users, RotateCcw } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import EmptyState from '../components/EmptyState';
import { formatDate, formatDateTime, getCategoryMeta } from '../utils/eventHelpers';

export default function AdminRegistrationsPage() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [registrations, setRegistrations] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [events, setEvents] = useState([]);
  const [clubId, setClubId] = useState(searchParams.get('club_id') || 'all');
  const [eventId, setEventId] = useState(searchParams.get('event_id') || 'all');
  const [status, setStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getAdminClubs(), api.getAdminEvents()])
      .then(([clubRes, evRes]) => {
        setClubs(clubRes.clubs || []);
        setEvents(evRes.events || []);
      })
      .catch((err) => showToast(err.message || 'Could not load filter options.', 'error'));
  }, []);

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAdminRegistrations({
        club_id: clubId === 'all' ? '' : clubId,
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
  }, [clubId, eventId, status, search, showToast]);

  useEffect(() => {
    const timer = setTimeout(loadRegistrations, 180);
    return () => clearTimeout(timer);
  }, [loadRegistrations]);

  const handleReset = () => {
    setClubId('all');
    setEventId('all');
    setStatus('all');
    setSearch('');
    setSearchParams({}, { replace: true });
  };

  const handleExport = async () => {
    try {
      await api.exportAllRegistrationsCsv({
        club_id: clubId === 'all' ? '' : clubId,
        event_id: eventId === 'all' ? '' : eventId,
        status,
        search: search.trim(),
      });
      showToast('Exported college-wide registrations to CSV.', 'success');
    } catch (err) {
      showToast(err.message || 'CSV export failed.', 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">All Registrations</h1>
          <p className="page-subtitle">
            Monitor and export student participation across every club and event.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleExport}
          disabled={registrations.length === 0}
        >
          <Download size={15} /> Export CSV
        </button>
      </div>

      <div className="filter-bar">
        <div className="filter-controls-5">
          <div className="input-with-icon">
            <span className="input-icon"><Search size={16} /></span>
            <input
              type="search"
              className="input"
              placeholder="Search student name, email, or event..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select className="select" value={clubId} onChange={(e) => setClubId(e.target.value)}>
            <option value="all">All Clubs</option>
            {clubs.map((c) => (
              <option key={c.id} value={String(c.id)}>{c.club_name}</option>
            ))}
          </select>

          <select className="select" value={eventId} onChange={(e) => setEventId(e.target.value)}>
            <option value="all">All Events</option>
            {events.map((ev) => (
              <option key={ev.id} value={String(ev.id)}>{ev.title}</option>
            ))}
          </select>

          <select className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">All Statuses</option>
            <option value="registered">Registered</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <button type="button" className="btn btn-secondary btn-sm" style={{ height: 40 }} onClick={handleReset}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading-screen" style={{ minHeight: 240 }}>
          <div className="spinner" />
          <span>Loading registrations...</span>
        </div>
      ) : registrations.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching registrations"
          description="Try clearing your filters or selecting another club/event."
        />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Club</th>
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
                      <div className="text-subtle" style={{ fontSize: 12 }}>{reg.student?.email}</div>
                    </td>
                    <td className="text-accent" style={{ fontSize: 12.5, fontWeight: 500 }}>
                      {reg.event?.club_name || reg.event?.organizer}
                    </td>
                    <td style={{ fontWeight: 500 }}>{reg.event?.title}</td>
                    <td>
                      <span className="category-tag" style={{ background: catMeta.bg, color: catMeta.color, borderColor: catMeta.border }}>
                        {reg.event?.category}
                      </span>
                    </td>
                    <td className="tabular">{formatDate(reg.event?.event_date)}</td>
                    <td className="text-muted tabular" style={{ fontSize: 12.5 }}>{formatDateTime(reg.registration_date)}</td>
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
      )}
    </div>
  );
}
