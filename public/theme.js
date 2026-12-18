try {
  document.documentElement.classList.toggle(
    "app-dark",
    localStorage.getItem("rj-theme") !== "light",
  );
} catch {
  /* Storage is optional. */
}
