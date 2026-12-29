import React, { useEffect, useState } from "react";
import { LayoutDashboard, Users } from "lucide-react";
import DashboardShell from "../../components/DashboardShell.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { fetchStudentsByCenter, fetchCenterById } from "../../services/backendService.js";

const tabs = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "students", label: "My Students", icon: Users },
];

export default function CoordinatorDashboard() {
  const [tab, setTab] = useState("overview");
  const [center, setCenter] = useState(null);
  const [myStudents, setMyStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { user } = useAuth();

  useEffect(() => {
    if (!user?.centerId) return;
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      setError("");
      try {
        const [students, centerDetails] = await Promise.all([
          fetchStudentsByCenter(user.centerId),
          fetchCenterById(user.centerId),
        ]);
        if (cancelled) return;
        setMyStudents(students);
        setCenter(centerDetails || null);
      } catch (err) {
        if (!cancelled) setError("Could not load your center details right now. Please try again later.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadData();
    return () => { cancelled = true; };
  }, [user?.centerId]);

  const notice = !user?.centerId
    ? "No exam center is linked to your account yet. Please contact the administrator."
    : loading
    ? "Loading..."
    : error;

  return (
    <DashboardShell title="Coordinator" roleLabel="Coordinator" tabs={tabs} activeTab={tab} onTabChange={setTab}>
      {notice && <div className="card p-4 mb-5 text-sm text-muted">{notice}</div>}
      {tab === "overview" && (
        <div className="grid sm:grid-cols-2 gap-5">
          <div className="card p-6">
            <p className="text-xs text-muted font-semibold mb-1">Allocated Center</p>
            <p className="font-display font-bold text-navy text-lg">{center?.centerName}</p>
            <p className="text-sm text-muted mt-1">{center?.districtName} · {center?.talukaName}</p>
          </div>
          <div className="card p-6 text-center">
            <p className="font-display text-3xl font-bold text-navy">{myStudents.length}</p>
            <p className="text-xs text-muted font-medium mt-1">Students at My Center</p>
          </div>
        </div>
      )}
      {tab === "students" && (
        <div className="card p-6 overflow-x-auto">
          <h3 className="font-display font-bold text-navy mb-4">Students Allocated to {center?.centerName}</h3>
          {myStudents.length === 0 ? (
            <p className="text-muted text-sm">No students registered under your center yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b-2 border-navy/10 text-left">
                  {["Name", "Class", "Mobile", "School", "Payment"].map((h) => (
                    <th key={h} className="py-2.5 pr-4 font-bold text-navy whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {myStudents.map((s) => (
                  <tr key={s.id} className="border-b border-black/5">
                    <td className="py-2.5 pr-4 text-navy">{[s.studentName, s.fatherName, s.lastName].filter(Boolean).join(" ")}</td>
                    <td className="py-2.5 pr-4 text-muted">{s.studentClass}</td>
                    <td className="py-2.5 pr-4 text-muted">{s.mobile}</td>
                    <td className="py-2.5 pr-4 text-muted">{s.school}</td>
                    <td className="py-2.5 pr-4 text-muted">{s.paymentStatus ?? (s.isPaymentDone || s.paymentDone ? "Paid" : "Pending")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </DashboardShell>
  );
}
