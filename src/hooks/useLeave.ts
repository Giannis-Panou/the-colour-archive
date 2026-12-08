import { useLocation, useNavigate } from "react-router";

/** Whether this page was reached from elsewhere in the app, rather than opened directly. */
export function useCameFromApp() {
  return useLocation().key !== "default";
}

/**
 * Leaves a mix's, recipe's or paint's page: back to wherever it was opened from, as the browser's
 * own Back would, or to `fallback` when the page was opened directly.
 */
export function useLeave(fallback: string) {
  const cameFromApp = useCameFromApp();
  const navigate = useNavigate();
  return () => (cameFromApp ? navigate(-1) : navigate(fallback, { replace: true }));
}
