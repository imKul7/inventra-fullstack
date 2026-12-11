import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Trash2, Edit3, Save, AlertTriangle, RefreshCw } from "lucide-react";

import Topbar from "../components/Topbar";
import StockBadge from "../components/StockBadge";
import ProductService from "../services/productService";

import { formatRupiah, getStockStatus } from "../utils";

const initialForm = {
  code: "",
  name: "",
  categoryId: "",
  supplierId: "",
  sellPrice: "",
  stock: "",
  minStock: "",
  unit: "pcs",
  barcode: "",
  status: "aktif",
  description: "",
};

export default function DataBarang({
  user,
  products = [],
  categories = [],
  suppliers = [],
  loadingData,
  loadError,
  loadMasterData,
  showToast,
  loadProducts,
}) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [selectedStatus, setSelectedStatus] = useState("Semua");

  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!editingId) {
      setForm((prev) => ({
        ...prev,
        categoryId: prev.categoryId || categories?.[0]?.id || "",
        supplierId: prev.supplierId || suppliers?.[0]?.id || "",
      }));
    }
  }, [categories, suppliers, editingId]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchesQuery = `${p.code} ${p.name} ${p.barcode}`
        .toLowerCase()
        .includes(query.trim().toLowerCase());

      const matchesCategory =
        selectedCategory === "Semua" || p.category === selectedCategory;

      const matchesStatus =
        selectedStatus === "Semua" || getStockStatus(p) === selectedStatus;

      return matchesQuery && matchesCategory && matchesStatus;
    });
  }, [products, query, selectedCategory, selectedStatus]);

  function reset() {
    setForm({
      ...initialForm,
      categoryId: categories?.[0]?.id || "",
      supplierId: suppliers?.[0]?.id || "",
    });
    setEditingId(null);
    setFormError("");
  }

  function generateCode() {
    const maxNum = products.reduce((max, p) => {
      const match = String(p.code || "").match(/^BRG(\d+)$/i);
      if (!match) return max;
      return Math.max(max, Number(match[1]));
    }, products.length);

    const nextNumber = maxNum + 1;

    setForm((prev) => ({
      ...prev,
      code: `BRG${String(nextNumber).padStart(3, "0")}`,
      barcode: `8990000000${String(nextNumber).padStart(3, "0")}`,
    }));
    setFormError("");
  }

  async function save(e) {
    e.preventDefault();
    setFormError("");

    const sellPriceNum = Number(form.sellPrice);
    const stockNum = Number(form.stock);
    const minStockNum = Number(form.minStock);

    if (
      !form.code.trim() ||
      !form.name.trim() ||
      !form.categoryId ||
      !form.supplierId ||
      form.sellPrice === "" ||
      (!editingId && form.stock === "") ||
      form.minStock === "" ||
      !form.unit.trim() ||
      !form.barcode.trim()
    ) {
      setFormError("Lengkapi seluruh field wajib sebelum menyimpan.");
      showToast("Lengkapi semua data barang.", "error");
      return;
    }

    if (
      Number.isNaN(sellPriceNum) ||
      sellPriceNum < 0 ||
      Number.isNaN(minStockNum) ||
      minStockNum < 0 ||
      !Number.isInteger(minStockNum)
    ) {
      setFormError("Harga jual dan stok minimum harus berupa angka >= 0 (stok minimum bilangan bulat).");
      return;
    }

    if (!editingId && (Number.isNaN(stockNum) || stockNum < 0 || !Number.isInteger(stockNum))) {
      setFormError("Stok awal harus berupa bilangan bulat >= 0.");
      return;
    }

    const payload = {
      category_id: Number(form.categoryId),
      supplier_id: Number(form.supplierId),
      kode_barang: form.code.trim(),
      nama_barang: form.name.trim(),
      deskripsi: form.description.trim() || null,
      harga: sellPriceNum,
      stok_minimum: minStockNum,
      satuan: form.unit.trim(),
      barcode: form.barcode.trim(),
      status: form.status || "aktif",
    };

    if (!editingId) {
      payload.stok = stockNum;
    }

    try {
      setSaving(true);

      if (editingId) {
        await ProductService.update(editingId, payload);
        showToast("Data barang berhasil diperbarui.");
      } else {
        await ProductService.create(payload);
        showToast("Barang baru berhasil ditambahkan.");
      }

      reset();
      await loadProducts();
    } catch (error) {
      const validationErrors = error.response?.data?.errors;
      const firstError = validationErrors
        ? Object.values(validationErrors).flat()[0]
        : null;
      const message =
        firstError ||
        error.response?.data?.message ||
        "Gagal menyimpan data barang.";

      setFormError(message);
      showToast(message, "error");
    } finally {
      setSaving(false);
    }
  }

  function edit(item) {
    setForm({
      code: item.code ?? "",
      name: item.name ?? "",
      categoryId: item.categoryId ?? "",
      supplierId: item.supplierId ?? "",
      sellPrice: item.sellPrice ?? 0,
      stock: item.stock ?? 0,
      minStock: item.minStock ?? 0,
      unit: item.unit || "pcs",
      barcode: item.barcode ?? "",
      status: item.status || "aktif",
      description: item.description ?? "",
    });

    setEditingId(item.id);
    setFormError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function remove(item) {
    const confirmed = window.confirm(
      `Yakin ingin menghapus data barang "${item.code} - ${item.name}"?`
    );

    if (!confirmed) return;

    try {
      await ProductService.delete(item.id);
      if (editingId === item.id) {
        reset();
      }
      showToast("Data barang berhasil dihapus.");
      await loadProducts();
    } catch (error) {
      const message =
        error.response?.data?.message || "Gagal menghapus data barang.";
      showToast(message, "error");
    }
  }

  return (
    <>
      <Topbar
        title="Data Barang"
        subtitle="Kelola data produk, kategori, supplier, harga, dan status stok barang dari database."
        user={user}
      />

      {loadError && (
        <div className="alert error" role="alert">
          <AlertTriangle size={18} style={{ flexShrink: 0 }} />
          <span style={{ flex: 1 }}>{loadError}</span>
          <button type="button" className="ghost-btn" onClick={loadMasterData}>
            <RefreshCw size={16} />
            Coba Lagi
          </button>
        </div>
      )}

      <div className="grid two-col">
        <form className="card" onSubmit={save} noValidate>
          <div className="card-head">
            <div>
              <h2>{editingId ? "Edit Barang" : "Tambah Barang"}</h2>
              <p>Perubahan langsung tersimpan ke database melalui Laravel API.</p>
            </div>
          </div>

          {formError && (
            <div className="alert error" role="alert">
              <AlertTriangle size={18} style={{ flexShrink: 0 }} />
              <span>{formError}</span>
            </div>
          )}

          <div className="form-grid">
            <div className="field">
              <label htmlFor="prod-code">Kode Barang</label>
              <input
                id="prod-code"
                className="input"
                value={form.code}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    code: e.target.value.toUpperCase(),
                  }))
                }
                placeholder="BRG011"
              />
            </div>

            <div className="field">
              <label htmlFor="prod-name">Nama Barang</label>
              <input
                id="prod-name"
                className="input"
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    name: e.target.value,
                  }))
                }
                placeholder="Nama produk"
              />
            </div>

            <div className="field">
              <label htmlFor="prod-category">Kategori</label>
              <select
                id="prod-category"
                value={form.categoryId}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    categoryId: e.target.value,
                  }))
                }
              >
                <option value="">Pilih kategori</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nama_kategori}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="prod-supplier">Supplier</label>
              <select
                id="prod-supplier"
                value={form.supplierId}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    supplierId: e.target.value,
                  }))
                }
              >
                <option value="">Pilih supplier</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama_supplier}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="prod-price">Harga Jual (Rp)</label>
              <input
                id="prod-price"
                className="input"
                type="number"
                min="0"
                value={form.sellPrice}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    sellPrice: e.target.value,
                  }))
                }
                placeholder="15000"
              />
            </div>

            <div className="field">
              <label htmlFor="prod-stock">
                {editingId ? "Stok Saat Ini (Terkunci)" : "Stok Awal"}
              </label>
              <input
                id="prod-stock"
                className="input"
                type="number"
                min="0"
                step="1"
                disabled={Boolean(editingId)}
                value={form.stock}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    stock: e.target.value,
                  }))
                }
              />
              {editingId && (
                <small className="field-hint">
                  Ubah stok melalui menu Barang Masuk / Keluar agar riwayat tercatat.
                </small>
              )}
            </div>

            <div className="field">
              <label htmlFor="prod-min-stock">Stok Minimum</label>
              <input
                id="prod-min-stock"
                className="input"
                type="number"
                min="0"
                step="1"
                value={form.minStock}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    minStock: e.target.value,
                  }))
                }
              />
            </div>

            <div className="field">
              <label htmlFor="prod-unit">Satuan</label>
              <input
                id="prod-unit"
                className="input"
                value={form.unit}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    unit: e.target.value,
                  }))
                }
                placeholder="pcs"
              />
            </div>

            <div className="field">
              <label htmlFor="prod-barcode">Barcode</label>
              <input
                id="prod-barcode"
                className="input"
                value={form.barcode}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    barcode: e.target.value,
                  }))
                }
                placeholder="8990000000011"
              />
            </div>

            <div className="field">
              <label htmlFor="prod-status">Status</label>
              <select
                id="prod-status"
                value={form.status}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    status: e.target.value,
                  }))
                }
              >
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>
            </div>
          </div>

          <div className="field" style={{ marginTop: 12 }}>
            <label htmlFor="prod-desc">Deskripsi</label>
            <textarea
              id="prod-desc"
              className="input"
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="Deskripsi singkat barang"
              rows="3"
            />
          </div>

          <div className="form-actions">
            <button className="primary-btn" type="submit" disabled={saving}>
              <Save size={18} />
              {saving
                ? "Menyimpan..."
                : editingId
                ? "Simpan Perubahan"
                : "Simpan Data"}
            </button>

            <button className="ghost-btn" type="button" onClick={reset}>
              {editingId ? "Batal Edit" : "Reset"}
            </button>
          </div>
        </form>

        <div className="card">
          <div className="card-head">
            <div>
              <h2>Ringkasan Sistem</h2>
              <p>Data barang terhubung langsung ke Laravel API dan database.</p>
            </div>
          </div>

          <div className="alert">
            Penambahan dan pembaruan data barang langsung memperbarui Dashboard,
            Restock, dan Laporan. Untuk menjaga integritas riwayat, perubahan
            jumlah stok dilakukan lewat menu Barang Masuk atau Barang Keluar.
          </div>

          <button
            className="primary-btn full"
            type="button"
            onClick={generateCode}
            disabled={Boolean(editingId)}
          >
            <Plus size={18} />
            Buat Kode & Barcode Otomatis
          </button>
        </div>
      </div>

      <div className="card" style={{ marginTop: 18 }}>
        <div className="toolbar">
          <div className="toolbar-left">
            <div className="search">
              <input
                className="input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari kode, nama, atau barcode..."
                aria-label="Cari kode, nama, atau barcode"
              />
            </div>

            <select
              aria-label="Filter kategori"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="Semua">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.nama_kategori}>
                  {c.nama_kategori}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter status stok"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              {["Semua", "Aman", "Menipis", "Habis"].map((s) => (
                <option key={s} value={s}>
                  {s === "Semua" ? "Semua Status" : s}
                </option>
              ))}
            </select>
          </div>

          <div className="result-chip">
            <Search size={16} />
            {filtered.length} hasil
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Kode</th>
                <th>Nama</th>
                <th>Kategori</th>
                <th>Supplier</th>
                <th>Harga Jual</th>
                <th>Stok</th>
                <th>Stok Minimum</th>
                <th>Satuan</th>
                <th>Barcode</th>
                <th>Deskripsi</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loadingData ? (
                <tr>
                  <td colSpan="12">Memuat data barang...</td>
                </tr>
              ) : filtered.length > 0 ? (
                filtered.map((p) => (
                  <tr key={p.id}>
                    <td>{p.code}</td>
                    <td>{p.name}</td>
                    <td>{p.category}</td>
                    <td>{p.supplier}</td>
                    <td>{formatRupiah(p.sellPrice)}</td>
                    <td>{p.stock}</td>
                    <td>{p.minStock}</td>
                    <td>{p.unit}</td>
                    <td>{p.barcode || "-"}</td>
                    <td>{p.description || "-"}</td>
                    <td>
                      <StockBadge item={p} />
                    </td>
                    <td>
                      <div className="action-btns">
                        <button
                          className="ghost-btn"
                          type="button"
                          aria-label={`Edit ${p.name}`}
                          onClick={() => edit(p)}
                        >
                          <Edit3 size={15} />
                        </button>

                        <button
                          className="danger-btn"
                          type="button"
                          aria-label={`Hapus ${p.name}`}
                          onClick={() => remove(p)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="12">
                    {products.length === 0
                      ? "Belum ada data barang di database."
                      : "Tidak ada barang yang cocok dengan pencarian/filter."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
