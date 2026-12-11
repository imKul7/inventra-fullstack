import { useEffect, useMemo, useState } from "react";
import { ScanLine, PackageCheck, RefreshCw, AlertTriangle } from "lucide-react";

import Topbar from "../components/Topbar";
import StockBadge from "../components/StockBadge";
import StockMovementService from "../services/stockMovementService";

export default function BarcodeScanner({
  user,
  products = [],
  showToast,
  loadProducts,
  loadTransactions,
}) {
  const [mode, setMode] = useState("masuk");
  const [code, setCode] = useState("");
  const [qty, setQty] = useState("1");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (products.length > 0 && !code) {
      setCode(products[0].code || products[0].barcode || "");
    }
  }, [products, code]);

  const found = useMemo(() => {
    const keyword = code.trim().toLowerCase();
    if (!keyword) return null;

    return products.find((p) => {
      const productCode = String(p.code || "").trim().toLowerCase();
      const productBarcode = String(p.barcode || "").trim().toLowerCase();
      return productCode === keyword || productBarcode === keyword;
    });
  }, [products, code]);

  async function process(e) {
    if (e) e.preventDefault();
    setErrorMsg("");

    const amount = Number(qty);

    if (!code.trim()) {
      setErrorMsg("Masukkan kode barang atau barcode.");
      showToast("Masukkan kode barang atau barcode.", "error");
      return;
    }

    if (!found) {
      setErrorMsg("Kode barang atau barcode tidak ditemukan di database.");
      showToast("Kode barang atau barcode tidak ditemukan.", "error");
      return;
    }

    if (!qty || Number.isNaN(amount) || !Number.isInteger(amount) || amount <= 0) {
      setErrorMsg("Jumlah harus berupa bilangan bulat lebih dari 0.");
      showToast("Jumlah harus berupa bilangan bulat > 0.", "error");
      return;
    }

    if (mode === "keluar" && amount > Number(found.stock)) {
      const msg = `Stok tidak mencukupi. Stok tersedia: ${found.stock} ${found.unit}.`;
      setErrorMsg(msg);
      showToast(msg, "error");
      return;
    }

    const payload = {
      product_id: Number(found.id),
      type: mode,
      jumlah: amount,
      keterangan: "Diproses melalui simulasi barcode",
    };

    try {
      setLoading(true);

      await StockMovementService.create(payload);

      showToast(
        mode === "masuk"
          ? `Simulasi barcode ${found.code} berhasil (+${amount} ${found.unit}).`
          : `Simulasi barcode ${found.code} berhasil (-${amount} ${found.unit}).`
      );

      setQty("1");

      await Promise.all([
        loadProducts ? loadProducts() : Promise.resolve(),
        loadTransactions ? loadTransactions() : Promise.resolve(),
      ]);
    } catch (error) {
      const message =
        error.response?.data?.message || "Gagal memproses simulasi barcode.";
      setErrorMsg(message);
      showToast(message, "error");
    } finally {
      setLoading(false);
    }
  }

  const parsedQty = Number(qty);
  const validQty = qty !== "" && !Number.isNaN(parsedQty) && parsedQty > 0;
  const stockAfterProcess = found
    ? validQty
      ? mode === "masuk"
        ? Number(found.stock) + parsedQty
        : Number(found.stock) - parsedQty
      : Number(found.stock)
    : 0;

  const sampleHint = products[0]
    ? `${products[0].code}${products[0].barcode ? ` atau ${products[0].barcode}` : ""}`
    : "kode barang / barcode";

  return (
    <>
      <Topbar
        title="Simulasi Barcode"
        subtitle="Input kode barang atau nomor barcode dari database untuk mensimulasikan barang masuk dan keluar."
        user={user}
      />

      <div className="scanner-box">
        <form className="scan-panel" onSubmit={process} noValidate>
          <ScanLine size={46} />

          <h2>Simulasi Input Barcode</h2>

          <p>
            Mode simulasi tanpa pemindai fisik: masukkan kode barang atau
            barcode yang terdaftar di database (contoh: {sampleHint}).
          </p>

          <div className="scan-line" />

          <div className="field">
            <label htmlFor="scan-mode" style={{ color: "#dbeafe" }}>
              Mode Transaksi
            </label>

            <select
              id="scan-mode"
              value={mode}
              onChange={(e) => {
                setMode(e.target.value);
                setErrorMsg("");
              }}
            >
              <option value="masuk">Barang Masuk</option>
              <option value="keluar">Barang Keluar</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="scan-code" style={{ color: "#dbeafe" }}>
              Kode Barang / Barcode
            </label>

            <input
              id="scan-code"
              className="input"
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              placeholder={sampleHint}
            />
          </div>

          <div className="field">
            <label htmlFor="scan-qty" style={{ color: "#dbeafe" }}>
              Jumlah
            </label>

            <input
              id="scan-qty"
              className="input"
              type="number"
              min="1"
              step="1"
              value={qty}
              onChange={(e) => {
                setQty(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
            />
          </div>

          {errorMsg && (
            <div className="alert error" role="alert">
              <AlertTriangle size={18} style={{ flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            className="primary-btn full"
            type="submit"
            disabled={loading}
          >
            <PackageCheck size={18} />
            {loading ? "Memproses..." : "Proses Barcode"}
          </button>

          <button
            className="ghost-btn full"
            type="button"
            onClick={loadProducts}
            style={{ marginTop: 10 }}
          >
            <RefreshCw size={18} />
            Refresh Data
          </button>
        </form>

        <div className="card">
          <div className="card-head">
            <div>
              <h2>Hasil Lookup</h2>
              <p>
                Pencarian langsung mencocokkan kode barang dan barcode dari
                Data Barang.
              </p>
            </div>
          </div>

          {found ? (
            <div className="product-detail">
              <div className="detail-row">
                <span>Status</span>
                <StockBadge item={found} />
              </div>

              <div className="detail-row">
                <span>Kode</span>
                <strong>{found.code}</strong>
              </div>

              <div className="detail-row">
                <span>Barcode</span>
                <strong>{found.barcode || "-"}</strong>
              </div>

              <div className="detail-row">
                <span>Nama Barang</span>
                <strong>{found.name}</strong>
              </div>

              <div className="detail-row">
                <span>Kategori</span>
                <strong>{found.category}</strong>
              </div>

              <div className="detail-row">
                <span>Supplier</span>
                <strong>{found.supplier}</strong>
              </div>

              <div className="detail-row">
                <span>Stok Saat Ini</span>
                <strong>
                  {found.stock} {found.unit}
                </strong>
              </div>

              <div className="detail-row">
                <span>Stok Minimum</span>
                <strong>
                  {found.minStock} {found.unit}
                </strong>
              </div>

              <div className="detail-row">
                <span>Stok Setelah Proses</span>
                <strong>
                  {stockAfterProcess} {found.unit}
                </strong>
              </div>

              {mode === "keluar" &&
                validQty &&
                parsedQty > Number(found.stock) && (
                  <div className="alert error" role="alert">
                    <AlertTriangle size={18} style={{ flexShrink: 0 }} />
                    <span>
                      Pencegahan kesalahan: jumlah keluar ({parsedQty}) melebihi
                      stok tersedia ({found.stock} {found.unit}).
                    </span>
                  </div>
                )}
            </div>
          ) : (
            <div className="empty">
              {code.trim()
                ? `Kode "${code.trim()}" tidak ditemukan di Data Barang.`
                : "Masukkan kode barang atau barcode untuk melihat detail."}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
