import { lazy } from "react";

// React.lazy with one automatic reload when a page chunk cannot be fetched.
// This happens after a new deployment replaces the old chunk files while a visitor still has the old page open.
const RELOAD_FLAG = "ssp_chunk_reload";

export default function lazyPage(importer) {
  return lazy(() =>
    importer()
      .then((module) => {
        sessionStorage.removeItem(RELOAD_FLAG);
        return module;
      })
      .catch((error) => {
        if (!sessionStorage.getItem(RELOAD_FLAG)) {
          sessionStorage.setItem(RELOAD_FLAG, "1");
          window.location.reload();
          return new Promise(() => {});
        }
        throw error;
      })
  );
}
