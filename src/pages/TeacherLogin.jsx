import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  CheckCircle,
  ArrowLeft
} from "lucide-react";

import { supabase } from "../lib/supabase";
import "./TeacherLogin.css";

export default function TeacherLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [mode, setMode] = useState("login");
  const [resetSent, setResetSent] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();

    setLoading(true);
    setMessage("");

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password
      });

      if (error) throw error;

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, role")
        .eq("id", data.user.id)
        .single();

      if (profileError) {
        await supabase.auth.signOut();
        throw profileError;
      }

      if (profile.role !== "teacher") {
        await supabase.auth.signOut();

        throw new Error(
          "This account is not authorized to access the Teacher Portal."
        );
      }

      navigate("/teacher/dashboard", { replace: true });

    } catch (error) {
      console.error("Teacher login error:", error);
      setMessage(error.message || "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (event) => {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setResetSent(false);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        {
          redirectTo: `${window.location.origin}/reset-password?portal=teacher`
        }
      );

      if (error) throw error;

      setResetSent(true);

    } catch (error) {
      console.error("Teacher password reset error:", error);
      setMessage(
        error.message || "Unable to process your password reset request."
      );
    } finally {
      setLoading(false);
    }
  };

  const openForgotPassword = () => {
    setMessage("");
    setResetSent(false);
    setMode("forgot");
  };

  const backToLogin = () => {
    setMessage("");
    setResetSent(false);
    setMode("login");
  };

  return (
    <main className="teacher-login-page">
      <section className="teacher-login-card">

        <div className="teacher-login-logo">
          <img
            src="/mnhs-logo.webp"
            alt="Maronquillo National High School Official Seal"
          />
        </div>

        <p className="teacher-login-eyebrow">
          MARONQUILLO NATIONAL HIGH SCHOOL
        </p>

        <h1>
          {mode === "login" ? "Teacher Portal" : "Forgot Password"}
        </h1>

        <p className="teacher-login-subtitle">
          {mode === "login"
            ? "Sign in to access your teacher account."
            : "Enter your registered email address to receive a password reset link."}
        </p>

        {message && (
          <div className="teacher-login-error" role="alert">
            <AlertCircle size={17} />
            <span>{message}</span>
          </div>
        )}

        {resetSent ? (
          <div className="teacher-reset-success" role="status">
            <CheckCircle size={30} />

            <h2>Check Your Email</h2>

            <p>
              If an account exists for that email address, a password reset
              link has been sent. Please check your inbox and spam folder.
            </p>

            <button
              type="button"
              className="teacher-login-button"
              onClick={backToLogin}
            >
              Back to Login
            </button>
          </div>
        ) : mode === "forgot" ? (
          <form onSubmit={handleForgotPassword}>

            <label htmlFor="teacher-email">
              Registered Email Address
            </label>

            <div className="teacher-login-input">
              <Mail size={18} />

              <input
                id="teacher-email"
                type="email"
                placeholder="Enter your registered email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <button
              type="submit"
              className="teacher-login-button"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2
                    size={18}
                    className="teacher-login-spinner"
                  />
                  Sending Reset Link...
                </>
              ) : (
                "Send Reset Link"
              )}
            </button>

            <button
              type="button"
              className="teacher-forgot-back"
              onClick={backToLogin}
            >
              <ArrowLeft size={16} />
              Back to Login
            </button>

          </form>
        ) : (
          <form onSubmit={handleLogin}>

            <label htmlFor="teacher-email">
              Email Address
            </label>

            <div className="teacher-login-input">
              <Mail size={18} />

              <input
                id="teacher-email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="username"
                required
              />
            </div>

            <label htmlFor="teacher-password">
              Password
            </label>

            <div className="teacher-login-input">
              <Lock size={18} />

              <input
                id="teacher-password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />

              <button
                type="button"
                className="teacher-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={
                  showPassword ? "Hide password" : "Show password"
                }
              >
                {showPassword ? (
                  <EyeOff size={18} />
                ) : (
                  <Eye size={18} />
                )}
              </button>
            </div>

            <div className="teacher-forgot-wrapper">
              <button
                type="button"
                className="teacher-forgot-link"
                onClick={openForgotPassword}
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              className="teacher-login-button"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2
                    size={18}
                    className="teacher-login-spinner"
                  />
                  Signing In...
                </>
              ) : (
                "Sign In"
              )}
            </button>

          </form>
        )}

        <div className="teacher-login-footer">
          <Link to="/">
            Back to Main Website
          </Link>

          <p>Authorized teachers only.</p>
        </div>

      </section>
    </main>
  );
}
