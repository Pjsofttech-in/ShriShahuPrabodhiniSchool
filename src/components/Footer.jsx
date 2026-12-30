import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Phone, Mail } from "lucide-react";
import {
  FaFacebookF,
  FaInstagram,
  FaTwitter,
  FaYoutube,
  FaWhatsapp,
} from "react-icons/fa";

import { fetchFooter } from "../services/backendService";
import { useLanguage } from "../context/LanguageContext.jsx";
import pjLogo from "../asset/image.png";
import Logo from "../asset/logo.png";

export default function Footer() {
  const [footer, setFooter] = useState(null);
  const { t } = useLanguage();

  useEffect(() => {
    let active = true;
    fetchFooter()
      .then((data) => active && data && setFooter(data))
      .catch((error) => console.warn("Failed to load footer information:", error));

    return () => {
      active = false;
    };
  }, []);

  const footerData = {
    address: footer?.address ?? "",
    phone: footer?.phone ?? "",
    email: footer?.email ?? "",
    instagram: footer?.instagram ?? "",
    facebook: footer?.facebook ?? "",
    twitter: footer?.twitter ?? "",
    youtube: footer?.youtube ?? "",
    whatsapp: footer?.whatsapp ?? "",
  };

  return (
    <footer className="footer-premium relative overflow-hidden border-t border-[#e4eaf0] bg-[linear-gradient(135deg,#f5f8fa_0%,#fffaf0_48%,#edf5f9_100%)] text-navy">
      <div className="footer-glow footer-glow-gold pointer-events-none absolute -right-24 top-0 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />
      <div className="footer-glow footer-glow-blue pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-[#cfe4f0] blur-3xl" />
      <div className="footer-shimmer pointer-events-none absolute inset-x-0 top-0 h-1" />
      <div className="container-app relative py-12 md:py-14">
        <div className="grid grid-cols-2 gap-6 sm:gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div className="footer-column col-span-2 md:col-span-2 lg:col-span-1">
            <div className="mb-5 flex items-center">
              <img src={Logo} alt="Shri Shahu Prabodhini School" className="h-16 w-auto object-contain drop-shadow-[0_8px_14px_rgba(23,59,95,0.14)] md:h-[4.3rem]" />
            </div>

            <p className="max-w-xs text-sm leading-6 text-muted">
              Empowering students through the Maha Talent Scholarship Examination and quality academic guidance.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {[
                { network: "facebook", href: footerData.facebook, Icon: FaFacebookF, className: "!text-[#1877F2] hover:bg-[#1877F2] hover:border-[#1877F2]" },
                { network: "instagram", href: footerData.instagram, Icon: FaInstagram, className: "!text-[#dd2a7b] hover:bg-gradient-to-br hover:from-[#f58529] hover:via-[#dd2a7b] hover:to-[#8134af] hover:border-transparent" },
                { network: "youtube", href: footerData.youtube, Icon: FaYoutube, className: "!text-[#FF0000] hover:bg-[#FF0000] hover:border-[#FF0000]" },
                { network: "twitter", href: footerData.twitter, Icon: FaTwitter, className: "!text-[#1DA1F2] hover:bg-[#1DA1F2] hover:border-[#1DA1F2]" },
                { network: "whatsapp", href: footerData.whatsapp, Icon: FaWhatsapp, className: "!text-[#25D366] hover:bg-[#25D366] hover:border-[#25D366]" },
              ].map(({ network, href, Icon, className }) => (
                <a
                  key={network}
                  href={href || "#"}
                  aria-label={t("footer.social")}
                  className={`social-icon group flex h-11 w-11 items-center justify-center rounded-full border border-[#d9e1e8] bg-white text-muted shadow-[0_8px_18px_rgba(23,59,95,0.08)] transition-all duration-300 hover:text-white ${className}`}
                >
                  <Icon className="text-base transition-transform duration-300 group-hover:scale-110" />
                </a>
              ))}
            </div>
          </div>

          <div className="footer-column">
            <h3 className="mb-5 font-display text-base font-bold text-navy sm:text-lg">{t("footer.quickLinks")}</h3>
            <ul className="space-y-3 text-sm text-muted">
              <li><Link to="/courses" className="hover:text-gold transition">{t("nav.courses")}</Link></li>
              <li><Link to="/toppers" className="hover:text-gold transition">{t("nav.toppers")}</Link></li>
              <li><Link to="/gallery" className="hover:text-gold transition">{t("nav.gallery")}</Link></li>
              <li><Link to="/faculties" className="hover:text-gold transition">{t("nav.faculty")}</Link></li>
              <li><Link to="/download" className="hover:text-gold transition">{t("nav.downloads")}</Link></li>
              <li><Link to="/register" className="hover:text-gold transition">{t("common.registration")}</Link></li>
            </ul>
          </div>

          <div className="footer-column">
            <h3 className="mb-5 font-display text-base font-bold text-navy sm:text-lg">{t("footer.sankalpExam")}</h3>
            <ul className="space-y-3 text-sm text-muted">
              <li><Link to="/sankalp/exam-information" className="hover:text-gold transition">{t("exam.information")}</Link></li>
              <li><Link to="/sankalp/syllabus" className="hover:text-gold transition">{t("exam.syllabus")}</Link></li>
              <li><Link to="/sankalp/answer-key" className="hover:text-gold transition">{t("exam.answerKey")}</Link></li>
              <li><Link to="/sankalp/result-check" className="hover:text-gold transition">{t("exam.resultCheck")}</Link></li>
              <li><Link to="/sankalp/results-pdf" className="hover:text-gold transition">{t("exam.resultsPdf")}</Link></li>
            </ul>
          </div>

          <div className="footer-column col-span-2 lg:col-span-1">
            <h3 className="mb-5 font-display text-base font-bold text-navy sm:text-lg">{t("footer.contact")}</h3>
            <div className="space-y-4 text-sm leading-5 text-muted">
              <div className="flex items-start gap-3">
                <MapPin size={18} className="shrink-0 text-gold" />
                <span className="min-w-0 break-words">{footerData.address}</span>
              </div>

              <div className="flex items-start gap-3">
                <Phone size={18} className="shrink-0 text-gold" />
                <a href={`tel:${footerData.phone}`} className="min-h-0 min-w-0 break-words transition hover:text-gold">{footerData.phone}</a>
              </div>

              <div className="flex items-start gap-3">
                <Mail size={18} className="shrink-0 text-gold" />
                <a href={`mailto:${footerData.email}`} className="min-h-0 min-w-0 break-all transition hover:text-gold">{footerData.email}</a>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm leading-5 text-muted [&>a]:min-h-0">
              <Link to="/privacy-policy" className="hover:text-gold transition">{t("footer.privacy")}</Link>
              <Link to="/terms-and-conditions" className="hover:text-gold transition">{t("footer.terms")}</Link>
              <Link to="/refund-policy" className="hover:text-gold transition">{t("footer.refund")}</Link>
              <Link to="/contact-us" className="hover:text-gold transition">{t("footer.contactUs")}</Link>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-[#dfe7ed] bg-white/65 py-5">
        <div className="container-app flex flex-col items-center justify-center gap-2 text-center text-sm leading-5 text-muted md:flex-row md:gap-3">
          <span>© {new Date().getFullYear()} {t("footer.rights")}</span>
          <span className="hidden text-[#bdc9d2] md:block">|</span>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span>{t("footer.designedBy")}</span>
            <img src={pjLogo} alt="PJSoftTech" className="h-6 w-auto object-contain" />
            <a
              href="https://pjsofttech.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-0 font-semibold text-navy transition hover:text-gold-dark"
            >
              PJSOFTTECH Pvt. Ltd.
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}