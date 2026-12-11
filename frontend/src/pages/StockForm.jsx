import { useEffect, useMemo, useState } from "react";
import { Save, AlertTriangle } from "lucide-react";

import Topbar from "../components/Topbar";
import StockMovementService from "../services/stockMovementService";
import { today } from "../utils";

export default function StockForm({
  user,
  type,
  products = [],
  transactions = [],
  loadError,
  showToast,
  loadProducts,
  loadTransactions,
}) {
  const isIncoming = type === "masuk";

  const [productId, setProductId] = useState("");
  const [qty, setQty] = useState("");
  const [date, setDate] = useState(today());
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [qtyError, setQtyError] = useState("");

  useEffect(() => {
    if (products.length > 0 && !products.some((p) => String(p.id) === String(productId))) {
      setProductId(String(products[0].id));
    }
  }, [products, productId]);

  useEffect(() => {
    setQtyError("");
  }, [type, productId]);

  const selected = useMemo(() => {
    return products.find((p) => Number(p.id) === Number(productId));
  }, [products, productId]);

  async function submit(e) {
    e.preventDefault();
    setQtyError("");

    const amount = Number(qty);

    if (!selected) {
      setQtyError("Pilih barang terlebih dahulu.");
      showToast("Pilih barang yang valid.", "error");
      return;
    }

    if (!qty || Number.isNaN(amount) || !Number.isInteger(amount) || amount <= 0) {
      setQtyError("Jumlah harus berupa bilangan bulat lebih dari 0.");
      showToast("Masukkan jumlah yang valid (bilangan bulat > 0).", "error");
      return;
    }

    if (!isIncoming && amount > Number(selected.stock)) {
      const msg = `Stok tidak mencukupi. Stok tersedia: ${selected.stock} ${selected.unit}.`;
      setQtyError(msg);
      showToast(msg, "error");
      return;
    }

    const payload = {
      product_id: Number(selected.id),
      type,
      jumlah: amount,
      tanggal: date || today(),
      keterangan:
        note.trim() || (isIncoming ? "Barang masuk" : "Barang keluar"),
    };

    try {
      setLoading(true);

      await StockMovementService.create(payload);

      showToast(
        isIncoming
          ? `Barang masuk (${amount} ${selected.unit}) berhasil dicatat.`
          : `Barang keluar (${amount} ${selected.unit}) berhasil dicatat.`
      );

      setQty("");
      setNote("");
      setDate(today());

      await Promise.all([
        loadProducts ? loadProducts() : Promise.resolve(),
        loadTransactions ? loadTransactions() : Promise.resolve(),
      ]);
    } catch (error) {
      const validationErrors = error.response?.data?.errors;
      const firstError = validationErrors
        ? Object.values(validationErrors).flat()[0]
        : null;
      const message =
        firstError ||
        error.response?.data?.message ||
        "Gagal menyimpan transaksi stok.";

      setQtyError(message);
      showToast(message, "error");
    } finally {
      setLoading(false);
    }
  }

  const filteredHistory = useMemo(() => {
    return transactions.filter((t) => t.type === type);
  }, [transactions, type]);

  const parsedQty = Number(qty);
  const hasValidPreviewQty = qty !== "" && !Number.isNaN(parsedQty) && parsedQty > 0;
  const stockAfterProcess = selected
    ? hasValidPreviewQty
      ? isIncoming
        ? Number(selected.stock) + parsedQty
        : Number(selected.stock) - parsedQty
      : Number(selected.stock)
    : 0;

  return (
    <>
      <Topbar
        title={isIncoming ? "Barang Masuk" : "Barang Keluar"}
        subtitle={
          isIncoming
            ? "Catat penambahan stok dari supplier atau pembelian."
            : "Catat pengurangan stok akibat penjualan atau distribusi."
        }
        user={user}
      />

      {loadError && (
        <div className="alert error" role="alert">
          <AlertTriangle size={18} style={{ flexShrink: 0 }} />
          <span>{loadError}</span>
        </div>
      )}

      <div className="grid two-col">
        <form className="card" onSubmit={submit} noValidate>
          <div className="card-head">
            <div>
              <h2>
                {isIncoming ? "Form Barang Masuk" : "Form Barang Keluar"}
              </h2>
              <p>
                Sistem otomatis memperbarui saldo stok dan mencatat riwayat di
                database.
              </p>
            </div>
          </div>

          <div className="field">
            <label htmlFor="stock-product">Pilih Barang</label>
            <select
              id="stock-product"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
            >
              {products.length > 0 ? (
                products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} - {p.name} (Stok: {p.stock} {p.unit})
                  </option>
                ))
              ) : (
                <option value="">Tidak ada barang</option>
              )}
            </select>
          </div>

          <div className="form-grid">
            <div className="field">
              <label htmlFor="stock-qty">Jumlah</label>
              <input
                id="stock-qty"
                className="input"
                type="number"
                min="1"
                step="1"
                value={qty}
                onChange={(e) => {
                  setQty(e.target.value);
                  if (qtyError) setQtyError("");
                }}
                placeholder="0"
              />
              {qtyError && (
                <span className="field-error" role="alert">
                  {qtyError}
                </span>
              )}
            </div>

            <div className="field">
              <label htmlFor="stock-date">Tanggal</label>
              <input
                id="stock-date"
                className="input"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="stock-note">Catatan</label>
            <textarea
              id="stock-note"
              className="input"
              rows="4"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isIncoming
                  ? "Contoh: Pembelian dari supplier"
                  : "Contoh: Penjualan harian"
              }
            />
          </div>

          <button
            className={isIncoming ? "success-btn" : "primary-btn"}
            type="submit"
            disabled={loading || products.length === 0}
          >
            <Save size={18} />
            {loading ? "Menyimpan..." : "Simpan Transaksi"}
          </button>
        </form>

        <div className="card">
          <div className="card-head">
            <div>
              <h2>Preview Barang</h2>
              <p>Feedback visual saldo sebelum transaksi diproses.</p>
            </div>
          </div>

          {selected ? (
            <div className="product-detail">
              <div className="detail-row">
                <span>Kode</span>
                <strong>{selected.code}</strong>
              </div>

              <div className="detail-row">
                <span>Nama</span>
                <strong>{selected.name}</strong>
              </div>

              <div className="detail-row">
                <span>Kategori</span>
                <strong>{selected.category}</strong>
              </div>

              <div className="detail-row">
                <span>Stok Saat Ini</span>
                <strong>
                  {selected.stock} {selected.unit}
                </strong>
              </div>

              <div className="detail-row">
                <span>Stok Setelah Proses</span>
                <strong>
                  {stockAfterProcess} {selected.unit}
                </strong>
              </div>

              {!isIncoming &&
                hasValidPreviewQty &&
                parsedQty > Number(selected.stock) && (
                  <div className="alert error" role="alert">
                    <AlertTriangle size={18} style={{ flexShrink: 0 }} />
                    <span>
                      Pencegahan kesalahan: jumlah keluar ({parsedQty}) melebihi
                      stok tersedia ({selected.stock} {selected.unit}).
                    </span>
                  </div>
                )}
            </div>
          ) : (
            <div className="empty">Barang belum tersedia.</div>
          )}
        </div>
      </div>

      <div className="card" style={{ marginTop: 18 }}>
        <div className="card-head">
          <div>
            <h2>Riwayat Transaksi</h2>
            <p>
              Menampilkan transaksi{" "}
              {isIncoming ? "barang masuk" : "barang keluar"} dari database.
            </p>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Tipe</th>
                <th>Kode</th>
                <th>Barang</th>
                <th>Jumlah</th>
                <th>Catatan</th>
              </tr>
            </thead>

            <tbody>
              {filteredHistory.length > 0 ? (
                filteredHistory.map((t) => (
                  <tr key={t.id}>
                    <td>{t.date ? String(t.date).slice(0, 10) : "-"}</td>
                    <td>
                      <span className={`badge ${t.type}`}>{t.type}</span>
                    </td>
                    <td>{t.code}</td>
                    <td>{t.productName}</td>
                    <td>{t.qty}</td>
                    <td>{t.note}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6">
                    Belum ada transaksi{" "}
                    {isIncoming ? "barang masuk" : "barang keluar"}.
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
