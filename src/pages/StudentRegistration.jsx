import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Copy, Eye, EyeOff } from "lucide-react";
import {
  fetchCenters,
  fetchCoordinators,
  fetchDistricts,
  fetchTalukas,
  registerStudent,
} from "../services/backendService.js";

const initialForm = {
  name: "",
  fatherName: "",
  lastName: "",
  mobile: "",
  email: "",
  password: "",
  confirmPassword: "",
  gender: "",
  dateOfBirth: "",
  class: "",
  medium: "",
  address: "",
  village: "",
  state: "Maharashtra",
  pincode: "",
  schoolName: "",
  examMode: "offline",
  districtId: "",
  talukaId: "",
  centerId: "",
  coordinatorId: "",
  userId: null,
};

function getOptionId(item) {
  if (!item) return "";
  return (
    item.id ??
    item.districtId ??
    item.talukaId ??
    item.schoolId ??
    item.centerId ??
    item.coordinatorId ??
    item.value ??
    item?.district?.id ??
    item?.taluka?.id ??
    item?.school?.id ??
    item?.center?.id ??
    item?.coordinator?.id ??
    ""
  );
}

function getOptionLabel(item, type) {
  if (!item) return "";

  const typeLabels = {
    district: [item.districtName, item?.district?.name, item?.district?.districtName],
    taluka: [item.talukaName, item?.taluka?.name, item?.taluka?.talukaName],
    center: [item.centerName, item?.center?.centerName, item?.center?.name],
    coordinator: [item.coordinatorName, item?.coordinator?.name],
  };

  const specificLabel = typeLabels[type]?.find(Boolean);
  if (specificLabel) return specificLabel;

  return (
    item.name ??
    item.label ??
    item.fullName ??
    item.schoolName ??
    ""
  );
}

function normalizeOptions(items) {
  if (Array.isArray(items)) return items;
  if (!items || typeof items !== "object") return [];

  const queue = [items];
  const seen = new Set();

  while (queue.length) {
    const current = queue.shift();
    if (!current || typeof current !== "object" || seen.has(current)) continue;
    seen.add(current);

    if (Array.isArray(current)) return current;

    for (const key of [
      "data",
      "content",
      "items",
      "list",
      "rows",
      "result",
      "records",
      "values",
      "districts",
      "talukas",
      "schools",
      "centers",
      "coordinators",
      "students",
    ]) {
      const value = current[key];
      if (Array.isArray(value)) return value;
      if (value && typeof value === "object") queue.push(value);
    }

    if (Object.keys(current).some((key) => ["id", "districtId", "talukaId", "schoolId", "centerId", "coordinatorId", "districtName", "talukaName", "schoolName", "centerName", "coordinatorName", "name"].includes(key))) {
      return [current];
    }
  }

  return [];
}

function buildOptions(items, type) {
  return normalizeOptions(items)
    .filter((item) => item && typeof item === "object")
    .map((item) => {
      const id = getOptionId(item);
      const name = getOptionLabel(item, type);

      if ((id === "" && name === "") || typeof id === "object" || typeof name === "object") {
        return null;
      }

      return {
        id: String(id ?? ""),
        name: String(name ?? ""),
      };
    })
    .filter((item) => item && item.id && item.name);
}

