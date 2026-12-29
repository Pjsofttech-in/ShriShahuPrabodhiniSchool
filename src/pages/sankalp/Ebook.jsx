import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, ChevronDown, Eye, FileText, LoaderCircle, Search, Share2, X } from "lucide-react";
import PageHeader from "../../components/PageHeader.jsx";
import {
  createEbookRazorpayOrder,
  addUserEbookPurchase,
  fetchEbookCategories,
  fetchEbookMaterials,
  fetchEbookSubcategories,
  fetchStudentByEmail,
  fetchStudentByMobile,
  fetchUserEbookPurchases,
  verifyEbookRazorpayPayment,
  isRazorpayVerificationSuccessful,
} from "../../services/backendService.js";
import { API_BASE_URL } from "../../utils/api.js";
import { isUnauthorizedError } from "../../utils/apiErrors.js";
import { payWithRazorpay } from "../../utils/razorpay.js";
import { useAuth } from "../../context/AuthContext.jsx";

function mediaUrl(value) {
  if (!value) return "";
  const source = String(value).trim();
  if (/^(https?:|data:|blob:)/i.test(source)) return source;
  const origin = API_BASE_URL.replace(/\/api(?:\/.*)?$/i, "").replace(/\/+$/g, "");
  return `${origin}/${source.replace(/^\/+/, "")}`;
}

function firstValue(item, keys, fallback = "") {
  for (const key of keys) {
    if (item?.[key] !== undefined && item?.[key] !== null && item[key] !== "") return item[key];
  }
  return fallback;
}

function normaliseMaterial(item) {
  const subcategory = item?.vmSubcategory ?? item?.subcategory ?? {};
  const category = item?.category ?? subcategory?.vmCategory ?? {};
  const status = String(firstValue(item, ["status"], "free")).toLowerCase();
  return {
    id: item?.id,
    title: firstValue(item, ["chapterName", "materialName", "title"], "Untitled material"),
    materialType: firstValue(item, ["materialtype", "materialType", "materialTypeName"], "Ebook"),
    categoryName: firstValue(item, ["categoryName"], firstValue(category, ["categoryName", "name"], "")),
    categoryId: item?.categoryId ?? category?.id ?? category?.categoryId ?? "",
    subcategoryName: firstValue(item, ["subcategoryName"], firstValue(subcategory, ["subcategoryName", "name"], "")),
    subcategoryId: item?.subcategoryId ?? subcategory?.id ?? "",
    description: firstValue(item, ["discription", "description"], ""),
    thumbnail: firstValue(item, ["thumbnailFile", "thumbnail", "image", "imageUrl"], ""),
    demoPdf: firstValue(item, ["demoPdf", "demoFile", "demoUrl"], ""),
      pdfFile: firstValue(item, ["pdfFile", "fileUrl", "pdf", "pdfPath", "filePath", "file", "downloadUrl", "url"]),
    status,
    mrp: Number(item?.mrp ?? 0),
    price: Number(item?.price ?? 0),
    validity: item?.validity ?? "",
    downloadButton: item?.downloadButton === true,
  };
}

function Cover({ material }) {
  const [failed, setFailed] = useState(false);
  if (!material.thumbnail || failed) {
    return (
      <div className="flex h-full min-h-48 items-center justify-center bg-[linear-gradient(135deg,#082f49,#0f766e)] p-5 text-center text-white">
        <div><BookOpen className="mx-auto mb-3 opacity-80" size={38} /><span className="text-xs font-bold uppercase tracking-[0.2em]">{material.materialType}</span></div>
      </div>
    );
  }
  return <img src={mediaUrl(material.thumbnail)} alt={material.title} onError={() => setFailed(true)} className="h-full min-h-48 w-full object-cover" />;
}

