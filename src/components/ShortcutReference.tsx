import { Fragment, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { text, type Locale } from "../lib/i18n";
import { keyCaps, matchesQuery, shortcutGroups, shortcutList, type ShortcutGroup } from "../lib/shortcuts";

const groups = Object.keys(shortcutGroups) as ShortcutGroup[];

export function ShortcutReference({ locale }: { locale: Locale }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const matches = shortcutList.filter((row) => (!group || row.group === group) && matchesQuery(row, query, locale));
  const t = (key: Parameters<typeof text>[1]) => text(locale, key);

  function clear(all = false) {
    setQuery("");
    if (all) setGroup("");
    input.current?.focus();
  }

  return <>
    <div className="shortcutFilters">
      <div className="shortcutSearch">
        <Search size={16} aria-hidden="true" />
        <input ref={input} autoComplete="off" spellCheck={false} aria-label={t("keys.search")}
          value={query} onChange={(event) => setQuery(event.currentTarget.value)} placeholder={t("keys.search")} />
        {query && <button type="button" aria-label={t("keys.clear")} onClick={() => clear()}><X size={15} /></button>}
      </div>
      <select aria-label={t("keys.group")} value={group} onChange={(event) => setGroup(event.currentTarget.value)}>
        <option value="">{t("keys.all")}</option>
        {groups.map((id) => <option key={id} value={id}>{shortcutGroups[id][locale]}</option>)}
      </select>
    </div>
    <div className="shortcutResults" key={group + "/" + query} tabIndex={0} role="region" aria-label={t("settings.shortcuts")}>
      {groups.map((id) => {
        const items = matches.filter((row) => row.group === id);
        if (!items.length) return null;
        return <section key={id}>
          <h4>{shortcutGroups[id][locale]}</h4>
          <dl>
            {items.map((row) => <div className="shortcutRow" key={row.id}>
              <dt>{row[locale]}</dt>
              <dd>
                {row.keys.map((chord, index) => <Fragment key={chord}>
                  {index > 0 && <span className="shortcutOr">{t("keys.alternative")}</span>}
                  <span className="shortcutKeys">
                    {keyCaps(chord).map((key) => <kbd key={key}>{key}</kbd>)}
                  </span>
                </Fragment>)}
              </dd>
            </div>)}
          </dl>
        </section>;
      })}
      {!matches.length && <div className="shortcutEmpty">
        <p>{t("keys.none")}</p>
        <button type="button" onClick={() => clear(true)}>{t("keys.reset")}</button>
      </div>}
    </div>
    <footer className="shortcutSummary">
      <span role="status">{text(locale, "keys.count", { count: matches.length })}</span>
      <span>{t("keys.browser")}</span>
    </footer>
  </>;
}
