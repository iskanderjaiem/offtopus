// Turns an extension on or off. Everything Offtopus does goes through here: whatever Chrome reports
// without having been asked for here was changed somewhere else.

const asked = new Map(); // { id: { on, at } }

export function turn(id, on) {
  asked.set(id, { on, at: Date.now() });
  return chrome.management.setEnabled(id, on);
}

export function wasAsked(id, on) {
  const last = asked.get(id);
  return last?.on === on && Date.now() - last.at < 10000;
}
