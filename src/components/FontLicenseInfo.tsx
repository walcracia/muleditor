import { Info } from "lucide-react";
import type { Locale } from "../lib/i18n";
import { text } from "../lib/i18n";
import { fontNotices } from "../lib/fontNotices";

const notices = fontNotices();

export function FontLicenseInfo({ locale }: { locale: Locale }) {
  return <details className="statusFontInfo" onKeyDown={(event) => {
    if (event.key !== "Escape") return;
    event.currentTarget.open = false;
    event.currentTarget.querySelector("summary")?.focus();
  }}>
    <summary aria-label={text(locale, "font.licenses")} title={text(locale, "font.licenses")}>
      <Info size={13} aria-hidden="true" />
    </summary>
    <div className="fontLicenseContent">
      <strong>{text(locale, "font.licenses")}</strong>
      <p>{text(locale, "font.attribution")}</p>
      <textarea readOnly aria-label={text(locale, "font.licenseText")} value={notices} spellCheck={false} />
    </div>
  </details>;
}
