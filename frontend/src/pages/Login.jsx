import { useState } from "react";
import { Boxes, CheckCircle2, ShieldCheck, Zap, AlertTriangle } from "lucide-react";
import api from "../services/api";

export default function Login({ onLogin }) {
  const [email, setEmail] = useState("admin@inventra.com");
  const [password, setPassword] = useState("password");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!email.trim() || !password) {
      setErrorMsg("Email dan password wajib diisi.");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/login", {
        email: email.trim(),
        password,
      });

      localStorage.setItem("token", response.data.token);
      localStorage.setItem("user", JSON.stringify(response.data.user));

      onLogin(response.data.user);
    } catch (error) {
      if (!error.response) {
        setErrorMsg("Tidak dapat terhubung ke server API. Pastikan backend Laravel sedang berjalan.");
      } else {
        setErrorMsg(error.response?.data?.message || "Email atau password salah.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrap">
      <section className="login-hero">
        <div className="logo-badge">
          <Boxes size={34} />
        </div>

        <div>
          <h1>Inventra</h1>

          <p>
            Sistem informasi persediaan barang dagang berbasis web dengan
            simulasi barcode dan rekomendasi restock. Dirancang untuk project
            Interaksi Manusia dan Komputer.
          </p>
        </div>

        <div className="hero-points">
          <div className="hero-point">
            <CheckCircle2 size={20} />
            Dashboard stok yang jelas dan informatif
          </div>

          <div className="hero-point">
            <Zap size={20} />
            Simulasi barcode untuk proses cepat
          </div>

          <div className="hero-point">
            <ShieldCheck size={20} />
            Validasi stok untuk mencegah kesalahan input
          </div>
        </div>
      </section>

      <section className="login-panel">
        <form className="login-card" onSubmit={submit} noValidate>
          <h2>Masuk Sistem</h2>

          <p>Login menggunakan akun yang terdaftar di database.</p>

          {errorMsg && (
            <div className="alert error" role="alert">
              <AlertTriangle size={18} style={{ flexShrink: 0 }} />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="field">
            <label htmlFor="login-email">Email</label>

            <input
              id="login-email"
              className="input"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">Password</label>

            <input
              id="login-password"
              className="input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
            />
          </div>

          <button
            className="primary-btn full"
            type="submit"
            disabled={loading}
          >
            {loading ? "Memproses..." : "Masuk ke Dashboard"}
          </button>

          <div className="demo-note">
            <strong>Akun Demo Admin</strong>
            <br />
            Email: admin@inventra.com
            <br />
            Password: password
          </div>
        </form>
      </section>
    </div>
  );
}
