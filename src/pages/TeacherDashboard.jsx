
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
  AlertCircle,
  BookOpen,
  Upload,
  Download,
  Trash2,
  FileText,
  Users
} from "lucide-react";

import { Html5QrcodeScanner } from "html5-qrcode";
import { supabase } from "../lib/supabase";
import "./TeacherDashboard.css";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MAX_FILE_SIZE = 20 * 1024 * 1024;

const ALLOWED_EXTENSIONS = [
  "pdf", "doc", "docx", "ppt", "pptx",
  "xls", "xlsx", "jpg", "jpeg", "png"
];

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

  // LEARNING MATERIALS STATES
  const [materials, setMaterials] = useState([]);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [uploadingMaterial, setUploadingMaterial] = useState(false);
  const [deletingMaterial, setDeletingMaterial] = useState(null);

  const [sections, setSections] = useState([]);
  const [sectionsLoading, setSectionsLoading] = useState(false);
  const [selectedSectionId, setSelectedSectionId] = useState("");

  const [materialTitle, setMaterialTitle] = useState("");
  const [materialDescription, setMaterialDescription] = useState("");
  const [materialSubject, setMaterialSubject] = useState("");
  const [materialFile, setMaterialFile] = useState(null);
  const [materialPublished, setMaterialPublished] = useState(true);

  // VERIFY TEACHER ACCOUNT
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

  // LOAD ATTENDANCE HISTORY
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

  // LOAD SECTIONS
  const loadSections = useCallback(async () => {
    setSectionsLoading(true);
    setError("");

    try {
      const { data, error: sectionsError } = await supabase
        .from("sections")
        .select("id, name")
        .order("name", { ascending: true });

      if (sectionsError) throw sectionsError;

      setSections(data || []);
    } catch (err) {
      console.error("Sections loading error:", err);
      setError(err.message || "Unable to load available sections.");
    } finally {
      setSectionsLoading(false);
    }
  }, []);

  // LOAD LEARNING MATERIALS
  const loadMaterials = useCallback(async () => {
    if (!teacher?.id) return;

    setMaterialsLoading(true);
    setError("");

    try {
      const { data, error: materialsError } = await supabase
        .from("learning_materials")
        .select(`
          id,
          title,
          description,
          subject,
          section_id,
          grade_level,
          file_name,
          file_path,
          file_size,
          mime_type,
          is_published,
          created_at
        `)
        .eq("teacher_id", teacher.id)
        .order("created_at", { ascending: false });

      if (materialsError) throw materialsError;

      setMaterials(data || []);
    } catch (err) {
      console.error("Learning materials error:", err);
      setError(err.message || "Unable to load learning materials.");
    } finally {
      setMaterialsLoading(false);
    }
  }, [teacher?.id]);

  useEffect(() => {
    if (activeTab === "materials" && teacher?.id) {
      loadSections();
      loadMaterials();
    }
  }, [activeTab, teacher?.id, loadSections, loadMaterials]);

  // GET SELECTED SECTION
  const selectedSection = sections.find(
    (section) => section.id === selectedSectionId
  );

  // GET GRADE LEVEL FROM SECTION NAME
  function getGradeLevel(sectionName) {
    if (!sectionName) return null;

    if (sectionName.startsWith("11")) return "Grade 11";
    if (sectionName.startsWith("12")) return "Grade 12";

    return null;
  }

  // GET SECTION NAME FOR MATERIAL
  function getSectionName(sectionId) {
    if (!sectionId) return "All Sections";

    const section = sections.find(
      (item) => item.id === sectionId
    );

    return section?.name || "Section unavailable";
  }

  // UPLOAD LEARNING MATERIAL
  async function uploadMaterial(event) {
    event.preventDefault();

    if (!materialTitle.trim()) {
      setError("Please enter the material title.");
      return;
    }

    if (!materialFile) {
      setError("Please select a file.");
      return;
    }

    if (materialFile.size > MAX_FILE_SIZE) {
      setError("File size must not exceed 20 MB.");
      return;
    }

    const extension = materialFile.name
      .split(".")
      .pop()
      .toLowerCase();

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      setError("Unsupported file format.");
      return;
    }

    if (selectedSectionId && !selectedSection) {
      setError("Please select a valid section.");
      return;
    }

    setUploadingMaterial(true);
    setError("");

    const safeFileName = materialFile.name.replace(
      /[^a-zA-Z0-9._-]/g,
      "_"
    );

    const filePath =
      `${teacher.id}/${Date.now()}-${safeFileName}`;

    try {
      // UPLOAD FILE TO PRIVATE STORAGE
      const { error: uploadError } = await supabase.storage
        .from("learning-materials")
        .upload(filePath, materialFile, {
          cacheControl: "3600",
          upsert: false
        });

      if (uploadError) throw uploadError;

      // DETERMINE TARGET GRADE
      const targetGrade = selectedSection
        ? getGradeLevel(selectedSection.name)
        : null;

      // SAVE MATERIAL RECORD
      const { error: insertError } = await supabase
        .from("learning_materials")
        .insert({
          teacher_id: teacher.id,
          uploaded_by: teacher.id,
          title: materialTitle.trim(),
          description: materialDescription.trim() || null,
          subject: materialSubject.trim() || null,
          section_id: selectedSectionId || null,
          grade_level: targetGrade,
          strand: null,
          file_name: materialFile.name,
          file_path: filePath,
          file_url: null,
          file_size: materialFile.size,
          mime_type: materialFile.type || null,
          is_published: materialPublished
        });

      if (insertError) {
        // CLEAN UP STORAGE IF DATABASE INSERT FAILS
        await supabase.storage
          .from("learning-materials")
          .remove([filePath]);

        throw insertError;
      }

      // RESET FORM
      setMaterialTitle("");
      setMaterialDescription("");
      setMaterialSubject("");
      setSelectedSectionId("");
      setMaterialFile(null);
      setMaterialPublished(true);

      const fileInput = document.getElementById("material-file");

      if (fileInput) {
        fileInput.value = "";
      }

      await loadMaterials();

      window.alert("Learning material uploaded successfully!");
    } catch (err) {
      console.error("Material upload error:", err);
      setError(err.message || "Unable to upload learning material.");
    } finally {
      setUploadingMaterial(false);
    }
  }

  // DOWNLOAD LEARNING MATERIAL
  async function downloadMaterial(material) {
    setError("");

    try {
      const { data, error: downloadError } = await supabase.storage
        .from("learning-materials")
        .createSignedUrl(material.file_path, 60);

      if (downloadError) throw downloadError;

      window.open(
        data.signedUrl,
        "_blank",
        "noopener,noreferrer"
      );
    } catch (err) {
      console.error("Material download error:", err);
      setError(err.message || "Unable to download material.");
    }
  }

  // DELETE LEARNING MATERIAL
  async function deleteMaterial(material) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${material.title}"?`
    );

    if (!confirmed) return;

    setDeletingMaterial(material.id);
    setError("");

    try {
      const { error: deleteError } = await supabase
        .from("learning_materials")
        .delete()
        .eq("id", material.id)
        .eq("teacher_id", teacher.id);

      if (deleteError) throw deleteError;

      const { error: storageError } = await supabase.storage
        .from("learning-materials")
        .remove([material.file_path]);

      if (storageError) {
        console.error("Storage deletion warning:", storageError);
        setError(
          "The material record was deleted, but its stored file could not be removed."
        );
      }

      await loadMaterials();
    } catch (err) {
      console.error("Material deletion error:", err);
      setError(err.message || "Unable to delete material.");
    } finally {
      setDeletingMaterial(null);
    }
  }

  // PROCESS STUDENT QR CODE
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
        throw new Error(
          "Invalid QR code. Please scan an MNHS student QR code."
        );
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

  // QR SCANNER INITIALIZATION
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
        setScannerMessage(
          "Unable to initialize camera scanner. Please reload."
        );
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

  // LOG OUT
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

  // NAVIGATION
  const navigation = [
    { id: "overview", label: "Dashboard", icon: LayoutDashboard },
    { id: "scanner", label: "QR Scanner", icon: QrCode },
    { id: "history", label: "Scan History", icon: History },
    { id: "materials", label: "Learning Materials", icon: BookOpen },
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

  function formatFileSize(bytes) {
    if (!bytes) return "—";

    if (bytes < 1024) return `${bytes} B`;

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  // LOADING SCREEN
  if (loading) {
    return (
      <div className="teacher-dashboard-loading">
        <Loader2 size={35} className="teacher-dashboard-spinner" />
        <p>Verifying teacher account...</p>
      </div>
    );
  }

  // ACCESS RESTRICTION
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

  // PAGE CONTENT
  function renderContent() {
    // DASHBOARD
    if (activeTab === "overview") {
      return (
        <>
          <div className="teacher-welcome-card">
            <span>MNHS • TEACHER PORTAL</span>
            <h2>Welcome, {teacher.full_name || "Teacher"}!</h2>
            <p>
              Manage attendance and access student verification tools.
            </p>
          </div>

          <div className="teacher-dashboard-stats">
            <div className="teacher-stat-card">
              <div className="teacher-stat-icon">
                <QrCode size={24} />
              </div>
              <div>
                <h3>QR Scanner</h3>
                <p>Record student TIME IN</p>
              </div>
            </div>

            <div className="teacher-stat-card">
              <div className="teacher-stat-icon">
                <History size={24} />
              </div>
              <div>
                <h3>Scan History</h3>
                <p>Review attendance records</p>
              </div>
            </div>

            <div className="teacher-stat-card">
              <div className="teacher-stat-icon">
                <BookOpen size={24} />
              </div>
              <div>
                <h3>Learning Materials</h3>
                <p>Upload resources for students</p>
              </div>
            </div>
          </div>

          <div className="teacher-dashboard-information">
            <h3>Attendance Management</h3>
            <p>
              Scan the official student QR code to record a student's daily
              TIME IN. Duplicate attendance entries are prevented by the
              database.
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

    // QR SCANNER
    if (activeTab === "scanner") {
      return (
        <div className="teacher-content-card">
          <div className="teacher-content-icon">
            <QrCode size={32} />
          </div>

          <h2>Student QR Scanner</h2>
          <p>
            Allow camera access to scan the official MNHS student QR code.
          </p>

          <div className="teacher-scanner-container">
            <div id="mnhs-qr-reader" />

            {scanning && (
              <p className="teacher-scanning-message">
                <Loader2
                  size={19}
                  className="teacher-dashboard-spinner"
                />
                Processing attendance...
              </p>
            )}
          </div>

          {scannerMessage && (
            <div className="teacher-scanner-message" role="status">
              {scannerMessage}
            </div>
          )}

          {scanResult && (
            <div
              className={
                scanResult.success
                  ? "teacher-scan-result success"
                  : "teacher-scan-result failed"
              }
            >
              <div className="teacher-scan-result-heading">
                {scanResult.success
                  ? <CheckCircle2 size={25} />
                  : <AlertCircle size={25} />}

                <strong>
                  {scanResult.success
                    ? "TIME IN SUCCESSFUL"
                    : "SCAN NOT RECORDED"}
                </strong>
              </div>

              <p>{scanResult.message}</p>

              {scanResult.studentId && (
                <p className="teacher-student-id">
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

          <p className="teacher-camera-note">
            Camera access requires HTTPS or localhost. Allow camera access
            through your browser permission prompt.
          </p>

          <span className="teacher-feature-status">
            MNHS ATTENDANCE SCANNER
          </span>
        </div>
      );
    }

    // ATTENDANCE HISTORY
    if (activeTab === "history") {
      return (
        <div className="teacher-content-card">
          <div className="teacher-content-icon">
            <History size={32} />
          </div>

          <h2>Attendance History</h2>
          <p>
            Records of students whose TIME IN was recorded using your
            teacher account.
          </p>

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
            <div className="teacher-table-loading">
              <Loader2 size={28} className="teacher-dashboard-spinner" />
              <p>Loading attendance records...</p>
            </div>
          ) : (
            <div className="teacher-table-wrapper">
              <table className="teacher-data-table">
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Student Number</th>
                    <th>Date</th>
                    <th>TIME IN</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {history.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="teacher-empty-cell">
                        No attendance records found.
                      </td>
                    </tr>
                  ) : (
                    history.map((record) => (
                      <tr key={record.id}>
                        <td>
                          <strong>
                            {record.student?.full_name ||
                              "Student information unavailable"}
                          </strong>
                        </td>

                        <td>
                          {record.student?.student_number || "Not provided"}
                        </td>

                        <td>{formatDate(record.attendance_date)}</td>

                        <td>{formatTime(record.time_in)}</td>

                        <td className="teacher-recorded-status">
                          <CheckCircle2 size={15} />
                          Recorded
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          <p className="teacher-table-note">
            Showing up to 100 recent attendance records from your account.
          </p>
        </div>
      );
    }

    // LEARNING MATERIALS
    if (activeTab === "materials") {
      return (
        <div className="teacher-materials-page">

          <p className="teacher-materials-intro">
            Share modules, presentations, worksheets, and other learning
            resources with your students.
          </p>

          {/* UPLOAD FORM */}
          <div className="teacher-materials-card">
            <div className="teacher-materials-card-header">
              <div className="teacher-content-icon">
                <Upload size={28} />
              </div>

              <div>
                <h2>Upload Learning Material</h2>
                <p>
                  Choose exactly which section can access your learning
                  resource.
                </p>
              </div>
            </div>

            <form
              onSubmit={uploadMaterial}
              className="teacher-materials-form"
            >
              <div className="teacher-materials-form-grid">

                <div className="teacher-materials-field full-width">
                  <label htmlFor="material-title">
                    Material Title *
                  </label>

                  <input
                    id="material-title"
                    type="text"
                    value={materialTitle}
                    onChange={(e) => setMaterialTitle(e.target.value)}
                    placeholder="Enter material title"
                    maxLength={150}
                    required
                  />
                </div>

                <div className="teacher-materials-field full-width">
                  <label htmlFor="material-description">
                    Description
                  </label>

                  <textarea
                    id="material-description"
                    value={materialDescription}
                    onChange={(e) =>
                      setMaterialDescription(e.target.value)
                    }
                    placeholder="Enter a short description"
                    rows={3}
                    maxLength={1000}
                  />
                </div>

                <div className="teacher-materials-field">
                  <label htmlFor="material-subject">
                    Subject
                  </label>

                  <input
                    id="material-subject"
                    type="text"
                    value={materialSubject}
                    onChange={(e) =>
                      setMaterialSubject(e.target.value)
                    }
                    placeholder="e.g. General Mathematics"
                  />
                </div>

                <div className="teacher-materials-field">
                  <label htmlFor="material-section">
                    Target Section *
                  </label>

                  <select
                    id="material-section"
                    value={selectedSectionId}
                    onChange={(e) =>
                      setSelectedSectionId(e.target.value)
                    }
                    disabled={sectionsLoading}
                  >
                    <option value="">All Sections</option>

                    {sections.map((section) => (
                      <option key={section.id} value={section.id}>
                        {section.name}
                      </option>
                    ))}
                  </select>

                  <small className="teacher-materials-file-note">
                    {sectionsLoading
                      ? "Loading available sections..."
                      : "Choose a specific section or make it available to all sections."}
                  </small>
                </div>

                <div className="teacher-materials-field">
                  <label>Grade Level</label>

                  <input
                    type="text"
                    value={
                      selectedSection
                        ? getGradeLevel(selectedSection.name) || "Not identified"
                        : "All Grade Levels"
                    }
                    readOnly
                    disabled
                  />

                  <small className="teacher-materials-file-note">
                    Automatically determined by the selected section.
                  </small>
                </div>

                <div className="teacher-materials-field">
                  <label htmlFor="material-file">
                    Upload File *
                  </label>

                  <input
                    id="material-file"
                    className="teacher-materials-file-input"
                    type="file"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png"
                    onChange={(e) =>
                      setMaterialFile(e.target.files?.[0] || null)
                    }
                    required
                  />

                  <small className="teacher-materials-file-note">
                    PDF, Word, PowerPoint, Excel, JPG, PNG. Maximum 20 MB.
                  </small>
                </div>
              </div>

              {materialFile && (
                <div className="teacher-materials-selected-file">
                  <FileText size={20} />

                  <div>
                    <strong>{materialFile.name}</strong>
                    <small>{formatFileSize(materialFile.size)}</small>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMaterialFile(null);

                      const input = document.getElementById("material-file");
                      if (input) input.value = "";
                    }}
                    aria-label="Remove selected file"
                  >
                    <X size={17} />
                  </button>
                </div>
              )}

              <div className="teacher-materials-publish">
                <input
                  id="material-published"
                  type="checkbox"
                  checked={materialPublished}
                  onChange={(e) =>
                    setMaterialPublished(e.target.checked)
                  }
                />

                <label htmlFor="material-published">
                  Publish this material for students
                </label>
              </div>

              {selectedSection ? (
                <div className="teacher-materials-recipient-note">
                  <Users size={18} />
                  <span>
                    Recipients: <strong>{selectedSection.name}</strong> only.
                  </span>
                </div>
              ) : (
                <div className="teacher-materials-recipient-note">
                  <Users size={18} />
                  <span>
                    Recipients: <strong>All sections</strong>, subject to
                    the published and grade-level access rules.
                  </span>
                </div>
              )}

              <button
                type="submit"
                className="teacher-materials-submit"
                disabled={
                  uploadingMaterial ||
                  sectionsLoading ||
                  sections.length === 0
                }
              >
                {uploadingMaterial
                  ? <Loader2 size={18} className="teacher-dashboard-spinner" />
                  : <Upload size={18} />}

                {uploadingMaterial
                  ? "Uploading..."
                  : "Upload Material"}
              </button>
            </form>
          </div>

          {/* UPLOADED MATERIALS */}
          <div className="teacher-materials-card">
            <div className="teacher-materials-list-header">
              <div>
                <h2>My Uploaded Materials</h2>
                <p>
                  View and manage the learning resources you have uploaded.
                </p>
              </div>

              <button
                className="teacher-materials-refresh"
                onClick={() => {
                  loadMaterials();
                  loadSections();
                }}
                disabled={materialsLoading || sectionsLoading}
              >
                {materialsLoading
                  ? <Loader2 size={16} className="teacher-dashboard-spinner" />
                  : <RefreshCw size={16} />}
                Refresh
              </button>
            </div>

            {materialsLoading ? (
              <div className="teacher-materials-empty">
                <Loader2
                  size={28}
                  className="teacher-dashboard-spinner"
                />
                <p>Loading learning materials...</p>
              </div>
            ) : materials.length === 0 ? (
              <div className="teacher-materials-empty">
                <div className="teacher-materials-empty-icon">
                  <BookOpen size={30} />
                </div>

                <h3>No Learning Materials Yet</h3>

                <p>
                  Your uploaded learning resources will appear here.
                </p>
              </div>
            ) : (
              <div className="teacher-materials-table-wrapper">
                <table className="teacher-materials-table">
                  <thead>
                    <tr>
                      <th>Material</th>
                      <th>Subject</th>
                      <th>Target Section</th>
                      <th>Grade Level</th>
                      <th>File Size</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {materials.map((material) => (
                      <tr key={material.id}>
                        <td>
                          <div className="teacher-materials-file-name">
                            <FileText size={20} />

                            <div>
                              <strong>{material.title}</strong>
                              <span>{material.file_name}</span>
                            </div>
                          </div>
                        </td>

                        <td>{material.subject || "—"}</td>

                        <td>
                          {getSectionName(material.section_id)}
                        </td>

                        <td>{material.grade_level || "All Grades"}</td>

                        <td>{formatFileSize(material.file_size)}</td>

                        <td>
                          <span
                            className={
                              material.is_published
                                ? "teacher-materials-status published"
                                : "teacher-materials-status draft"
                            }
                          >
                            {material.is_published
                              ? "Published"
                              : "Draft"}
                          </span>
                        </td>

                        <td>
                          <div className="teacher-materials-actions">
                            <button
                              type="button"
                              className="teacher-materials-action"
                              title="Download"
                              onClick={() => downloadMaterial(material)}
                            >
                              <Download size={16} />
                            </button>

                            <button
                              type="button"
                              className="teacher-materials-action delete"
                              title="Delete"
                              disabled={deletingMaterial === material.id}
                              onClick={() => deleteMaterial(material)}
                            >
                              {deletingMaterial === material.id
                                ? <Loader2 size={16} className="teacher-dashboard-spinner" />
                                : <Trash2 size={16} />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <p className="teacher-materials-file-note">
              Only materials uploaded under your teacher account are shown.
            </p>
          </div>
        </div>
      );
    }

    // TEACHER PROFILE
    if (activeTab === "profile") {
      return (
        <div className="teacher-content-card teacher-profile-card">
          <div className="teacher-content-icon">
            <UserRound size={32} />
          </div>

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

  // MAIN LAYOUT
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
        <aside
          className={
            menuOpen
              ? "teacher-sidebar teacher-sidebar-open"
              : "teacher-sidebar"
          }
        >
          <div className="teacher-sidebar-heading">
            <span>MAIN MENU</span>
          </div>

          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                className={
                  activeTab === item.id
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
              <h1>
                {navigation.find((item) => item.id === activeTab)?.label}
              </h1>
            </div>

            <span className="teacher-role-badge">
              <ShieldCheck size={15} /> TEACHER
            </span>
          </div>

          {error && (
            <div className="teacher-dashboard-error" role="alert">
              <AlertCircle size={17} />
              {error}
            </div>
          )}

          {renderContent()}
        </main>
      </div>
    </div>
  );
}
