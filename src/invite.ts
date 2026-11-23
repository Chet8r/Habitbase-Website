// A cup's invite link, https://www.habitbase.co.uk/c/CODE: what it opens, from
// the app's server, and handing it on to the app. iPhones with HabitBase open
// these links in it (public/.well-known/apple-app-site-association), so this
// page is for everyone else: in-app browsers, and phones without it yet.

import { SITE_URL } from "./seo";

// The app's server, with the public key the app itself ships with: it can
// only call what anyone signed out can.
const SUPABASE_URL = "https://hzlmhbfrcglsgzomvcey.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_xP96f6V6KeeK60yezUJuIw_xm18DugO";

// As the app makes them: 10 of the 31 characters that can't be mixed up.
const CODE = /^[2-9A-HJKMNP-Z]{10}$/;

export const inviteCodeOf = (value: string | undefined) => {
  const code = value?.trim().toUpperCase() ?? "";
  return CODE.test(code) ? code : null;
};

export const inviteUrl = (code: string) => `${SITE_URL}/c/${code}`;

/** Opens the app where it's installed, from browsers that won't open the link in it. */
export const appUrl = (code: string) => `com.chet8r.habitbase://c/${code}`;

export interface InvitePreview {
  creatorName: string;
  kindName: string;
  /** "full": no room left. */
  state: "open" | "full" | "joined";
}

/** What the link opens, or null if it doesn't work any more. Throws if the server can't be reached. */
export async function previewInvite(code: string): Promise<InvitePreview | null> {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/preview_challenge_link`, {
    method: "POST",
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ p_code: code }),
  });
  if (!response.ok) throw new Error(`preview_challenge_link: ${response.status}`);
  const rows: unknown = await response.json();
  const row: unknown = Array.isArray(rows) ? rows[0] : null;
  if (typeof row !== "object" || row === null) return null;
  const { creator_name, kind_name, state } = row as Record<string, unknown>;
  if (state !== "open" && state !== "full" && state !== "joined") return null;
  const text = (value: unknown, fallback: string) =>
    typeof value === "string" && value.trim() ? value.trim() : fallback;
  return {
    creatorName: text(creator_name, "Someone"),
    kindName: text(kind_name, "Step Cup"),
    state,
  };
}

/**
 * Copies the link for the app to paste once it's installed (Paste on its first
 * screen). As a link as well as text where Safari can, so the app can tell
 * there's a link without asking to read it. Call it straight from the tap:
 * Safari only lets a tap copy.
 */
export function copyInvite(code: string) {
  const link = inviteUrl(code);
  const clipboard = typeof navigator === "undefined" ? undefined : navigator.clipboard;
  if (!clipboard) return;
  const item = (globalThis as { ClipboardItem?: { supports?: (type: string) => boolean } })
    .ClipboardItem;
  if (item?.supports?.("text/uri-list") && typeof clipboard.write === "function") {
    void clipboard
      .write([
        new ClipboardItem({
          "text/plain": new Blob([link], { type: "text/plain" }),
          "text/uri-list": new Blob([link], { type: "text/uri-list" }),
        }),
      ])
      .catch(() => undefined);
    return;
  }
  // Nothing to paste otherwise: tapping the link again opens the app once it's in.
  void clipboard.writeText(link).catch(() => undefined);
}
