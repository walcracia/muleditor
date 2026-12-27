import { DOCUMENT_FONT_IDS, isDocumentFontId, type useDocumentFont } from "../lib/documentFont";
import { text, type Locale } from "../lib/i18n";

interface DocumentFontSelectProps {
  locale: Locale;
  documentFont: ReturnType<typeof useDocumentFont>;
  disabled?: boolean;
}

export function DocumentFontSelect({ locale, documentFont, disabled }: DocumentFontSelectProps) {
  return (
    <select aria-label={text(locale, "font.label")} value={documentFont.selectedFontId}
      disabled={disabled} aria-busy={documentFont.loading}
      onChange={(event) => { if (isDocumentFontId(event.target.value)) void documentFont.selectFont(event.target.value); }}>
      {DOCUMENT_FONT_IDS.map((id) => <option key={id} value={id}>{text(locale, `font.${id}`)}</option>)}
    </select>
  );
}
