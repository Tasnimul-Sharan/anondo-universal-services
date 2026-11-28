export function notifyJobsChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("recruitment:jobs-changed"));
  try {
    localStorage.setItem("recruitment:jobs-changed", String(Date.now()));
  } catch {
    // Ignore storage quota or private mode restrictions.
  }
}
