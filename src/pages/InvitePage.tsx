import { useEffect, useState, useSyncExternalStore } from "react";
import { useParams } from "react-router-dom";
import appIcon from "../assets/App Icon.png?icon";
import appStoreBadge from "../assets/app-store-badge.svg";
import { APP_STORE_URL } from "../seo";
import { appUrl, copyInvite, inviteCodeOf, previewInvite, type InvitePreview } from "../invite";

const noChanges = () => () => undefined;

// False while the page attaches to its built HTML, so it matches it; true from
// then on, in the browser.
const useInBrowser = () =>
  useSyncExternalStore(
    noChanges,
    () => true,
    () => false,
  );

const isIPhone = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  // iPads ask for the Mac version of pages.
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

// A cup's invite link, /c/CODE, where it doesn't open the app: who sent it and
// what it is, then Apple's App Store badge, which copies the link on the way
// for the app's Paste, or the app itself if it's there. Built once without a
// code (scripts/prerender.mjs), so the code is read once it's in the browser.
export function InvitePage() {
  const { code: param } = useParams();
  const inBrowser = useInBrowser();
  // Undefined until it's read; null if it isn't a code.
  const code = inBrowser ? inviteCodeOf(param) : undefined;
  const onIPhone = inBrowser ? isIPhone() : true;
  // Undefined until it's in; null if the link doesn't work any more.
  const [preview, setPreview] = useState<InvitePreview | null | undefined>(undefined);

  useEffect(() => {
    if (!code) return;
    let live = true;
    previewInvite(code)
      .then((value) => {
        if (live) setPreview(value);
      })
      // Unreachable: the page still offers the app.
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [code]);

  const gone = code === null || preview === null;
  const full = preview?.state === "full";
  const works = Boolean(code) && !gone && !full;

  return (
    <main className="inner-page invite-page">
      <div className="hero-identity">
        <img src={appIcon} alt="HabitBase" className="app-icon" width={56} height={56} />
        <div className="hero-identity-text">
          <span className="hero-app-name">HabitBase</span>
          <span className="hero-app-sub">Habit Tracker</span>
        </div>
      </div>

      <h1>
        {gone
          ? "This invite link doesn't work any more"
          : full
            ? "This Step Cup is full"
            : preview
              ? `${preview.creatorName} invited you to a ${preview.kindName}`
              : "You're invited to a Step Cup"}
      </h1>
      <p>
        {gone
          ? "Ask whoever sent it for a new one, or start your own in HabitBase."
          : full
            ? "It can have up to 10 people. Start your own in HabitBase."
            : "Each day is a race to walk the most, with your steps from Apple Health. HabitBase is free on iPhone."}
      </p>

      {/* Apple's own badge, as they supply it (App Store marketing guidelines). */}
      <a
        className="app-store-badge"
        href={APP_STORE_URL}
        target="_blank"
        rel="noreferrer"
        onClick={() => {
          if (works && code) copyInvite(code);
        }}
      >
        <img src={appStoreBadge} alt="Download on the App Store" width={144} height={48} />
      </a>

      {works ? (
        <p className="invite-note">
          {onIPhone
            ? "Once it's installed, open HabitBase and tap Paste to join."
            : "HabitBase is on iPhone. Open this link on your iPhone to join."}
        </p>
      ) : null}
      {works && code && onIPhone ? (
        <p className="invite-note">
          Already have the app? <a href={appUrl(code)}>Open in HabitBase</a>
        </p>
      ) : null}
    </main>
  );
}
