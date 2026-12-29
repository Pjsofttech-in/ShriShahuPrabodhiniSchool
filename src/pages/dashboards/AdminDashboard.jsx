import React, { useEffect, useState } from "react";
import { LayoutDashboard, Building2, UserCog, Users, PlusCircle } from "lucide-react";
import DashboardShell from "../../components/DashboardShell.jsx";
import {
  createCenter,
  createCoordinator,
  fetchAllCenters,
  fetchCoordinators,
  fetchDistricts,
  fetchStudentsPage,
  fetchTalukas,
} from "../../services/backendService.js";

const tabs = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "center", label: "Center Form", icon: Building2 },
  { key: "coordinator", label: "Coordinator Form", icon: UserCog },
  { key: "students", label: "Students", icon: Users },
];

function errorText(err, fallback) {
  const data = err?.response?.data;
  const message = typeof data === "string" ? data : data?.message;
  return err?.response ? (message && message.length < 160 ? message : fallback) : "Unable to reach the server. Please try again.";
}

export default function AdminDashboard() {
  const [tab, setTab] = useState("overview");

  return (
    <DashboardShell title="Admin" roleLabel="Admin" tabs={tabs} activeTab={tab} onTabChange={setTab}>
      {tab === "overview" && <Overview />}
      {tab === "center" && <CenterForm />}
      {tab === "coordinator" && <CoordinatorForm />}
      {tab === "students" && <StudentsTab />}
    </DashboardShell>
  );
}

function Notice({ children, tone = "error" }) {
  const style = tone === "error" ? "bg-red-50 border-red-200 text-red-600" : "bg-green-50 border-green-200 text-green-700";
  return <div className={`border text-sm rounded-md p-3 mb-4 ${style}`}>{children}</div>;
}

function Overview() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([fetchAllCenters(), fetchCoordinators(), fetchStudentsPage(0, 1)])
      .then(([centers, coordinators, students]) => {
        if (!active) return;
        setStats([
          { label: "Total Centers", value: centers.length },
          { label: "Total Coordinators", value: coordinators.length },
          { label: "Registered Students", value: students.total },
        ]);
      })
      .catch((err) => active && setError(errorText(err, "Could not load the overview right now.")));
    return () => { active = false; };
  }, []);

  if (error) return <Notice>{error}</Notice>;
  if (!stats) return <p className="text-muted text-sm">Loading...</p>;

  return (
    <div className="grid sm:grid-cols-3 gap-5">
      {stats.map((s) => (
        <div key={s.label} className="card p-6 text-center">
          <p className="font-display text-3xl font-bold text-navy">{s.value}</p>
          <p className="text-xs text-muted font-medium mt-1">{s.label}</p>
        </div>
      ))}
    </div>
  );
}

