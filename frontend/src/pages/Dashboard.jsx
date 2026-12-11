import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Boxes,
  AlertTriangle,
  Ban,
  Layers,
  TrendingUp,
  RefreshCw,
} from "lucide-react";

import Topbar from "../components/Topbar";
import StatCard from "../components/StatCard";
import StockBadge from "../components/StockBadge";
import { getStockStatus } from "../utils";
import DashboardService from "../services/dashboardService";

const PIE_COLORS = {
  Aman: "#16a34a",
  Menipis: "#d97706",
  Habis: "#dc2626",
};

export default function Dashboard({
  user,
  products = [],
  loadError,
  loadMasterData,
  setActivePage,
}) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dashError, setDashError] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setDashError("");
      const data = await DashboardService.getSummary();
      setSummary(data);
    } catch (error) {
      if (error.response?.status !== 401) {
        setDashError(
          error.response?.data?.message ||
            "Gagal memuat ringkasan dashboard dari server."
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, products]);

  const fallbackLow = products.filter((p) => getStockStatus(p) === "Menipis").length;
  const fallbackEmpty = products.filter((p) => getStockStatus(p) === "Habis").length;
  const fallbackCategories = new Set(products.map((p) => p.category)).size;

  const totalProducts = summary?.total_products ?? products.length;
  const totalCategories = summary?.total_categories ?? fallbackCategories;
  const lowStock = summary?.low_stock ?? fallbackLow;
  const outOfStock = summary?.out_of_stock ?? fallbackEmpty;
  const totalStock =
    summary?.total_stock ??
    products.reduce((sum, p) => sum + Number(p.stock || 0), 0);

  const recentActivities = summary?.recent_activities ?? [];

  const criticalProducts = useMemo(() => {
    return products.filter((p) => getStockStatus(p) !== "Aman").slice(0, 6);
  }, [products]);

  const chartData = useMemo(() => {
    return products.slice(0, 7).map((p) => ({
      name: p.code,
      stok: Number(p.stock),
      minimum: Number(p.minStock),
    }));
  }, [products]);

  const pieData = useMemo(() => {
    return [
      {
        name: "Aman",
        value: products.filter((p) => getStockStatus(p) === "Aman").length,
      },
      {
        name: "Menipis",
        value: products.filter((p) => getStockStatus(p) === "Menipis").length,
      },
      {
        name: "Habis",
        value: products.filter((p) => getStockStatus(p) === "Habis").length,
      },
    ].filter((item) => item.value > 0);
  }, [products]);

  const activeError = loadError || dashError;

  return (
    <>
      <Topbar
        title="Dashboard Persediaan"
        subtitle="Pantau stok barang, aktivitas gudang, dan rekomendasi restock dalam satu halaman."
        user={user}
      />

      {activeError && (
        <div className="alert error" role="alert">
          <AlertTriangle size={18} style={{ flexShrink: 0 }} />
          <span style={{ flex: 1 }}>{activeError}</span>
          <button
            type="button"
            className="ghost-btn"
            onClick={() => {
              loadDashboard();
              if (loadMasterData) loadMasterData();
            }}
          >
            <RefreshCw size={16} />
            Coba Lagi
          </button>
        </div>
      )}

      <div className="grid stats">
        <StatCard
          title="Jumlah SKU Barang"
          value={loading ? "..." : totalProducts}
          icon={Boxes}
          note={`Total ${totalStock} unit di gudang`}
        />

        <StatCard
          title="Total Kategori"
          value={loading ? "..." : totalCategories}
          icon={Layers}
          note="Kategori barang aktif"
        />

        <StatCard
          title="Stok Menipis"
          value={loading ? "..." : lowStock}
          icon={AlertTriangle}
          note="Stok > 0 dan <= minimum"
        />

        <StatCard
          title="Stok Habis"
          value={loading ? "..." : outOfStock}
          icon={Ban}
          note="Stok 0, prioritas restock"
        />
      </div>

      <div className="grid two-col">
        <div className="card">
          <div className="card-head">
            <div>
              <h2>Grafik Stok vs Minimum</h2>
              <p>
                Perbandingan stok saat ini dengan batas minimum. Total unit
                persediaan: <strong>{totalStock}</strong>
              </p>
            </div>
          </div>

          {chartData.length > 0 ? (
            <div style={{ width: "100%", height: 320 }}>
              <ResponsiveContainer>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar
                    dataKey="stok"
                    name="Stok Saat Ini"
                    fill="#2563eb"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="minimum"
                    name="Stok Minimum"
                    fill="#94a3b8"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty">Belum ada data barang untuk ditampilkan pada grafik.</div>
          )}
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <h2>Status Stok</h2>
              <p>Distribusi kondisi SKU barang berdasarkan data terbaru.</p>
            </div>
          </div>

          {pieData.length > 0 ? (
            <div style={{ width: "100%", height: 240 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    outerRadius={84}
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {pieData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={PIE_COLORS[entry.name] || "#2563eb"}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="empty">Belum ada data status stok.</div>
          )}

          <button
            type="button"
            className="ghost-btn full"
            onClick={() => setActivePage("restock")}
          >
            <TrendingUp size={18} />
            Lihat Rekomendasi Restock
          </button>
        </div>
      </div>

      <div className="grid two-col">
        <div className="card">
          <div className="card-head">
            <div>
              <h2>Barang Prioritas</h2>
              <p>Barang yang stoknya menipis atau habis.</p>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Nama Barang</th>
                  <th>Stok</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {criticalProducts.length > 0 ? (
                  criticalProducts.map((p) => (
                    <tr key={p.id}>
                      <td>{p.code}</td>
                      <td>{p.name}</td>
                      <td>
                        {p.stock} {p.unit}
                      </td>
                      <td>
                        <StockBadge item={p} />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4">
                      {products.length === 0
                        ? "Belum ada data barang."
                        : "Semua stok masih dalam kondisi aman."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <h2>Aktivitas Terbaru</h2>
              <p>5 transaksi stok terakhir dari database.</p>
            </div>
          </div>

          {loading ? (
            <div className="empty">Memuat aktivitas...</div>
          ) : recentActivities.length > 0 ? (
            recentActivities.map((item) => (
              <div className="detail-row" key={item.id}>
                <span>
                  <span className={`badge ${item.type}`}>{item.type}</span>{" "}
                  {item.product?.nama_barang || "Produk tidak ditemukan"}
                </span>

                <strong>
                  {item.type === "masuk" ? "+" : "-"}
                  {item.jumlah} {item.product?.satuan || "unit"}
                </strong>
              </div>
            ))
          ) : (
            <div className="alert">
              Belum ada aktivitas transaksi stok di database.
            </div>
          )}
        </div>
      </div>
    </>
  );
}
