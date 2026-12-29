"use client";

import { useMemo, useState } from "react";

type Account = { id: string; email: string; createdAt: string; lastSignInAt: string | null; bannedUntil: string | null; conversationCount: number; tokens7d: number; tokensToday: number; blockedAttempts: number };
const formatter = new Intl.DateTimeFormat("pl-PL", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Warsaw" });
const formatDate = (value: string | null) => value ? formatter.format(new Date(value)) : "—";

export function UserTable({ accounts }: { accounts: Account[] }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"tokens7d" | "tokensToday">("tokens7d");
  const [busy, setBusy] = useState<string | null>(null);
  const filtered = useMemo(() => accounts.filter((account) => account.email.toLocaleLowerCase("pl-PL").includes(query.trim().toLocaleLowerCase("pl-PL")))
    .sort((a, b) => b[sort] - a[sort]), [accounts, query, sort]);

  async function changeBan(account: Account, banned: boolean) {
    const action = banned ? "odblokować" : "zablokować";
    if (!window.confirm(`Czy na pewno chcesz ${action} konto ${account.email}?`)) return;
    setBusy(account.id);
    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(account.id)}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: banned ? "unban" : "ban" }), cache: "no-store",
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        window.alert(result.error ?? "Nie udało się zmienić stanu konta.");
        return;
      }
      window.location.reload();
    } catch {
      window.alert("Nie udało się połączyć z panelem. Spróbuj ponownie.");
    } finally { setBusy(null); }
  }

  return <>
    <div className="admin-users-controls"><label className="admin-search"><span>Szukaj konta</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="adres e-mail" /></label>
      <label className="admin-sort"><span>Sortuj według</span><select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}><option value="tokens7d">Tokeny · 7 dni</option><option value="tokensToday">Tokeny · dziś</option></select></label>
      <p>{filtered.length} {filtered.length === 1 ? "konto" : "kont"}</p>
    </div>
    <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>E-mail</th><th>Założono</th><th>Ostatnie logowanie</th><th>Rozmowy</th><th>Tokeny · 7 dni</th><th>Tokeny · dziś</th><th>Zablokowane próby</th><th>Stan</th><th>Akcja</th></tr></thead>
      <tbody>{filtered.map((account) => {
        const banned = Boolean(account.bannedUntil && Date.parse(account.bannedUntil) > Date.now());
        return <tr key={account.id}><td className="admin-user-email">{account.email}</td><td>{formatDate(account.createdAt)}</td><td>{formatDate(account.lastSignInAt)}</td><td>{account.conversationCount.toLocaleString("pl-PL")}</td><td>{account.tokens7d.toLocaleString("pl-PL")}</td><td>{account.tokensToday.toLocaleString("pl-PL")}</td><td>{account.blockedAttempts.toLocaleString("pl-PL")}</td><td><span className={`admin-status ${banned ? "is-banned" : ""}`}><i />{banned ? "Zablokowane" : "Aktywne"}</span></td><td><button className={`admin-ban-button ${banned ? "is-unban" : ""}`} disabled={busy === account.id} onClick={() => changeBan(account, banned)}>{busy === account.id ? "Zapisuję…" : banned ? "Odblokuj" : "Zablokuj"}</button></td></tr>;
      })}</tbody>
    </table>{filtered.length === 0 && <p className="admin-table-empty">Nie znaleziono konta dla tego adresu.</p>}</div>
  </>;
}
