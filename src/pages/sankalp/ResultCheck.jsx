import React from "react";
import { FileText, LayoutGrid, NotebookPen, FileCheck2, ScrollText } from "lucide-react";
import { Link } from "react-router-dom";
import PageHeader from "../../components/PageHeader.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

const quickLinks = [
  { label: "Pages", to: "/sankalp/exam-information", icon: LayoutGrid },
  { label: "Test Series", to: "/sankalp/test-series", icon: NotebookPen },
  { label: "Answer Key", to: "/sankalp/answer-key", icon: FileText },
  { label: "Syllabus", to: "/sankalp/syllabus", icon: FileText },
  { label: "Result Check", to: "/sankalp/result-check", icon: FileCheck2 },
  { label: "Result PDF", to: "/sankalp/results-pdf", icon: ScrollText },
];

export default function ResultCheck() {
  const { user } = useAuth();
  const isStudent = user?.role === "student";
  const target = "/student/profile";

  return (
    <div>
      <PageHeader title="Result Check" crumb="Result Check" />

      <section className="bg-cream/60 pb-10 pt-0 md:pb-12 md:pt-0">
        <div className="container-app max-w-3xl">
          <div className="mb-6 flex flex-wrap gap-2">
            {quickLinks.map(({ label, to, icon: Icon }) => (
              <Link
                key={label}
                to={to}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all duration-300 ${
                  to === "/sankalp/result-check"
                    ? "border-gold bg-gold text-white shadow-[0_10px_20px_rgba(255,109,0,0.14)]"
                    : "border-slate-200 bg-white text-navy hover:border-gold hover:text-gold-dark"
                }`}
              >
                <Icon size={14} />
                {label}
              </Link>
            ))}
          </div>

          <div className="rounded-[26px] border border-black/5 bg-white p-4 shadow-[0_14px_40px_rgba(11,37,69,0.06)] md:p-6">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
              <h3 className="mb-2 text-lg font-bold text-navy">Check your result</h3>
              <p className="mb-5 text-sm text-muted">
                {isStudent
                  ? "Your exam results are available under “My Result” in your student dashboard."
                  : "Please log in to view your result. Results are shown only to the student who took the exam."}
              </p>
              {isStudent ? (
                <Link to={target} className="btn-primary inline-flex"><FileCheck2 size={16} /> Open My Results</Link>
              ) : (
                <Link to="/login" state={{ next: target }} className="btn-primary inline-flex"><FileCheck2 size={16} /> Login to View Result</Link>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
