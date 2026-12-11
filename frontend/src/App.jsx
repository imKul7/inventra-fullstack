import { useCallback, useEffect, useState } from "react";

import AuthService from "./services/authService";
import ProductService from "./services/productService";
import CategoryService from "./services/categoryService";
import SupplierService from "./services/supplierService";
import StockMovementService from "./services/stockMovementService";

import Sidebar from "./components/Sidebar";
import Toast from "./components/Toast";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import DataBarang from "./pages/DataBarang";
import StockForm from "./pages/StockForm";
import BarcodeScanner from "./pages/BarcodeScanner";
import Restock from "./pages/Restock";
import Laporan from "./pages/Laporan";

function readStoredUser() {
  try {
    const raw = localStorage.getItem("user");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    localStorage.removeItem("user");
    return null;
  }
}

function formatProduct(item) {
  return {
    id: item.id,
    categoryId: item.category_id,
    supplierId: item.supplier_id,
    code: item.kode_barang,
    name: item.nama_barang,
    category: item.category?.nama_kategori || "-",
    supplier: item.supplier?.nama_supplier || "-",
    buyPrice: Number(item.harga_beli ?? item.harga ?? 0),
    sellPrice: Number(item.harga ?? 0),
    stock: Number(item.stok ?? 0),
    minStock: Number(item.stok_minimum ?? 0),
    unit: item.satuan || "pcs",
    barcode: item.barcode || "",
    status: item.status || "aktif",
    description: item.deskripsi || "",
  };
}

function formatMovement(item) {
  return {
    id: item.id,
    productId: item.product_id,
    type: item.type,
    code: item.product?.kode_barang || "-",
    productName: item.product?.nama_barang || "-",
    qty: Number(item.jumlah || 0),
    date: item.tanggal || "",
    note: item.keterangan || "-",
    user: item.user?.name || "-",
  };
}

export default function App() {
  const [loggedIn, setLoggedIn] = useState(() => Boolean(localStorage.getItem("token")));
  const [user, setUser] = useState(readStoredUser);
  const [activePage, setActivePage] = useState("dashboard");

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [transactions, setTransactions] = useState([]);

  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const clearSessionState = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setLoggedIn(false);
    setUser(null);
    setActivePage("dashboard");
    setProducts([]);
    setCategories([]);
    setSuppliers([]);
    setTransactions([]);
    setLoadError("");
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      clearSessionState();
      showToast("Sesi berakhir atau tidak valid. Silakan login kembali.", "error");
    };

    window.addEventListener("inventra:unauthorized", onUnauthorized);
    return () => window.removeEventListener("inventra:unauthorized", onUnauthorized);
  }, [clearSessionState, showToast]);

  const loadProducts = useCallback(async () => {
    const data = await ProductService.getAll();
    const list = Array.isArray(data) ? data.map(formatProduct) : [];
    setProducts(list);
    return list;
  }, []);

  const loadCategories = useCallback(async () => {
    const data = await CategoryService.getAll();
    const list = Array.isArray(data) ? data : [];
    setCategories(list);
    return list;
  }, []);

  const loadSuppliers = useCallback(async () => {
    const data = await SupplierService.getAll();
    const list = Array.isArray(data) ? data : [];
    setSuppliers(list);
    return list;
  }, []);

  const loadTransactions = useCallback(async () => {
    const data = await StockMovementService.getAll();
    const list = Array.isArray(data) ? data.map(formatMovement) : [];
    setTransactions(list);
    return list;
  }, []);

  const loadMasterData = useCallback(async () => {
    try {
      setLoadingData(true);
      setLoadError("");

      const [meData] = await Promise.all([
        AuthService.me(),
        loadProducts(),
        loadCategories(),
        loadSuppliers(),
        loadTransactions(),
      ]);

      if (meData) {
        setUser(meData);
        localStorage.setItem("user", JSON.stringify(meData));
      }
    } catch (err) {
      if (err.response?.status !== 401) {
        setLoadError(
          err.response?.data?.message ||
            "Gagal terhubung ke server API. Pastikan backend Laravel berjalan."
        );
      }
    } finally {
      setLoadingData(false);
    }
  }, [loadProducts, loadCategories, loadSuppliers, loadTransactions]);

  useEffect(() => {
    if (loggedIn) {
      loadMasterData();
    }
  }, [loggedIn, loadMasterData]);

  function handleChangePage(pageName) {
    setActivePage(pageName);

    setTimeout(() => {
      const mainElement = document.querySelector(".main");
      if (mainElement) {
        mainElement.scrollTo({ top: 0, behavior: "smooth" });
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 50);
  }

  function handleLogin(userData) {
    setUser(userData);
    setLoggedIn(true);
    showToast("Login berhasil.");
  }

  async function handleLogout() {
    try {
      await AuthService.logout();
    } catch {
      // tetap bersihkan sesi lokal walau server sudah tidak menerima token
    } finally {
      clearSessionState();
      showToast("Logout berhasil.");
    }
  }

  if (!loggedIn) {
    return (
      <>
        <Login onLogin={handleLogin} />
        <Toast toast={toast} />
      </>
    );
  }

  const sharedProps = {
    user,
    products,
    loadProducts,
    categories,
    loadCategories,
    suppliers,
    loadSuppliers,
    transactions,
    loadTransactions,
    loadMasterData,
    loadingData,
    loadError,
    showToast,
    setActivePage: handleChangePage,
  };

  const renderPage = () => {
    switch (activePage) {
      case "dashboard":
        return <Dashboard {...sharedProps} />;
      case "products":
        return <DataBarang {...sharedProps} />;
      case "incoming":
        return <StockForm {...sharedProps} type="masuk" />;
      case "outgoing":
        return <StockForm {...sharedProps} type="keluar" />;
      case "barcode":
        return <BarcodeScanner {...sharedProps} />;
      case "restock":
        return <Restock {...sharedProps} />;
      case "reports":
        return <Laporan {...sharedProps} />;
      default:
        return <Dashboard {...sharedProps} />;
    }
  };

  return (
    <div className="app">
      <Sidebar
        activePage={activePage}
        setActivePage={handleChangePage}
        onLogout={handleLogout}
      />

      <main className="main">{renderPage()}</main>

      <Toast toast={toast} />
    </div>
  );
}
