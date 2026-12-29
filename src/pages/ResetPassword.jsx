import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Lock, Eye, EyeOff, Loader2, AlertCircle, CheckCircle } from "lucide-react";
import { supabase } from "../lib/supabase";
import "./ResetPassword.css";

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const portal = searchParams.get("portal") === "admin" ? "admin" : "teacher";
  const loginPath = portal === "admin" ? "/admin/login" : "/teacher/login";

  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error || !data.session) {
        setMessage("This password reset link is invalid or has expired. Please request a new one.");
        return;
      }

      setReady(true);
    };

    checkSession();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!active) return;

        if (event === "PASSWORD_RECOVERY" && session) {
          setReady(true);
          setMessage("");
        }
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleReset = async (event) => {
    event.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setMessage("Your password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({ password });

      if (error) throw error;

      await supabase.auth.signOut();

      setSuccess(true);
      setReady(false);
    } catch (error) {
      setMessage(error.message || "Unable to update your password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="reset-password-page">
      <section className="reset-password-card">
        <div className="reset-password-logo">
          <img src="/mnhs-logo.webp" alt="MNHS Official Seal" />
        </div>

        <p className="reset-password-eyebrow">
          MARONQUILLO NATIONAL HIGH SCHOOL
        </p>

        <h1>Reset Password</h1>

        <p className="reset-password-subtitle">
          Create a new password for your portal account.
        </p>

        {success ? (
          <div className="reset-password-success">
            <CheckCircle size={35} />
            <h2>Password Updated</h2>
            <p>Your password has been changed successfully.</p>
            <button onClick={() => navigate(loginPath, { replace: true })}>
              Return to Login
            </button>
          </div>
        ) : ready ? (
          <form onSubmit={handleReset}>
            <label htmlFor="new-password">New Password</label>
            <div className="reset-password-input">
              <Lock size={18} />
              <input
                id="new-password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter new password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
              />
              <button
                type="button"
                className="reset-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <label htmlFor="confirm-password">Confirm New Password</label>
            <div className="reset-password-input">
              <Lock size={18} />
              <input
                id="confirm-password"
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
              />
            </div>

            {message && (
              <div className="reset-password-error" role="alert">
                <AlertCircle size={17} />
                <span>{message}</span>
              </div>
            )}

            <button
              type="submit"
              className="reset-password-button"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="reset-password-spinner" size={18} />
                  Updating Password...
                </>
              ) : (
                "Update Password"
              )}
            </button>
          </form>
        ) : (
          <div className="reset-password-error" role="alert">
            <AlertCircle size={17} />
            <span>{message || "Verifying your reset link..."}</span>
          </div>
        )}

        {!success && (
          <div className="reset-password-footer">
            <Link to={loginPath}>Back to Login</Link>
          </div>
        )}
      </section>
    </main>
  );
}
