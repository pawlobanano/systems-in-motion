export function recall(key, store = () => localStorage) {
  try {
    return store().getItem(key) ?? "";
  } catch {
    return "";
  }
}

export function load(key, allowed, fallback, store) {
  const value = recall(key, store);
  return allowed.includes(value) ? value : fallback;
}

export function save(key, value, store = () => localStorage) {
  try {
    store().setItem(key, value);
  } catch {
  }
}

export const shows = (readout, part) => readout === "both" || readout === part;

export function flip(readout, part) {
  const strip = shows(readout, "strip") !== (part === "strip");
  const labels = shows(readout, "labels") !== (part === "labels");
  return strip && labels ? "both" : strip ? "strip" : labels ? "labels" : "none";
}

export function scheme(choice, light) {
  return choice === "system" ? (light ? "light" : "dark") : choice;
}