export default function Ebook() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [materials, setMaterials] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [type, setType] = useState("All");
  const [category, setCategory] = useState("All");
  const [subcategory, setSubcategory] = useState("All");
  const [details, setDetails] = useState(null);
  const [purchasedEbookIds, setPurchasedEbookIds] = useState(() => new Set());
  const [processingEbookId, setProcessingEbookId] = useState(null);
  const [purchaseError, setPurchaseError] = useState("");
  const [purchaseSuccess, setPurchaseSuccess] = useState("");
  const [ownershipStatus, setOwnershipStatus] = useState("loading");
  const [ownershipRetry, setOwnershipRetry] = useState(0);
  const [pendingAccess, setPendingAccess] = useState(null);
  const purchaseInFlightRef = useRef(false);

  const studentId = user?.id ?? user?.studentId ?? user?.student?.id ?? user?.userId;
  const authToken = sessionStorage.getItem("ssp_token");
  const isAuthenticatedStudent = Boolean(user && String(user.role || "").toLowerCase() === "student" && studentId && authToken);

  useEffect(() => {
    // The catalogue only needs the material list. Category/subcategory lists
    // are optional (filters fall back to names found on the materials).
    Promise.allSettled([fetchEbookMaterials(), fetchEbookCategories(), fetchEbookSubcategories()])
      .then(([materialsResult, categoriesResult, subcategoriesResult]) => {
        if (materialsResult.status === "rejected") throw materialsResult.reason;
        setMaterials(materialsResult.value.map(normaliseMaterial).filter((item) => item.id != null));
        if (categoriesResult.status === "fulfilled") setCategories(categoriesResult.value);
        if (subcategoriesResult.status === "fulfilled") setSubcategories(subcategoriesResult.value);
      })
      .catch((requestError) => {
        if (isUnauthorizedError(requestError)) {
          setError("LOGIN_REQUIRED");
          return;
        }
        const message = requestError?.response?.data?.message || requestError?.response?.data?.error;
        setError(message || "Ebooks are temporarily unavailable.");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!isAuthenticatedStudent) {
      setPurchasedEbookIds(new Set());
      setOwnershipStatus("ready");
      return undefined;
    }

    let active = true;
    setPurchasedEbookIds(new Set());
    setOwnershipStatus("loading");

    async function loadPurchases() {
      try {
        const contact = String(user?.mobile ?? user?.mobileNo ?? user?.phone ?? "").replace(/\D/g, "").slice(-10);
        const studentProfile = user?.email ? null : await fetchStudentByMobile(contact);
        const email = user?.email ?? studentProfile?.email;
        if (!email) throw new Error("Your student account does not have an email address for ebook access lookup.");

        const purchases = await fetchUserEbookPurchases(email);
        if (!active) return;
        const purchasedIds = purchases
          .map((material) => material?.id ?? material?.materialId)
          .filter((id) => id !== undefined && id !== null)
          .map(String);
        setPurchasedEbookIds(new Set(purchasedIds));
        setOwnershipStatus("ready");
      } catch (error) {
        if (!active) return;
        console.error("Could not verify ebook purchase access.", error);
        setOwnershipStatus("error");
      }
    }

    loadPurchases();
    return () => { active = false; };
  }, [isAuthenticatedStudent, user?.email, user?.mobile, user?.mobileNo, user?.phone, ownershipRetry]);

  const types = useMemo(() => ["All", ...new Set(materials.map((item) => item.materialType).filter(Boolean))], [materials]);
  const categoryOptions = useMemo(() => {
    const names = categories.map((item) => item.categoryName ?? item.name).filter(Boolean);
    return ["All", ...new Set(names.length ? names : materials.map((item) => item.categoryName).filter(Boolean))];
  }, [categories, materials]);
  const subcategoryOptions = useMemo(() => {
    const names = subcategories.map((item) => item.subcategoryName ?? item.name).filter(Boolean);
    return ["All", ...new Set(names.length ? names : materials.map((item) => item.subcategoryName).filter(Boolean))];
  }, [subcategories, materials]);

  const filteredMaterials = useMemo(() => {
    const text = query.trim().toLowerCase();
    return materials.filter((item) => {
      const searchable = [item.title, item.materialType, item.categoryName, item.subcategoryName, item.description].join(" ").toLowerCase();
      return (!text || searchable.includes(text)) && (type === "All" || item.materialType === type) && (category === "All" || item.categoryName === category) && (subcategory === "All" || item.subcategoryName === subcategory);
    });
  }, [materials, query, type, category, subcategory]);

  function resetFilters() {
    setQuery("");
    setType("All");
    setCategory("All");
    setSubcategory("All");
  }

  async function handleEbookPurchase(material) {
    if (purchaseInFlightRef.current) return;
    if (!isAuthenticatedStudent) {
      navigate("/login", { state: { next: window.location.pathname } });
      return;
    }
    if (purchasedEbookIds.has(String(material.id)) || ownershipStatus !== "ready") return;
    if (pendingAccess?.materialId === String(material.id)) return;

    const amount = Number(material.price);
    const contact = String(user?.mobile ?? user?.mobileNo ?? user?.phone ?? "").replace(/\D/g, "").slice(-10);
    if (!Number.isFinite(amount) || amount <= 0) {
      setPurchaseError("This ebook does not have a valid purchase price.");
      return;
    }
    if (contact.length !== 10) {
      setPurchaseError("Add a valid 10-digit mobile number to your student profile before purchasing.");
      return;
    }

    purchaseInFlightRef.current = true;
    setProcessingEbookId(material.id);
    setPurchaseError("");
    setPurchaseSuccess("");

    const finishPurchase = () => {
      purchaseInFlightRef.current = false;
      setProcessingEbookId(null);
    };

    try {
      const studentProfile = user?.email
        ? await fetchStudentByEmail(user.email)
        : await fetchStudentByMobile(contact);
      const resolvedStudentId = studentProfile?.id ?? studentProfile?.studentId ?? studentId;
      const email = studentProfile?.email ?? user?.email;
      if (!resolvedStudentId) {
        throw new Error("Could not identify the student record. Please refresh and try again.");
      }
      if (!email) throw new Error("Your student account does not have an email address required to activate ebook access.");

      const order = await createEbookRazorpayOrder(material.id, amount, resolvedStudentId, contact);
      const razorpayOrderId = order?.razorpayOrderId || order?.orderId || order?.id;
      if (!razorpayOrderId || !String(razorpayOrderId).startsWith("order_")) {
        throw new Error("Invalid Razorpay order received from the server.");
      }

      await payWithRazorpay({
        amount,
        amountInPaise: Number(order.amount) * 100,
        currency: order.currency || "INR",
        name: user?.studentName || user?.name,
        email: user?.email,
        contact,
        orderId: razorpayOrderId,
        description: material.title,
        onSuccess: async ({ paymentId, orderId, signature }) => {
          let paymentVerified = false;
          try {
            const verification = await verifyEbookRazorpayPayment({
              orderId: orderId || razorpayOrderId,
              paymentId,
              signature,
              studentId: resolvedStudentId,
              ebookId: material.id,
            });
            const verified = isRazorpayVerificationSuccessful(verification);
            if (!verified) throw new Error("Payment verification failed.");
            paymentVerified = true;

            const accessRequest = { materialId: String(material.id), email, paidAmount: amount, title: material.title };
            setPendingAccess(accessRequest);
            await addUserEbookPurchase(accessRequest);
            setPurchasedEbookIds((current) => new Set([...current, String(material.id)]));
            setPendingAccess(null);
            setPurchaseSuccess(`Payment verified. ${material.title} is now available.`);
          } catch (verificationError) {
            const message = verificationError?.response?.data?.message || verificationError?.message;
            setPurchaseError(paymentVerified
              ? `Payment was verified, but ebook access could not be saved: ${message || "Please retry access activation."}`
              : message || "Payment verification failed. Please contact support before trying again.");
          } finally {
            finishPurchase();
          }
        },
        onFailure: (message) => {
          setPurchaseError(message || "Payment was not completed. Please try again.");
          finishPurchase();
        },
      });
    } catch (orderError) {
      setPurchaseError(orderError?.response?.data?.message || orderError?.message || "Unable to start payment. Please try again.");
      finishPurchase();
    }
  }

  async function retryAccessActivation() {
    if (!pendingAccess || purchaseInFlightRef.current) return;
    purchaseInFlightRef.current = true;
    setProcessingEbookId(pendingAccess.materialId);
    setPurchaseError("");
    try {
      const purchases = await fetchUserEbookPurchases(pendingAccess.email);
      const accessAlreadySaved = purchases.some((material) =>
        String(material?.id ?? material?.materialId) === pendingAccess.materialId
      );
      if (!accessAlreadySaved) await addUserEbookPurchase(pendingAccess);
      setPurchasedEbookIds((current) => new Set([...current, pendingAccess.materialId]));
      setPendingAccess(null);
      setPurchaseSuccess(`Payment verified. ${pendingAccess.title} is now available.`);
    } catch (activationError) {
      const message = activationError?.response?.data?.message || activationError?.message;
      setPurchaseError(`Payment was verified, but ebook access could not be saved: ${message || "Please try again."}`);
    } finally {
      purchaseInFlightRef.current = false;
      setProcessingEbookId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#fffaf4]">
      <PageHeader title="Ebooks" crumb="Maha Talent" />
      <section className="border-b border-[#f5d5b3] bg-[linear-gradient(120deg,#fff7ed_0%,#ffffff_55%,#fff0df_100%)] py-7 md:py-9">
        <div className="container-app">
          {/* <div className="mx-auto max-w-3xl text-center">
            <span className="eyebrow !text-gold-dark">Shri Shahu Prabodhini</span>
            <p className="mt-3 text-sm text-muted">Explore study material and preparation resources from our live library.</p>
          </div> */}
          <div className="mx-auto mt-7 grid max-w-5xl gap-3 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
            <label className="flex items-center gap-2 rounded-xl border border-[#f0c99f] bg-white px-3 py-2.5 text-slate-500 shadow-[0_8px_20px_rgba(232,101,22,0.06)] focus-within:border-[#e86516] focus-within:ring-4 focus-within:ring-[#e86516]/10">
              <Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search Subject..." className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
            </label>
            {[["Material Type", type, setType, types], ["Category", category, setCategory, categoryOptions], ["Subcategory", subcategory, setSubcategory, subcategoryOptions]].map(([label, value, setter, options]) => (
              <label key={label} className="relative flex items-center rounded-xl border border-[#f0c99f] bg-white shadow-[0_8px_20px_rgba(232,101,22,0.06)] focus-within:border-[#e86516]">
                <span className="sr-only">{label}</span><select value={value} onChange={(event) => setter(event.target.value)} className="w-full appearance-none bg-transparent px-3 py-2.5 text-sm text-slate-600 outline-none"><option value="All">{label}</option>{options.filter((option) => option !== "All").map((option) => <option key={option} value={option}>{option}</option>)}</select><ChevronDown size={16} className="pointer-events-none absolute right-3 text-slate-400" />
              </label>
            ))}
          </div>
        </div>
      </section>

      <main className="container-app py-8 md:py-10">
        {purchaseError && <p role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{purchaseError}</p>}
        {purchaseSuccess && <p role="status" className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">{purchaseSuccess}</p>}
        {isAuthenticatedStudent && ownershipStatus === "error" && <p role="alert" className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Could not verify your ebook purchases. Buying is disabled to prevent a duplicate payment. <button type="button" onClick={() => setOwnershipRetry((attempt) => attempt + 1)} className="ml-1 font-bold underline">Retry</button></p>}
        {pendingAccess && <p role="alert" className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">Your payment was verified, but access activation is still pending. <button type="button" onClick={retryAccessActivation} disabled={processingEbookId !== null} className="ml-1 font-bold underline disabled:opacity-50">Retry access activation</button></p>}
        {loading && <div className="flex justify-center gap-2 py-20 text-muted"><LoaderCircle className="animate-spin" /> Loading ebooks...</div>}
        {!loading && error === "LOGIN_REQUIRED" && <div className="py-20 text-center"><p className="text-navy">Please login to browse ebooks.</p><button type="button" onClick={() => navigate("/login", { state: { next: window.location.pathname } })} className="btn-primary mt-4">Login</button></div>}
        {!loading && error && error !== "LOGIN_REQUIRED" && <div className="py-20 text-center text-red-600">{error}</div>}
        {!loading && !error && filteredMaterials.length === 0 && <div className="py-20 text-center text-muted">No ebooks found. <button type="button" onClick={resetFilters} className="font-semibold text-[#e86516] underline">Clear filters</button></div>}
        {!loading && !error && filteredMaterials.length > 0 && <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{filteredMaterials.map((material) => {
          const isFree = material.status === "free" || material.price <= 0;
          const hasAccess = isFree || (isAuthenticatedStudent && purchasedEbookIds.has(String(material.id)));
          const isPendingAccess = pendingAccess?.materialId === String(material.id);
          const purchaseDisabled = processingEbookId !== null || (isAuthenticatedStudent && ownershipStatus !== "ready") || isPendingAccess;
          const demoUrl = mediaUrl(material.demoPdf);
          const viewUrl = mediaUrl(hasAccess ? material.pdfFile : "");
          return <article key={material.id} className="group flex min-w-0 flex-col overflow-hidden rounded-[20px] border border-[#f3d1ae] bg-white shadow-[0_12px_28px_rgba(23,59,95,0.09)] transition duration-300 hover:-translate-y-1.5 hover:border-[#ed8b45] hover:shadow-[0_18px_36px_rgba(232,101,22,0.18)]">
            <div className="relative aspect-[1.42] overflow-hidden bg-[#fff0df]"><Cover material={material} />{isFree && <span className="absolute left-3 top-3 rounded-full bg-[#16a34a] px-2.5 py-1 text-[10px] font-bold uppercase text-white shadow-sm">Free</span>}</div>
            <div className="flex flex-1 flex-col bg-[linear-gradient(180deg,#fffaf4_0%,#fff_100%)] p-4">
              <div className="flex items-start justify-between gap-2"><h2 className="line-clamp-2 text-base font-black leading-5 text-[#d9570b]">{material.title}</h2><button type="button" onClick={() => navigator.share?.({ title: material.title, url: window.location.href })} className="shrink-0 text-slate-500 hover:text-[#e86516]" title="Share ebook" aria-label={`Share ${material.title}`}><Share2 size={17} /></button></div>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#a65a2b]"><span>{material.materialType}</span>{material.subcategoryName && <><span>•</span><span>{material.subcategoryName}</span></>}</div>
              <div className="mt-auto pt-4"><div className="mb-3 flex items-center gap-2 text-xs"><span className="text-slate-500 line-through">{material.mrp > 0 ? `₹${material.mrp}` : ""}</span><span className="font-bold text-[#e86516]">{isFree ? "FREE" : `₹${material.price}`}</span></div><div className="grid grid-cols-3 gap-1.5"><a href={demoUrl || undefined} target="_blank" rel="noreferrer" className={`rounded-md border px-1 py-2 text-center text-[11px] font-semibold ${demoUrl ? "border-[#f2b77e] bg-white text-[#d9570b] hover:bg-[#fff0df]" : "pointer-events-none border-slate-200 bg-slate-100 text-slate-400"}`}><Eye size={13} className="mr-0.5 inline" />Demo</a><button type="button" onClick={() => setDetails(material)} className="rounded-md border border-[#f2b77e] bg-white px-1 py-2 text-[11px] font-semibold text-[#d9570b] hover:bg-[#fff0df]"><FileText size={13} className="mr-0.5 inline" />Details</button>{hasAccess ? <a href={viewUrl || undefined} target={viewUrl ? "_blank" : undefined} rel="noreferrer" className={`rounded-md px-1 py-2 text-center text-[11px] font-semibold ${viewUrl ? "bg-[#e86516] text-white hover:bg-[#c84c0b]" : "pointer-events-none bg-slate-200 text-slate-400"}`}>View</a> : <button type="button" onClick={() => handleEbookPurchase(material)} disabled={purchaseDisabled} className="rounded-md bg-[#e86516] px-1 py-2 text-center text-[11px] font-semibold text-white hover:bg-[#c84c0b] disabled:cursor-wait disabled:opacity-60">{String(processingEbookId) === String(material.id) ? "Processing..." : isPendingAccess ? "Access pending" : isAuthenticatedStudent && ownershipStatus === "loading" ? "Checking..." : isAuthenticatedStudent && ownershipStatus === "error" ? "Unavailable" : "Buy"}</button>}</div></div>
            </div>
          </article>;
        })}</div>}
      </main>

      {details && <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#173b5f]/70 p-4" role="dialog" aria-modal="true"><div className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-2xl border border-[#f3d1ae] bg-white p-5 shadow-2xl"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-[#e86516]">{details.materialType}</p><h2 className="mt-1 text-xl font-bold text-navy">{details.title}</h2></div><button type="button" onClick={() => setDetails(null)} aria-label="Close details" className="rounded-full p-1 text-slate-500 hover:bg-[#fff0df]"><X size={20} /></button></div><dl className="mt-5 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-slate-500">Category</dt><dd className="font-semibold">{details.categoryName || "—"}</dd></div><div><dt className="text-slate-500">Subcategory</dt><dd className="font-semibold">{details.subcategoryName || "—"}</dd></div><div><dt className="text-slate-500">Price</dt><dd className="font-semibold">{details.price > 0 ? `₹${details.price}` : "FREE"}</dd></div><div><dt className="text-slate-500">Validity</dt><dd className="font-semibold">{details.validity || "—"}</dd></div></dl><p className="mt-5 whitespace-pre-wrap text-sm leading-6 text-slate-600">{details.description || "No description available."}</p><div className="mt-6 flex justify-end"><a href={mediaUrl(details.demoPdf || (details.status === "free" ? details.pdfFile : ""))} target="_blank" rel="noreferrer" className="rounded-md bg-[#e86516] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c84c0b]">Open Material</a></div></div></div>}
    </div>
  );
}
