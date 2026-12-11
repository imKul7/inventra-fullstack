import { useState } from "react";
import {
  Boxes,
  LayoutDashboard,
  Package,
  PackagePlus,
  PackageMinus,
  ScanLine,
  RefreshCcw,
  FileText,
  LogOut,
  Menu,
  X,
} from "lucide-react";

const menu = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "products", label: "Data Barang", icon: Package },
  { key: "incoming", label: "Barang Masuk", icon: PackagePlus },
  { key: "outgoing", label: "Barang Keluar", icon: PackageMinus },
  { key: "barcode", label: "Simulasi Barcode", icon: ScanLine },
  { key: "restock", label: "Rekomendasi Restock", icon: RefreshCcw },
  { key: "reports", label: "Laporan", icon: FileText },
];

export default function Sidebar({ activePage, setActivePage, onLogout }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  function selectPage(key) {
    setActivePage(key);
    setMobileOpen(false);
  }

  return (
    <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
      <div className="brand-row">
        <div className="brand">
          <div className="brand-icon">
            <Boxes size={24} />
          </div>
          <div>
            <h2>Inventra</h2>
            <span>Smart Inventory System</span>
          </div>
        </div>

        <button
          type="button"
          className="menu-toggle"
          aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <div className={`sidebar-body ${mobileOpen ? "open" : ""}`}>
        <nav className="nav" aria-label="Menu utama">
          {menu.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                className={activePage === item.key ? "active" : ""}
                onClick={() => selectPage(item.key)}
              >
                <Icon size={18} /> {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onLogout();
            }}
          >
            <LogOut size={18} /> Keluar
          </button>
        </nav>

        <div className="sidebar-footer">
          <strong>Prinsip IMK:</strong>
          <br />
          Feedback jelas, navigasi konsisten, validasi error, dan informasi stok
          mudah dikenali.
        </div>
      </div>
    </aside>
  );
}
