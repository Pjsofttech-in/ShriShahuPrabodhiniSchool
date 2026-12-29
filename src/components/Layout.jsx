import React, { Suspense, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import FloatingActions from "./FloatingActions.jsx";

function RouteFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center" role="status" aria-label="Loading">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-gold/30 border-t-gold" />
    </div>
  );
}

// Tells the layout that the lazily loaded page is on screen, so the scroll-reveal setup can run on its content.
function RouteReady({ onReady }) {
  useEffect(() => { onReady(); }, []);
  return null;
}

export default function Layout() {
  const location = useLocation();
  const [pageReadyTick, setPageReadyTick] = useState(0);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    const revealItems = document.querySelectorAll(
      "main section, main .card, main h2, main h3, main form, main table"
    );

    revealItems.forEach((item, index) => {
      item.classList.add("scroll-reveal");
      item.style.setProperty("--reveal-delay", `${Math.min(index % 5, 4) * 70}ms`);
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -45px" }
    );

    revealItems.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [location.pathname, pageReadyTick]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div aria-hidden="true" className="h-16 md:h-[92px] xl:h-[108px]" />
      <main key={location.pathname} className="flex-1 page-transition">
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
          <RouteReady onReady={() => setPageReadyTick((tick) => tick + 1)} />
        </Suspense>
      </main>
      {location.pathname !== "/login" && <Footer />}
      <FloatingActions />
    </div>
  );
}
