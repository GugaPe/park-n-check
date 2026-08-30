import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useParams, Navigate, useLocation } from 'react-router-dom';
import axios from 'axios';

const response = await axios.get(
    `${API_URL}/api/items/?location=${location}`
);

const LOCATIONS = [
  { slug: 'south', label: 'South' },
  { slug: 'north', label: 'North' },
  { slug: 'ckto', label: 'CKTO' },
  { slug: 'hkmc', label: 'HKMC' },
  { slug: 'rc', label: 'Red Cedar' },
  { slug: 'wigen', label: 'Wigen' },
  { slug: 'jtc', label: 'JTC' },
  { slug: 'mccalmont', label: 'McCalmont' },
  { slug: 'af', label: 'AF' },
  { slug: 'fh', label: 'FH' },
];

// Max spots per site: regular and trailer capacity.
const CAPACITY = {
  hkmc: { regular: 11, trailer: 2 },
  north: { regular: 11, trailer: 1 },
  ckto: { regular: 13, trailer: 2 },
  south: { regular: 12, trailer: 1 },
  fh: { regular: 8, trailer: 2 },
  wigen: { regular: 4, trailer: 1 },
  af: { regular: 6, trailer: 1 },
  jtc: { regular: 7, trailer: 1 },
  rc: { regular: 5, trailer: 1 },
  mccalmont: { regular: 7, trailer: 1 },
};

function SpotStat({ label, left, max }) {
  const full = left <= 0;
  return (
    <span
      className={
        'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm font-medium ' +
        (full ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-700')
      }
    >
      {label}
      <span className="font-mono">
        {left}/{max}
      </span>
    </span>
  );
}

const emptyForm = {
  title: '',
  passTime: '',
  vehicleCount: '',
  trailer: false,
  timeArrived: '',
  timeFinished: '',
};

// Bundles the extra fields into the single `description` string the API expects,
// so the backend contract doesn't have to change.
function buildDescription(f) {
  return [
    `Pass valid: ${f.passTime || '—'}`,
    `Vehicles: ${f.vehicleCount || '0'}`,
    `Trailer: ${f.trailer ? 'Yes' : 'No'}`,
    `Arrived: ${f.timeArrived || '—'}`,
    `Move-in complete: ${f.timeFinished || '—'}`,
  ].join(' · ');
}

function LocationCrud() {
  const { locationName } = useParams();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/api/items/?location=${locationName}`);
      setItems(res.data);
    } catch (err) {
      try {
        await axios.post(API_URL, payload);
      } catch (error) {
          console.log("STATUS:", error.response?.status);
          console.log("DATA:", error.response?.data);
          console.log("HEADERS:", error.response?.headers);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setForm(emptyForm);
    setEditingId(null);
    fetchItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationName]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;

    const payload = {
      title: form.title,
      description: buildDescription(form),
      location: locationName,
    };

    if (editingId) {
      await axios.put(`${API_URL}/api/items/${editingId}/`, payload);
      setEditingId(null);
    } else {
      await axios.post(`${API_URL}/api/items/`, payload);
    }
    setForm(emptyForm);
    fetchItems();
  };

  const handleDelete = async (id) => {
    await axios.delete(`${API_URL}/api/items/${id}/`);
    fetchItems();
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({ ...emptyForm, title: item.title });
  };

  const cap = CAPACITY[locationName] || { regular: 0, trailer: 0 };
  const trailerCount = items.filter((i) => i.description?.includes('Trailer: Yes')).length;
  const regularCount = items.length - trailerCount;
  const regularLeft = cap.regular - regularCount;
  const trailerLeft = cap.trailer - trailerCount;

  const field =
    'w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 ' +
    'placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition';

  return (
    <div>
      <div className="mb-6 flex items-baseline justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-blue-600">Site log</p>
          <h1 className="text-2xl font-semibold text-slate-900">
            {LOCATIONS.find((l) => l.slug === locationName)?.label || locationName}
          </h1>
        </div>
        <span className="font-mono text-xs text-slate-400">
          {items.length} {items.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
          Spots left
        </span>
        <SpotStat label="Regular" left={regularLeft} max={cap.regular} />
        <SpotStat label="Trailer" left={trailerLeft} max={cap.trailer} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="mb-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex flex-col gap-1 lg:col-span-1">
            <span className="text-xs font-medium text-slate-500">Last name</span>
            <input
              className={field}
              type="text"
              placeholder="Doe"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-500">Pass valid time</span>
            <input
              className={field}
              type="time"
              value={form.passTime}
              onChange={(e) => setForm({ ...form, passTime: e.target.value })}
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-500">Number of vehicles</span>
            <input
              className={field}
              type="number"
              min="0"
              placeholder="0"
              value={form.vehicleCount}
              onChange={(e) => setForm({ ...form, vehicleCount: e.target.value })}
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-500">Arrived at building</span>
            <input
              className={field}
              type="time"
              value={form.timeArrived}
              onChange={(e) => setForm({ ...form, timeArrived: e.target.value })}
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-500">Move-in finished</span>
            <input
              className={field}
              type="time"
              value={form.timeFinished}
              onChange={(e) => setForm({ ...form, timeFinished: e.target.value })}
            />
          </label>

          <label className="flex items-center gap-2 self-end pb-2">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-blue-500 focus:ring-blue-500/40"
              checked={form.trailer}
              onChange={(e) => setForm({ ...form, trailer: e.target.checked })}
            />
            <span className="text-sm text-slate-700">Towing a trailer</span>
          </label>
        </div>

        <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
          <button
            type="submit"
            className="rounded-md bg-blue-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-600 active:bg-blue-700"
          >
            {editingId ? 'Update entry' : 'Add entry'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => { setEditingId(null); setForm(emptyForm); }}
              className="rounded-md border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-6 text-sm text-slate-400">Loading entries…</p>
        ) : items.length === 0 ? (
          <p className="p-6 text-sm text-slate-400">No entries logged for this site yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-4 px-5 py-4">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900">{item.title}</p>
                  <p className="mt-0.5 font-mono text-xs text-slate-500">{item.description}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={() => handleEdit(item)}
                    className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="rounded-md px-2.5 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function NavTabs() {
  const location = useLocation();
  return (
    <nav className="mb-8 flex flex-wrap gap-1.5">
      {LOCATIONS.map((l) => {
        const active = location.pathname === `/${l.slug}`;
        return (
          <Link
            key={l.slug}
            to={`/${l.slug}`}
            className={
              'rounded-full px-3 py-1.5 text-sm font-medium transition ' +
              (active
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-slate-900')
            }
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50">
        <div className="mx-auto max-w-3xl px-4 py-10">
          <header className="mb-8">
            <p className="font-mono text-xs uppercase tracking-widest text-slate-400">Gate &amp; Move-in Tracking</p>
            <h2 className="text-lg font-semibold text-slate-500">Dashboard</h2>
          </header>

          <NavTabs />

          <Routes>
            <Route path="/" element={<Navigate to="/south" replace />} />
            <Route path="/:locationName" element={<LocationCrud />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  );
}