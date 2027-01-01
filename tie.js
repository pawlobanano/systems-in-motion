export function tie(text, lang) {
  const whole = text.replace(/(\d) (?=m?s(?!\p{L}))/gu, "$1\u00a0");
  if (lang !== "pl") return whole;
  return whole.split(" ").reduce((out, word) => out + (/(^|[^\p{L}\p{N}])[aiouwz]$/iu.test(out) ? "\u00a0" : " ") + word);
}

export function runs(text) {
  return text.split(/((?:\S+\u00a0)*\S+-\S+)/);
}

export function cut(text) {
  const last = text.lastIndexOf(" ") + 1;
  return [text.slice(0, last), text.slice(last)];
}
