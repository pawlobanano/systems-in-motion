async function ask(url, quotes) {
  try {
    const reply = await fetch("/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url, quotes }) });
    if (reply.status !== 200) return null;
    const { found } = await reply.json();
    return Array.isArray(found) && found.length === quotes.length && found.every((value) => typeof value === "boolean") ? found : null;
  } catch {
    return null;
  }
}

export async function check(items) {
  const places = new Map();
  items.forEach((item, i) => places.set(item.url, [...(places.get(item.url) ?? []), i]));
  const results = items.map(() => "unknown");
  const groups = [...places].map(async ([url, at]) => {
    const found = await ask(url, at.map((i) => items[i].quote));
    if (found) at.forEach((i, n) => (results[i] = found[n] ? "found" : "missing"));
  });
  await Promise.all(groups);
  return results;
}
