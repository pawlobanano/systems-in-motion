export function swapped(owner, other) {
  const swap = () => {
    const own = Object.fromEntries(Object.keys(other).map((name) => [name, owner[name]]));
    Object.assign(owner, other);
    return (other = own);
  };
  swap();
  return swap;
}
