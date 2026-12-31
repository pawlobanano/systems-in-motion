export const felt = [];
export const phone = { userAgent: "", userActivation: { hasBeenActive: true }, vibrate: (ms) => felt.push(ms) };
Object.defineProperty(globalThis, "navigator", { value: phone });