function CenterForm() {
  const emptyForm = { centerName: "", districtId: "", talukaId: "", address: "" };
  const [centers, setCenters] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [talukas, setTalukas] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadCenters = () => fetchAllCenters().then(setCenters).catch((err) => setError(errorText(err, "Could not load centers.")));

  useEffect(() => {
    loadCenters();
    fetchDistricts().then(setDistricts).catch(() => setDistricts([]));
  }, []);

  useEffect(() => {
    if (!form.districtId) { setTalukas([]); return; }
    fetchTalukas(form.districtId).then(setTalukas).catch(() => setTalukas([]));
  }, [form.districtId]);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setSaved(false);
    setSaving(true);
    try {
      await createCenter({
        centerName: form.centerName.trim(),
        address: form.address.trim(),
        districtId: Number(form.districtId),
        talukaId: Number(form.talukaId),
        active: true,
      });
      setForm(emptyForm);
      setSaved(true);
      await loadCenters();
    } catch (err) {
      setError(errorText(err, "Could not add the center. Please check the details and try again."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <h3 className="font-display font-bold text-navy mb-4">Center Form</h3>
        {error && <Notice>{error}</Notice>}
        {saved && <Notice tone="success">Center added successfully.</Notice>}
        <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
          <div><label className="label-field">Center Name *</label><input required className="input-field" value={form.centerName} onChange={(e) => setForm({ ...form, centerName: e.target.value })} /></div>
          <div><label className="label-field">District *</label>
            <select required className="input-field" value={form.districtId} onChange={(e) => setForm({ ...form, districtId: e.target.value, talukaId: "" })}>
              <option value="">Select</option>{districts.map((d) => <option key={d.id} value={d.id}>{d.districtName ?? d.name}</option>)}
            </select>
          </div>
          <div><label className="label-field">Taluka *</label>
            <select required disabled={!form.districtId} className="input-field" value={form.talukaId} onChange={(e) => setForm({ ...form, talukaId: e.target.value })}>
              <option value="">Select</option>{talukas.map((t) => <option key={t.id} value={t.id}>{t.talukaName ?? t.name}</option>)}
            </select>
          </div>
          <div><label className="label-field">Address *</label><input required className="input-field" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <div className="sm:col-span-2"><button disabled={saving} className="btn-primary"><PlusCircle size={16} /> {saving ? "Saving..." : "Add Center"}</button></div>
        </form>
      </div>
      <div className="card p-6 overflow-x-auto">
        <h3 className="font-display font-bold text-navy mb-4">All Centers</h3>
        <Table
          head={["ID", "Center Name", "District", "Taluka", "Address"]}
          rows={centers.map((c) => [c.id, c.centerName, c.districtName, c.talukaName, c.address])}
        />
      </div>
    </div>
  );
}

function CoordinatorForm() {
  const emptyForm = { fullName: "", mobile: "", email: "", address: "", password: "", centerId: "" };
  const [coordinators, setCoordinators] = useState([]);
  const [centers, setCenters] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadCoordinators = () => fetchCoordinators().then(setCoordinators).catch((err) => setError(errorText(err, "Could not load coordinators.")));

  useEffect(() => {
    loadCoordinators();
    fetchAllCenters().then(setCenters).catch(() => setCenters([]));
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setSaved(false);
    if (form.password.length < 8) return setError("Password must be at least 8 characters long.");
    setSaving(true);
    try {
      await createCoordinator({
        fullName: form.fullName.trim(),
        mobile: form.mobile.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        password: form.password,
        centerId: Number(form.centerId),
        active: true,
      });
      setForm(emptyForm);
      setSaved(true);
      await loadCoordinators();
    } catch (err) {
      setError(errorText(err, "Could not add the coordinator. Please check the details and try again."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <h3 className="font-display font-bold text-navy mb-4">Coordinator Form</h3>
        {error && <Notice>{error}</Notice>}
        {saved && <Notice tone="success">Coordinator added successfully.</Notice>}
        <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4">
          <div><label className="label-field">Name *</label><input required className="input-field" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
          <div><label className="label-field">Mobile No. *</label><input required pattern="[0-9]{10}" className="input-field" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} /></div>
          <div><label className="label-field">Email *</label><input required type="email" className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="label-field">Password *</label><input required type="password" minLength={8} autoComplete="new-password" className="input-field" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
          <div><label className="label-field">Address *</label><input required className="input-field" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <div>
            <label className="label-field">Allocate to Center *</label>
            <select required className="input-field" value={form.centerId} onChange={(e) => setForm({ ...form, centerId: e.target.value })}>
              <option value="">Select Center</option>
              {centers.map((c) => <option key={c.id} value={c.id}>{c.centerName}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2"><button disabled={saving} className="btn-primary"><PlusCircle size={16} /> {saving ? "Saving..." : "Add Coordinator"}</button></div>
        </form>
      </div>
      <div className="card p-6 overflow-x-auto">
        <h3 className="font-display font-bold text-navy mb-4">All Coordinators</h3>
        <Table
          head={["ID", "Name", "Mobile", "Allocated Center", "Email"]}
          rows={coordinators.map((c) => [c.id, c.fullName ?? c.name, c.mobile, c.centerName ?? "-", c.email])}
        />
      </div>
    </div>
  );
}

function StudentsTab() {
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ rows: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchStudentsPage(page, 20)
      .then((result) => active && setData(result))
      .catch((err) => active && setError(errorText(err, "Could not load students right now.")))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [page]);

  return (
    <div className="card p-6 overflow-x-auto">
      <h3 className="font-display font-bold text-navy mb-4">All Registered Students <span className="text-xs text-muted font-normal">({data.total})</span></h3>
      {error && <Notice>{error}</Notice>}
      {loading ? <p className="text-muted text-sm">Loading...</p> : (
        <Table
          head={["ID", "Name", "Class", "District", "Exam Center", "Coordinator", "Payment"]}
          rows={data.rows.map((s) => [
            s.id,
            [s.studentName, s.fatherName, s.lastName].filter(Boolean).join(" "),
            s.studentClass, s.districtName, s.centerName || "-", s.coordinatorName || "-",
            s.paymentStatus ?? (s.isPaymentDone || s.paymentDone ? "Paid" : "Pending"),
          ])}
        />
      )}
      {data.totalPages > 1 && (
        <div className="mt-4 flex items-center gap-3 text-sm">
          <button disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="btn-outline px-3 py-1.5 disabled:opacity-50">Previous</button>
          <span className="text-muted">Page {page + 1} of {data.totalPages}</span>
          <button disabled={page + 1 >= data.totalPages} onClick={() => setPage((p) => p + 1)} className="btn-outline px-3 py-1.5 disabled:opacity-50">Next</button>
        </div>
      )}
    </div>
  );
}

function Table({ head, rows }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b-2 border-navy/10 text-left">
          {head.map((h) => <th key={h} className="py-2.5 pr-4 font-bold text-navy whitespace-nowrap">{h}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-b border-black/5">
            {r.map((cell, j) => <td key={j} className="py-2.5 pr-4 text-muted whitespace-nowrap">{cell}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
