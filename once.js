export function once(make) {
  let made;
  return () => (made ??= make());
}
