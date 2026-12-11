export default function Topbar({ title, subtitle, user }) {
  const displayName = user?.name || "Admin Gudang";
  const displayMeta = user?.email || user?.role || "Sistem Inventori";
  const initial = displayName.trim().charAt(0).toUpperCase() || "A";

  return (
    <header className="topbar">
      <div className="page-title">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="user-chip">
        <div className="avatar" aria-hidden="true">{initial}</div>
        <div>
          <strong>{displayName}</strong>
          <br />
          <span style={{ color: "#64748b", fontSize: 12 }}>{displayMeta}</span>
        </div>
      </div>
    </header>
  );
}
