import Link from "next/link";

export function AdminNav({ active }: { active: "dashboard" | "users" | "security" }) {
  return (
    <nav className="admin-nav" aria-label="Panel administratora">
      <Link className="admin-nav-brand" href="/admin/dashboard"><span aria-hidden="true">DS</span> Panel produktu</Link>
      <div className="admin-nav-links">
        <Link aria-current={active === "dashboard" ? "page" : undefined} href="/admin/dashboard">Panel</Link>
        <Link aria-current={active === "users" ? "page" : undefined} href="/admin/users">Użytkownicy</Link>
        <Link aria-current={active === "security" ? "page" : undefined} href="/admin/security">Bezpieczeństwo</Link>
      </div>
      <Link className="admin-nav-chat" href="/">Wróć do czatu <span aria-hidden="true">↗</span></Link>
    </nav>
  );
}

export function AdminDenied() {
  return <main className="app admin-shell"><section className="admin-denied"><span aria-hidden="true">!</span><p className="admin-kicker">PANEL ADMINISTRATORA</p><h1>Brak dostępu</h1><p>To miejsce jest dostępne wyłącznie dla administratorów.</p><Link href="/">Wróć do czatu</Link></section></main>;
}
