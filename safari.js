const SAFARI = /\(KHTML, like Gecko\) Version\/(\d+)[\d.]* (?:Mobile\/\w+ )?Safari\/[\d.]+$/;
const DOCK = 17;

export function safari({ userAgent, maxTouchPoints }) {
  const [, version] = userAgent.match(SAFARI) ?? [];
  const [device] = userAgent.match(/iPhone|iPad|Macintosh/) ?? [];
  if (!version || !device) return "";
  if (device !== "Macintosh") return device.toLowerCase();
  if (maxTouchPoints > 1) return "ipad";
  return version >= DOCK ? "mac" : "";
}
