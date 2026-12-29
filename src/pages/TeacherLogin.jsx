
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle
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

        <h1>Teacher Portal</h1>

        <p className="teacher-login-subtitle">
          Sign in to access your teacher account.
        </p>

        {message && (
          <div className="teacher-login-error" role="alert">
            <AlertCircle size={17} />
            <span>{message}</span>
          </div>
        )}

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
