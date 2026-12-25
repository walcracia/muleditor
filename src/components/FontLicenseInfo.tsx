import { Info } from "lucide-react";
import type { Locale } from "../lib/i18n";
import { text } from "../lib/i18n";
import wenkaiLicense from "../assets/fonts/wenkai/OFL.txt?raw";
import sotyrLicense from "../assets/fonts/sotyr/OFL.txt?raw";
import cormorantLicense from "../assets/fonts/sotyr/Cormorant-OFL.txt?raw";

const notices = `MulEditor WenKai — converted from LXGW WenKai v1.530\nhttps://github.com/lxgw/LxgwWenKai\n\n${wenkaiLicense}\n\nMulEditor Fangsong — converted from Sotyr Fangsong v0.23-beta\nhttps://github.com/Hulenkius/sotyr\n\n${sotyrLicense}\n\nCormorant (upstream Latin glyphs)\nhttps://github.com/CatharsisFonts/Cormorant\n\n${cormorantLicense}`;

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
