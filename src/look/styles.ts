/** Shown in this order. The colors are in styles.css; these two are the button's. */
export const styles = [
  { id: "black", name: "Black", colors: ["#161616", "#ff7b76"] },
  { id: "white", name: "White", colors: ["#ffffff", "#ff7b76"] },
  { id: "ember", name: "Ember", colors: ["#001427", "#bf0603"] },
  { id: "midnight", name: "Midnight gold", colors: ["#001d3d", "#ffc300"] },
] as const;

/** Runs in the page before anything is drawn, so the saved style never flashes. */
export const applySavedStyle = `try {
  const saved = localStorage.style;
  if (${JSON.stringify(styles.map(({ id }) => id))}.includes(saved))
    document.documentElement.dataset.style = saved;
} catch {}`;
