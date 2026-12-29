import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LockKeyhole, ShieldCheck, UserCog } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

export default function StaffLogin() {
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { loginStaff } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    const res = await loginStaff(id, password);
    setSubmitting(false);
    if (res.success) {
      navigate(res.user.role === "admin" ? "/admin/dashboard" : "/coordinator/dashboard", { replace: true });
    } else {
      setError(res.message || "Invalid credentials.");
    }
  }

  return (
    <div className="login-page">
      <section className="flex min-h-[calc(100svh-4rem)] items-start justify-center bg-[#fff8ef] px-4 py-8 sm:px-6 md:min-h-[calc(100svh-5.75rem)]">
        <form onSubmit={handleSubmit} className="w-full max-w-[420px] rounded-[22px] border border-[#f0dfcf] bg-white p-5 shadow-[0_18px_48px_rgba(23,59,95,0.14)] sm:p-6">
          <div className="mb-5 text-center">
            <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#fff0df] text-[#ed5a00]"><UserCog size={21} /></div>
            <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#ed5a00]">Staff portal</p>
            <h1 className="mt-2 text-2xl font-black text-[#173b5f] sm:text-3xl">Staff login</h1>
            <p className="mt-2 text-sm text-slate-500">For administrators and exam centre coordinators</p>
          </div>
          {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{error}</div>}
          <div className="mb-3">
            <label className="mb-1.5 block text-sm font-bold text-[#173b5f]">Email or Mobile Number</label>
            <input required value={id} onChange={(e) => setId(e.target.value)} autoComplete="username" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#ed5a00] focus:bg-white" />
          </div>
          <div className="mb-4">
            <label className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-[#173b5f]"><LockKeyhole size={15} /> Password</label>
            <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-[#ed5a00] focus:bg-white" />
          </div>
          <button type="submit" disabled={submitting} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#ed5a00] py-3.5 text-[15px] font-semibold text-white transition hover:bg-[#c94c00] disabled:opacity-60">
            {submitting ? "Signing in..." : "Sign in"}
          </button>
          <p className="mt-4 text-center text-[13px] text-gray-600">Are you a student? <Link to="/login" className="font-semibold text-[#8B1E3F]">Student login</Link></p>
          <div className="mt-3 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] font-medium text-slate-400"><ShieldCheck size={13} /> Secure staff access</div>
        </form>
      </section>
    </div>
  );
}
