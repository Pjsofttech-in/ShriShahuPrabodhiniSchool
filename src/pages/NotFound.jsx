import React from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext.jsx";

export default function NotFound() {
  const { t } = useLanguage();

  return (
    <section className="section-pad">
      <div className="container-app max-w-xl text-center">
        <p className="font-display text-6xl font-bold text-gold md:text-7xl">404</p>
        <h1 className="mt-4 font-display text-2xl font-bold text-navy md:text-3xl">{t("notFound.title")}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted md:text-base">{t("notFound.body")}</p>
        <Link to="/" className="btn-primary mt-8 inline-flex">{t("nav.home")}</Link>
      </div>
    </section>
  );
}
