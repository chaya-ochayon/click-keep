/** True while the user is typing text – keyboard shortcuts must stay out of the way then. */
const NON_TEXT_INPUTS = ["range", "checkbox", "radio", "button", "color", "file"];

export function isTyping(target: EventTarget | null) {
  const t = target as HTMLElement | null;
  if (!t?.closest) return false;
  if (t.closest("textarea, select, [contenteditable]")) return true;
  return t instanceof HTMLInputElement && !NON_TEXT_INPUTS.includes(t.type);
}