export default function StudentRegistration() {
  const [form, setForm] = useState(initialForm);
  const [step, setStep] = useState("form");
  const [error, setError] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [registered, setRegistered] = useState(null);
  const [districts, setDistricts] = useState([]);
  const [talukas, setTalukas] = useState([]);
  const [centers, setCenters] = useState([]);
  const [coordinators, setCoordinators] = useState([]);

  const districtOptions = useMemo(() => buildOptions(districts, "district"), [districts]);
  const talukaOptions = useMemo(() => buildOptions(talukas, "taluka"), [talukas]);
  const centerOptions = useMemo(() => buildOptions(centers, "center"), [centers]);
  const coordinatorOptions = useMemo(() => buildOptions(coordinators, "coordinator"), [coordinators]);

  async function update(field, value) {
    setForm((prev) => {
      let next = { ...prev, [field]: value };

      if (field === "mobile") {
        next = { ...next, password: value, confirmPassword: value };
      }

      if (field === "districtId") {
        next = { ...next, talukaId: "", centerId: "", coordinatorId: "" };
      }

      if (field === "talukaId") {
        next = { ...next, centerId: "", coordinatorId: "" };
      }

      if (field === "centerId") {
        next = { ...next, coordinatorId: "" };
      }

      if (field === "examMode" && value === "online") {
        next = { ...next, centerId: "", coordinatorId: "" };
      }

      return next;
    });

    if (field === "districtId") {
      setTalukas([]);
      setCenters([]);
      setCoordinators([]);

      if (!value) return;

      try {
        const talukaList = await fetchTalukas(value);
        setTalukas(Array.isArray(talukaList) ? talukaList : []);
      } catch (error) {
        console.warn("Could not load talukas.", error);
        setTalukas([]);
      }
      return;
    }

    if (field === "talukaId") {
      setCenters([]);
      setCoordinators([]);

      if (!value) return;

      try {
        const centerList = await fetchCenters(value);
        setCenters(Array.isArray(centerList) ? centerList : []);
      } catch (error) {
        console.warn("Could not load centers.", error);
        setCenters([]);
      }
      return;
    }

    if (field === "centerId") {
      setCoordinators([]);

      if (!value) return;

      try {
        const coordinatorList = await fetchCoordinators(value);
        setCoordinators(Array.isArray(coordinatorList) ? coordinatorList : []);
      } catch (error) {
        console.warn("Could not load coordinators.", error);
        setCoordinators([]);
      }
    }
  }

  useEffect(() => {
    async function loadDistricts() {
      try {
        const loadedDistricts = await fetchDistricts();
        setDistricts(loadedDistricts || []);
      } catch (err) {
        console.warn("Unable to load backend districts.", err);
      }
    }

    loadDistricts();
  }, []);

  async function saveToBackend() {
    const payload = {
      studentName: form.name,
      fatherName: form.fatherName,
      lastName: form.lastName,
      mobile: form.mobile,
      email: form.email.trim(),
      password: form.password,
      gender: form.gender,
      studentClass: form.class,
      medium: form.medium,
      address: form.address,
      village: form.village,
      state: form.state,
      pincode: form.pincode,
      schoolName: form.schoolName,
      dateOfBirth: form.dateOfBirth || null,
      active: true,
      userId: form.userId || null,
      examMode: form.examMode,
      districtId: Number(form.districtId),
      talukaId: Number(form.talukaId),
      centerId: form.examMode === "offline" ? Number(form.centerId) : null,
      coordinatorId: form.examMode === "offline" ? Number(form.coordinatorId) : null,
      paymentId: null,
      paymentStatus: "NOT_REQUIRED",
      amount: 0,
    };

    return await registerStudent(payload);
  }

  async function handleSubmit(e) {
    e?.preventDefault();
    await handleRegister(e);
  }

  async function handleRegister(e) {
    e?.preventDefault();
    setError("");

    if (!form.name.trim()) return setError("Please enter the student's name.");
    if (!/^[0-9]{10}$/.test(form.mobile.trim())) return setError("Please enter a valid 10-digit mobile number.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError("Please enter a valid email address.");
    if (!form.districtId) return setError("Please select a District.");
    if (!form.talukaId) return setError("Please select a Taluka.");
    if (!form.schoolName.trim()) return setError("Please enter your School Name.");
    if (!form.examMode) return setError("Please select an Exam Mode.");
    if (form.examMode === "offline" && !form.centerId) return setError("Please select an Exam Center.");
    if (form.examMode === "offline" && !form.coordinatorId) return setError("Please select a Co-ordinator assigned to your center.");
    if (!form.password) return setError("Please enter a password.");
    if (form.password.length < 8) return setError("Password must be at least 8 characters long.");
    if (form.password !== form.confirmPassword) return setError("Password and Confirm Password do not match.");
    if (!acceptedTerms) return setError("Please agree to the Terms and Conditions before registering.");

    try {
      setStep("saving");
      const saved = await saveToBackend();
      setRegistered(saved);
      setStep("success");
    } catch (error) {
      console.error("Registration failed:", error);
      setError(
        error?.response?.data?.message ||
          error?.message ||
          "Registration failed. Please try again."
      );
      setStep("form");
    }
  }

  if (step === "success" && registered) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center py-8">
        <div className="container-app max-w-xl">
          <div className="card p-8 text-center border-t-4 border-gold">
            <CheckCircle2 className="text-green-600 mx-auto mb-4" size={48} />
            <h2 className="font-display font-bold text-navy text-2xl mb-2">You're Registered!</h2>
            <p className="text-muted mb-6">Use your mobile number or email with the password you chose to log in and see your exams and results.</p>
            <div className="bg-cream rounded-xl p-6 text-left space-y-3">
              <CredRow label="Student Name" value={registered.studentName || registered.name || form.name} />
              {(registered.id ?? registered.studentId) && <CredRow label="Student ID" value={registered.id ?? registered.studentId} mono />}
              <CredRow label="Login Mobile" value={registered.mobile || form.mobile} mono />
              <CredRow label="Login Email" value={registered.email || form.email} mono />
              <CredRow label="Password" value="The password you chose while registering" />
              {registered.rollNo && <CredRow label="Roll Number" value={registered.rollNo} mono />}
              {registered.paymentId && <CredRow label="Payment ID" value={registered.paymentId} mono small />}
              <CredRow label="Amount Paid" value={registered.amount ? `₹${registered.amount}` : "No payment required"} />
            </div>
            <Link to="/login" className="btn-primary w-full justify-center mt-8">Proceed to Student Login</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[90vh] flex items-start justify-center py-6 px-3 bg-cream/40">
      <div className="container-app max-w-4xl">
        <div className="text-center mb-4">
          <h1 className="font-display font-bold text-navy text-2xl md:text-3xl">Maha Talent Scholarship Exam Registration</h1>
         
        </div>

        <form onSubmit={handleSubmit} className="card p-4 md:p-6 space-y-3">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-md p-2.5">{error}</div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
            <Field label="Student Name">
              <input required placeholder="Student Name" className="input-field" value={form.name} onChange={(e) => update("name", e.target.value)} />
            </Field>
            <Field label="Father Name">
              <input required placeholder="Father Name" className="input-field" value={form.fatherName} onChange={(e) => update("fatherName", e.target.value)} />
            </Field>
            <Field label="Last Name">
              <input required placeholder="Last Name" className="input-field" value={form.lastName} onChange={(e) => update("lastName", e.target.value)} />
            </Field>
            <Field label="Mobile">
              <input required pattern="[0-9]{10}" title="10 digit mobile number" placeholder="Mobile" className="input-field" value={form.mobile} onChange={(e) => update("mobile", e.target.value)} />
            </Field>
            <Field label="Password">
              <div className="relative">
                <input required type={showPassword ? "text" : "password"} minLength={8} placeholder="Password" className="input-field pr-10" value={form.password} onChange={(e) => update("password", e.target.value)} />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-navy" aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </Field>
            <Field label="Confirm Password">
              <div className="relative">
                <input required type={showConfirmPassword ? "text" : "password"} minLength={8} placeholder="Confirm Password" className="input-field pr-10" value={form.confirmPassword} onChange={(e) => update("confirmPassword", e.target.value)} />
                <button type="button" onClick={() => setShowConfirmPassword((visible) => !visible)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-navy" aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}>
                  {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </Field>
            <Field label="Email">
              <input required type="email" className="input-field" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="Email" />
            </Field>
            <Field label="Gender">
              <select required className="input-field" value={form.gender} onChange={(e) => update("gender", e.target.value)}>
                <option value="">Gender</option>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </Field>
            <Field label="Exam Mode">
              <select required className="input-field" value={form.examMode} onChange={(e) => update("examMode", e.target.value)}>
                <option value="">Exam Mode</option>
                <option value="online">Online</option>
                <option value="offline">Offline</option>
              </select>
            </Field>

            <Field label="Date of Birth">
              <input required type="date" aria-label="Date of Birth" className="input-field" value={form.dateOfBirth} onChange={(e) => update("dateOfBirth", e.target.value)} />
            </Field>
            <Field label="Class">
              <select required className="input-field" value={form.class} onChange={(e) => update("class", e.target.value)}>
                <option value="">Class</option>
                {[
                  "4th",
                  "5th",
                  "6th",
                  "7th",
                  "8th",
                  "9th",
                  "10th",
                  "None",
                ].map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Medium">
              <select required className="input-field" value={form.medium} onChange={(e) => update("medium", e.target.value)}>
                <option value="">Medium</option>
                <option>Marathi</option>
                <option>Semi-English</option>
                <option>English</option>
              </select>
            </Field>
            <Field label="Address">
              <input required placeholder="Address" className="input-field" value={form.address} onChange={(e) => update("address", e.target.value)} />
            </Field>

            <Field label="School Name">
              <input required className="input-field" value={form.schoolName} onChange={(e) => update("schoolName", e.target.value)} placeholder="School Name" />
            </Field>
            <Field label="State">
              <div className="input-field flex items-center bg-gray-50 font-medium text-navy">
                State: Maharashtra
              </div>
            </Field>
            <Field label="District">
              <select required className="input-field" value={form.districtId} onChange={(e) => update("districtId", e.target.value)}>
                <option value="">District</option>
                {districtOptions.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </Field>

            <Field label="Taluka">
              <select required disabled={!form.districtId} className="input-field" value={form.talukaId} onChange={(e) => update("talukaId", e.target.value)}>
                <option value="">{form.districtId ? "Taluka" : "Select District First"}</option>
                {talukaOptions.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Village">
              <input required placeholder="Village" className="input-field" value={form.village} onChange={(e) => update("village", e.target.value)} />
            </Field>
            <Field label="Pincode">
              <input required inputMode="numeric" pattern="[0-9]{6}" title="6 digit pincode" placeholder="Pincode" className="input-field" value={form.pincode} onChange={(e) => update("pincode", e.target.value)} />
            </Field>
            {form.examMode === "offline" && <>
              <Field label="Exam Center">
                <select required disabled={!form.talukaId} className="input-field" value={form.centerId} onChange={(e) => update("centerId", e.target.value)}>
                  <option value="">{form.talukaId ? "Exam Center" : "Select Taluka First"}</option>
                  {centerOptions.map((center) => (
                    <option key={center.id} value={center.id}>{center.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Coordinator">
                <select required disabled={!form.centerId} className="input-field" value={form.coordinatorId} onChange={(e) => update("coordinatorId", e.target.value)}>
                  <option value="">{form.centerId ? "Coordinator" : "Select Center First"}</option>
                  {coordinatorOptions.map((coordinator) => (
                    <option key={coordinator.id} value={coordinator.id}>{coordinator.name}</option>
                  ))}
                </select>
                {form.centerId && coordinatorOptions.length === 0 && (
                  <p className="text-[10px] text-red-500 mt-0.5">No coordinator allocated yet.</p>
                )}
              </Field>
            </>}
          </div>

          <div className="pt-2 flex flex-col items-center gap-3">
            <label className="flex items-start gap-2 text-xs text-muted max-w-xl">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 accent-gold"
              />
              <span>
                I agree to the <Link to="/terms-and-conditions" className="text-navy font-semibold hover:text-gold">Terms and Conditions</Link>.
              </span>
            </label>
            <div className="flex w-full sm:w-[26rem]">
              <button
                type="submit"
                disabled={step === "saving"}
                className="btn-primary w-full justify-center disabled:opacity-60 bg-green-600 hover:bg-green-700"
              >
                {step === "saving" ? "Saving Registration..." : "Register"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div className="group/field relative pt-1">
      <span className="pointer-events-none absolute left-3 top-0 z-10 bg-white px-1 text-[10px] font-bold uppercase tracking-[0.08em] text-gold-dark opacity-0 transition-opacity duration-200 group-focus-within/field:opacity-100">
        {label}
      </span>
      {children}
    </div>
  );
}

function CredRow({ label, value, mono, small }) {
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard?.writeText(value || "");
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-muted">{label}</span>
      <span className="flex items-center gap-2">
        <span className={`font-bold text-navy ${mono ? "font-mono" : ""} ${small ? "text-xs" : "text-sm"}`}>{value}</span>
        <button type="button" onClick={copy} className="text-muted hover:text-navy" aria-label={`Copy ${label}`}>
          <Copy size={13} />
        </button>
        {copied && <span className="text-[10px] text-green-600">Copied</span>}
      </span>
    </div>
  );
}