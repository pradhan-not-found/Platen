/* A letter travels inside the link's #fragment, which browsers never send to a server. */

export type SharedLetter = { text: string; to?: string; from?: string };

const b64url = (bytes: Uint8Array) => {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const unb64url = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};

export function letterLink(l: SharedLetter) {
  const payload = b64url(new TextEncoder().encode(JSON.stringify({ t: l.text, o: l.to || undefined, f: l.from || undefined })));
  return `${window.location.origin}/write#letter=${payload}`;
}

export function readLetterFromHash(): SharedLetter | null {
  const m = window.location.hash.match(/letter=([A-Za-z0-9_-]+)/);
  if (!m) return null;
  try {
    const j = JSON.parse(new TextDecoder().decode(unb64url(m[1])));
    if (typeof j.t !== "string") return null;
    return { text: j.t.slice(0, 3000), to: typeof j.o === "string" ? j.o.slice(0, 40) : undefined, from: typeof j.f === "string" ? j.f.slice(0, 40) : undefined };
  } catch {
    return null;
  }
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "letter";
