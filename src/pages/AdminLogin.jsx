
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { supabase } from "../lib/supabase";
import "./AdminLogin.css";

const SCHOOL_LOGO = "/mnhs-logo.webp";

export default function AdminLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) throw loginError;

      const userId = data.user.id;

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, role")
        .eq("id", userId)
        .maybeSingle();

      if (profileError) {
        throw new Error(
          `Profile lookup failed: ${profileError.message}`
        );
      }

      if (!profile) {
        throw new Error(
          "No profile record found for this account."
        );
      }

      const allowedRoles = ["super_admin", "admin"];

      if (!allowedRoles.includes(profile.role?.trim())) {
        throw new Error(
          `Access denied. Current role: ${profile.role || "No role assigned"}.`
        );
      }

      navigate("/admin/dashboard");
    } catch (err) {
      console.error("Admin login error:", err);

      setError(err.message || "Unable to log in.");

      if (
        err.message?.includes("Access denied") ||
        err.message?.includes("No profile record")
      ) {
        await supabase.auth.signOut();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="admin-login-page">
      <form className="admin-login-card" onSubmit={handleLogin}>
        <div className="admin-icon">
          <img
            src={SCHOOL_LOGO}
            alt="Maronquillo National High School Logo"
            className="admin-login-logo"
          />
        </div>

        <p className="admin-eyebrow">
          MNHS • SHS DEPARTMENT
        </p>

        <h1>Admin Portal</h1>

        <p className="admin-description">
          Sign in to manage the Senior High School portal.
        </p>

        <label htmlFor="admin-email">
          Email Address
        </label>

        <input
          id="admin-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your admin email"
          autoComplete="username"
          required
        />

        <label htmlFor="admin-password">
          Password
        </label>

        <input
          id="admin-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          autoComplete="current-password"
          required
        />

        {error && (
          <p className="admin-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="admin-spinner" size={18} />
              Signing in...
            </>
          ) : (
            "Sign In"
          )}
        </button>

        <p className="admin-footer">
          Authorized personnel only.
        </p>
      </form>
    </main>
  );
}
