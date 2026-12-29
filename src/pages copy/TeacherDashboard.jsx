
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  QrCode,
  History,
  UserRound,
  LogOut,
  Loader2,
  ShieldCheck,
  Menu,
  X,
  Clock,
  RefreshCw,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

import { Html5QrcodeScanner } from "html5-qrcode";
import { supabase } from "../lib/supabase";
import "./TeacherDashboard.css";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const scannerRef = useRef(null);
  const scanBusyRef = useRef(false);

  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [teacher, setTeacher] = useState(null);

  const [activeTab, setActiveTab] = useState("overview");
  const [menuOpen, setMenuOpen] = useState(false);

  const [error, setError] = useState("");
  const [scannerMessage, setScannerMessage] = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [scanning, setScanning] = useState(false);

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function verifyTeacher() {
      try {
        const { data: userData, error: userError } =
          await supabase.auth.getUser();

        if (userError || !userData?.user) {
          navigate("/teacher/login", { replace: true });
          return;
        }

        const { data: profile, error: profileError } =
          await supabase
            .from("profiles")
            .select("id, full_name, role")
            .eq("id", userData.user.id)
            .single();

        if (profileError) throw profileError;

        if (profile.role !== "teacher") {
          await supabase.auth.signOut();
          navigate("/teacher/login", { replace: true });
          return;
        }

        if (mounted) {
          setTeacher({
            ...profile,
            email: userData.user.email || ""
          });
        }
      } catch (err) {
        console.error("Teacher verification error:", err);
        if (mounted) {
          setError(err.message || "Unable to verify teacher account.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    verifyTeacher();

    return () => {
      mounted = false;
    };
  }, [navigate]);

  const loadHistory = useCallback(async () => {
    if (!teacher?.id) return;

    setHistoryLoading(true);
    setError("");

    try {
      const { data, error: historyError } = await supabase
        .from("attendance")
        .select(`
          id,
          student_id,
          attendance_date,
          time_in,
          created_at
        `)
        .eq("teacher_id", teacher.id)
        .order("time_in", { ascending: false })
        .limit(100);

      if (historyError) throw historyError;

      const records = data || [];
      const studentIds = [
        ...new Set(records.map((record) => record.student_id))
      ];

      let studentMap = {};

      if (studentIds.length > 0) {
        const { data: students, error: studentsError } =
          await supabase.rpc("get_student_names_for_teacher", {
            p_student_ids: studentIds
          });

        if (studentsError) throw studentsError;

        studentMap = Object.fromEntries(
          (students || []).map((student) => [
            student.id,
            student
          ])
        );
      }

      setHistory(
        records.map((record) => ({
          ...record,
          student: studentMap[record.student_id] || null
        }))
      );
    } catch (err) {
      console.error("Attendance history error:", err);
      setError(err.message || "Unable to load attendance history.");
    } finally {
      setHistoryLoading(false);
    }
  }, [teacher?.id]);

  useEffect(() => {
    if (activeTab === "history" && teacher?.id) {
      loadHistory();
    }
  }, [activeTab, teacher?.id, loadHistory]);

  const processQRCode = useCallback(async (decodedText) => {
    if (scanBusyRef.current) return;

    scanBusyRef.current = true;
    setScanning(true);
    setScannerMessage("");
    setScanResult(null);

    try {
      let qrData;

      try {
        qrData = JSON.parse(decodedText);
      } catch {
        throw new Error("Invalid QR code. Please scan an MNHS student QR code.");
      }

      if (
        qrData?.type !== "MNHS_STUDENT" ||
        typeof qrData.studentId !== "string" ||
        !UUID_REGEX.test(qrData.studentId)
      ) {
        throw new Error("This is not a valid MNHS student QR code.");
      }

      const { data, error: rpcError } = await supabase.rpc(
        "record_student_time_in",
        {
          p_student_id: qrData.studentId
        }
      );

      if (rpcError) throw rpcError;

      const result = Array.isArray(data) ? data[0] : data;

      if (!result) {
        throw new Error("No attendance response was received.");
      }

      setScanResult({
        success: result.success === true,
        message: result.message || "Attendance could not be recorded.",
        studentId: qrData.studentId,
        timeIn: result.time_in || null
      });

      setScannerMessage(
        result.success
          ? "Attendance successfully recorded."
          : result.message || "Attendance was not recorded."
      );

      if (result.success && activeTab === "history") {
        await loadHistory();
      }
    } catch (err) {
      console.error("QR scanning error:", err);

      setScanResult({
        success: false,
        message: err.message || "Unable to process this QR code."
      });

      setScannerMessage("QR scanning unsuccessful.");
    } finally {
      setScanning(false);

      window.setTimeout(() => {
        scanBusyRef.current = false;
      }, 1500);
    }
  }, [activeTab, loadHistory]);

  useEffect(() => {
    if (activeTab !== "scanner" || !teacher?.id) return;

    let scanner;
    let cancelled = false;

    setScannerMessage("");
    setScanResult(null);

    const startScanner = () => {
      if (cancelled) return;

      const container = document.getElementById("mnhs-qr-reader");
      if (!container) return;

      try {
        scanner = new Html5QrcodeScanner(
          "mnhs-qr-reader",
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1,
            rememberLastUsedCamera: true,
            showTorchButtonIfSupported: true
          },
          false
        );

        scannerRef.current = scanner;

        scanner.render(
          (decodedText) => processQRCode(decodedText),
          () => {}
        );
      } catch (err) {
        console.error("Scanner initialization error:", err);
        setScannerMessage("Unable to initialize camera scanner. Please reload.");
      }
    };

    const timer = window.setTimeout(startScanner, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);

      if (scannerRef.current) {
        const currentScanner = scannerRef.current;
        scannerRef.current = null;

        currentScanner.clear().catch((err) => {
          console.warn("Scanner cleanup:", err);
        });
      }
    };
  }, [activeTab, teacher?.id, processQRCode]);

  async function handleLogout() {
    setLoggingOut(true);
    setError("");

    const { error: logoutError } = await supabase.auth.signOut();

    if (logoutError) {
      setError(logoutError.message);
      setLoggingOut(false);
      return;
    }

    navigate("/teacher/login", { replace: true });
  }

  const navigation = [
    { id: "overview", label: "Dashboard", icon: LayoutDashboard },
    { id: "scanner", label: "QR Scanner", icon: QrCode },
    { id: "history", label: "Scan History", icon: History },
    { id: "profile", label: "My Profile", icon: UserRound }
  ];

  function formatDate(value) {
    if (!value) return "—";

    return new Date(`${value}T00:00:00`).toLocaleDateString(
      "en-PH",
      {
        year: "numeric",
        month: "long",
        day: "numeric"
      }
    );
  }

  function formatTime(value) {
    if (!value) return "—";

    return new Date(value).toLocaleTimeString("en-PH", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true
    });
  }

  if (loading) {
    return (
      <div className="teacher-dashboard-loading">
        <Loader2 size={35} className="teacher-dashboard-spinner" />
        <p>Verifying teacher account...</p>
      </div>
    );
  }

  if (!teacher) {
    return (
      <div className="teacher-dashboard-loading">
        <ShieldCheck size={35} />
        <h2>Access Restricted</h2>
        <p>{error || "Your account could not be verified."}</p>
        <button onClick={() => navigate("/teacher/login")}>
          Return to Teacher Login
        </button>
      </div>
    );
  }

  function renderContent() {
    if (activeTab === "overview") {
      return (
        <>
          <div className="teacher-welcome-card">
            <span>MNHS • TEACHER PORTAL</span>
            <h2>Welcome, {teacher.full_name || "Teacher"}!</h2>
            <p>Manage attendance and access student verification tools.</p>
          </div>

          <div className="teacher-dashboard-stats">
            <div className="teacher-stat-card">
              <div className="teacher-stat-icon"><QrCode size={24} /></div>
              <div>
                <h3>QR Scanner</h3>
                <p>Record student TIME IN</p>
              </div>
            </div>

            <div className="teacher-stat-card">
              <div className="teacher-stat-icon"><History size={24} /></div>
              <div>
                <h3>Scan History</h3>
                <p>Review attendance records</p>
              </div>
            </div>

            <div className="teacher-stat-card">
              <div className="teacher-stat-icon"><ShieldCheck size={24} /></div>
              <div>
                <h3>Account Status</h3>
                <p>Verified teacher account</p>
              </div>
            </div>
          </div>

          <div className="teacher-dashboard-information">
            <h3>Attendance Management</h3>
            <p>
              Scan the official student QR code to record a student's daily
              TIME IN. Duplicate attendance entries are prevented by the database.
            </p>
            <button
              className="teacher-primary-button"
              onClick={() => setActiveTab("scanner")}
            >
              Open QR Scanner <QrCode size={18} />
            </button>
          </div>
        </>
      );
    }

    if (activeTab === "scanner") {
      return (
        <div className="teacher-content-card">
          <div className="teacher-content-icon"><QrCode size={32} /></div>
          <h2>Student QR Scanner</h2>
          <p>Allow camera access to scan the official MNHS student QR code.</p>

          <div
            style={{
              maxWidth: "520px",
              margin: "25px auto",
              padding: "15px",
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              color: "#172c48"
            }}
          >
            <div id="mnhs-qr-reader" />

            {scanning && (
              <p style={{ textAlign: "center", marginTop: "15px" }}>
                <Loader2 size={19} className="teacher-dashboard-spinner" />
                Processing attendance...
              </p>
            )}
          </div>

          {scannerMessage && (
            <div
              role="status"
              style={{
                margin: "15px auto",
                maxWidth: "520px",
                padding: "13px",
                borderRadius: "8px",
                background: "#edf2f8",
                color: "#17365d"
              }}
            >
              {scannerMessage}
            </div>
          )}

          {scanResult && (
            <div
              style={{
                maxWidth: "520px",
                margin: "15px auto",
                padding: "20px",
                borderRadius: "10px",
                textAlign: "left",
                background: scanResult.success ? "#e9f7ed" : "#fff0f0",
                color: scanResult.success ? "#216b38" : "#a52c2c"
              }}
            >
              <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                {scanResult.success
                  ? <CheckCircle2 size={25} />
                  : <AlertCircle size={25} />}
                <strong>
                  {scanResult.success ? "TIME IN SUCCESSFUL" : "SCAN NOT RECORDED"}
                </strong>
              </div>

              <p>{scanResult.message}</p>

              {scanResult.studentId && (
                <p style={{ fontSize: "13px", overflowWrap: "anywhere" }}>
                  Student Account ID: {scanResult.studentId}
                </p>
              )}

              {scanResult.timeIn && (
                <p>
                  <Clock size={15} /> Recorded: {formatTime(scanResult.timeIn)}
                </p>
              )}
            </div>
          )}

          <p style={{ fontSize: "12px", color: "#68778a" }}>
            Camera access requires HTTPS or localhost. Allow camera access
            through your browser permission prompt.
          </p>

          <span className="teacher-feature-status">MNHS ATTENDANCE SCANNER</span>
        </div>
      );
    }

    if (activeTab === "history") {
      return (
        <div className="teacher-content-card">
          <div className="teacher-content-icon"><History size={32} /></div>
          <h2>Attendance History</h2>
          <p>Records of students whose TIME IN was recorded using your teacher account.</p>

          <button
            className="teacher-primary-button"
            onClick={loadHistory}
            disabled={historyLoading}
          >
            {historyLoading
              ? <Loader2 size={17} className="teacher-dashboard-spinner" />
              : <RefreshCw size={17} />}
            Refresh History
          </button>

          {historyLoading ? (
            <div style={{ padding: "30px" }}>
              <Loader2 size={28} className="teacher-dashboard-spinner" />
              <p>Loading attendance records...</p>
            </div>
          ) : (
            <div style={{ width: "100%", overflowX: "auto", marginTop: "25px" }}>
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  textAlign: "left",
                  fontSize: "13px"
                }}
              >
                <thead>
                  <tr style={{ background: "#edf2f8" }}>
                    <th style={{ padding: "13px" }}>Student Name</th>
                    <th style={{ padding: "13px" }}>Student Number</th>
                    <th style={{ padding: "13px" }}>Date</th>
                    <th style={{ padding: "13px" }}>TIME IN</th>
                    <th style={{ padding: "13px" }}>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {history.length === 0 ? (
                    <tr>
                      <td colSpan="5" style={{ padding: "25px", textAlign: "center" }}>
                        No attendance records found.
                      </td>
                    </tr>
                  ) : (
                    history.map((record) => (
                      <tr key={record.id}>
                        <td style={{ padding: "13px", borderBottom: "1px solid #e5eaf0" }}>
                          <strong>
                            {record.student?.full_name || "Student information unavailable"}
                          </strong>
                        </td>

                        <td style={{ padding: "13px", borderBottom: "1px solid #e5eaf0" }}>
                          {record.student?.student_number || "Not provided"}
                        </td>

                        <td style={{ padding: "13px", borderBottom: "1px solid #e5eaf0" }}>
                          {formatDate(record.attendance_date)}
                        </td>

                        <td style={{ padding: "13px", borderBottom: "1px solid #e5eaf0" }}>
                          {formatTime(record.time_in)}
                        </td>

                        <td style={{
                          padding: "13px",
                          borderBottom: "1px solid #e5eaf0",
                          color: "#216b38",
                          fontWeight: "700"
                        }}>
                          <CheckCircle2 size={15} style={{ display: "inline", verticalAlign: "middle" }} />{" "}
                          Recorded
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          <p style={{ fontSize: "12px", color: "#68778a" }}>
            Showing up to 100 recent attendance records from your account.
          </p>
        </div>
      );
    }

    if (activeTab === "profile") {
      return (
        <div className="teacher-content-card teacher-profile-card">
          <div className="teacher-content-icon"><UserRound size={32} /></div>
          <h2>My Teacher Profile</h2>

          <div className="teacher-profile-details">
            <div>
              <span>Full Name</span>
              <strong>{teacher.full_name || "Not provided"}</strong>
            </div>
            <div>
              <span>Email Address</span>
              <strong>{teacher.email}</strong>
            </div>
            <div>
              <span>Account Role</span>
              <strong>Teacher</strong>
            </div>
            <div>
              <span>Account Status</span>
              <strong className="teacher-verified">
                <ShieldCheck size={16} /> Verified
              </strong>
            </div>
          </div>
        </div>
      );
    }

    return null;
  }

  return (
    <div className="teacher-dashboard">
      <header className="teacher-dashboard-header">
        <div className="teacher-dashboard-brand">
          <img src="/mnhs-logo.webp" alt="MNHS Official Seal" />
          <div>
            <strong>MNHS • SHS</strong>
            <span>Teacher Portal</span>
          </div>
        </div>

        <button
          className="teacher-mobile-menu"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <div className="teacher-header-account">
          <UserRound size={19} />
          <span>{teacher.full_name || "Teacher"}</span>
        </div>
      </header>

      <div className="teacher-dashboard-layout">
        <aside className={menuOpen
          ? "teacher-sidebar teacher-sidebar-open"
          : "teacher-sidebar"
        }>
          <div className="teacher-sidebar-heading">
            <span>MAIN MENU</span>
          </div>

          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                className={activeTab === item.id
                  ? "teacher-nav-item active"
                  : "teacher-nav-item"
                }
                onClick={() => {
                  setActiveTab(item.id);
                  setMenuOpen(false);
                  setError("");
                }}
              >
                <Icon size={19} />
                {item.label}
              </button>
            );
          })}

          <div className="teacher-sidebar-bottom">
            <button
              className="teacher-logout-button"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              {loggingOut
                ? <Loader2 size={19} className="teacher-dashboard-spinner" />
                : <LogOut size={19} />}
              {loggingOut ? "Logging out..." : "Log Out"}
            </button>
          </div>
        </aside>

        <main className="teacher-dashboard-main">
          <div className="teacher-page-heading">
            <div>
              <p>MARONQUILLO NATIONAL HIGH SCHOOL</p>
              <h1>{navigation.find((item) => item.id === activeTab)?.label}</h1>
            </div>

            <span className="teacher-role-badge">
              <ShieldCheck size={15} /> TEACHER
            </span>
          </div>

          {error && (
            <div className="teacher-dashboard-error">{error}</div>
          )}

          {renderContent()}
        </main>
      </div>
    </div>
  );
}
