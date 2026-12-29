
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  LogOut,
  RefreshCw,
  Clock,
  UserCheck,
  UserX,
  Loader2,
  Search,
  Check,
  X,
  Eye,
  UserRound,
  CalendarDays,
  MapPin,
  Phone,
  AlertCircle,
  BookOpen,
  Plus,
  Mail,
  Lock,
  UserPlus
} from "lucide-react";

import { supabase } from "../lib/supabase";
import "./AdminDashboard.css";

const SCHOOL_LOGO = "/mnhs-logo.webp";

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [admin, setAdmin] = useState(null);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState(null);

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [teacherName, setTeacherName] = useState("");
  const [teacherEmail, setTeacherEmail] = useState("");
  const [teacherPassword, setTeacherPassword] = useState("");
  const [creatingTeacher, setCreatingTeacher] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setMessage("");

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      const user = sessionData.session?.user;

      if (!user) {
        navigate("/admin/login", { replace: true });
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name, role")
        .eq("id", user.id)
        .single();

      if (profileError) throw profileError;

      if (!["super_admin", "admin"].includes(profile.role)) {
        await supabase.auth.signOut();
        navigate("/admin/login", { replace: true });
        return;
      }

      setAdmin(profile);

      const [studentResult, teacherResult] = await Promise.all([
        supabase
          .from("profiles")
          .select(
            "id, full_name, student_number, grade_level, verification_status"
          )
          .eq("role", "student")
          .order("full_name", { ascending: true }),

        supabase
          .from("profiles")
          .select("id, full_name, role")
          .eq("role", "teacher")
          .order("full_name", { ascending: true })
      ]);

      if (studentResult.error) throw studentResult.error;
      if (teacherResult.error) throw teacherResult.error;

      setStudents(studentResult.data || []);
      setTeachers(teacherResult.data || []);
    } catch (error) {
      console.error("Dashboard error:", error);
      setMessage(error.message || "Unable to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/admin/login", { replace: true });
  };

  const createTeacher = async (e) => {
    e.preventDefault();

    setMessage("");
    setSuccessMessage("");

    if (!teacherName.trim() || !teacherEmail.trim() || !teacherPassword) {
      setMessage("Please complete all teacher account fields.");
      return;
    }

    if (teacherPassword.length < 12) {
      setMessage("Temporary password must be at least 12 characters.");
      return;
    }

    setCreatingTeacher(true);

    try {
      const { data, error } = await supabase.functions.invoke(
        "create-teacher",
        {
          body: {
            name: teacherName.trim(),
            email: teacherEmail.trim().toLowerCase(),
            temporaryPassword: teacherPassword
          }
        }
      );

      if (error) {
        let details = error.message;

        try {
          const response = await error.context?.json();
          if (response?.error) details = response.error;
        } catch {
          // Keep original error.
        }

        throw new Error(details || "Unable to create teacher account.");
      }

      if (data?.error) throw new Error(data.error);

      setTeacherName("");
      setTeacherEmail("");
      setTeacherPassword("");

      setSuccessMessage(
        data?.message || "Teacher account created successfully."
      );

      await loadDashboard();
    } catch (error) {
      console.error("Create teacher error:", error);
      setMessage(error.message || "Unable to create teacher account.");
    } finally {
      setCreatingTeacher(false);
    }
  };

  const viewStudentProfile = async (studentId) => {
    setProfileLoading(true);
    setSelectedStudent(null);
    setMessage("");

    try {
      const { data, error } = await supabase
        .from("profiles")
        .select(`
          id,
          full_name,
          student_number,
          grade_level,
          section_id,
          date_of_birth,
          personal_number,
          sex,
          place_of_birth,
          address,
          emergency_contact_person,
          emergency_contact_number,
          verification_status,
          sections(name)
        `)
        .eq("id", studentId)
        .eq("role", "student")
        .single();

      if (error) throw error;

      setSelectedStudent(data);
    } catch (error) {
      console.error("Student profile error:", error);
      setMessage(error.message || "Unable to load student profile.");
    } finally {
      setProfileLoading(false);
    }
  };

  const updateStudentStatus = async (studentId, newStatus) => {
    const confirmed = window.confirm(
      `Are you sure you want to ${newStatus} this student account?`
    );

    if (!confirmed) return;

    setUpdatingId(studentId);
    setMessage("");

    try {
      const { error } = await supabase
        .from("profiles")
        .update({ verification_status: newStatus })
        .eq("id", studentId)
        .eq("role", "student");

      if (error) throw error;

      setStudents((current) =>
        current.map((student) =>
          student.id === studentId
            ? { ...student, verification_status: newStatus }
            : student
        )
      );

      if (selectedStudent?.id === studentId) {
        setSelectedStudent((current) => ({
          ...current,
          verification_status: newStatus
        }));
      }
    } catch (error) {
      console.error("Student status update error:", error);
      setMessage(
        error.message ||
          "Unable to update student status. Check database permissions."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const pending = students.filter(
    (student) => student.verification_status === "pending"
  ).length;

  const approved = students.filter(
    (student) => student.verification_status === "approved"
  ).length;

  const rejected = students.filter(
    (student) => student.verification_status === "rejected"
  ).length;

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const query = search.toLowerCase();

      const matchesSearch =
        (student.full_name || "").toLowerCase().includes(query) ||
        (student.student_number || "").toLowerCase().includes(query) ||
        (student.grade_level || "").toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        (student.verification_status || "pending") === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [students, search, statusFilter]);

  if (loading) {
    return (
      <div className="dashboard-loading">
        <Loader2 className="dashboard-spinner" size={32} />
        <p>Loading admin dashboard...</p>
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <div className="sidebar-brand">
          <img
            src={SCHOOL_LOGO}
            alt="Maronquillo National High School Logo"
            className="admin-school-logo"
          />
          <div>
            <strong>MNHS</strong>
            <span>ADMIN PORTAL</span>
          </div>
        </div>

        <nav>
          <a href="#dashboard" className="sidebar-link active">
            <LayoutDashboard size={18} />
            Dashboard
          </a>

          <a href="#students" className="sidebar-link">
            <Users size={18} />
            Student Accounts
          </a>

          <a href="#teachers" className="sidebar-link">
            <UserCheck size={18} />
            Teacher Accounts
          </a>
        </nav>

        <button className="sidebar-logout" onClick={handleLogout}>
          <LogOut size={18} />
          Sign Out
        </button>
      </aside>

      <main className="dashboard-main" id="dashboard">
        <header className="dashboard-header">
          <div>
            <p>MNHS SENIOR HIGH SCHOOL</p>
            <h1>Admin Dashboard</h1>
          </div>

          <button className="refresh-button" onClick={loadDashboard}>
            <RefreshCw size={17} />
            Refresh
          </button>
        </header>

        <section className="dashboard-welcome">
          <div>
            <span>WELCOME BACK</span>
            <h2>{admin?.full_name || "Administrator"}</h2>
            <p>Manage student and teacher accounts.</p>
          </div>

          <img
            src={SCHOOL_LOGO}
            alt="MNHS Logo"
            className="admin-welcome-logo"
          />
        </section>

        {message && (
          <div className="dashboard-error" role="alert">
            <AlertCircle size={18} />
            {message}
          </div>
        )}

        {successMessage && (
          <div className="dashboard-success" role="status">
            <Check size={18} />
            {successMessage}
          </div>
        )}

        <section className="dashboard-stats">
          <div className="stat-card">
            <Users />
            <span>Total Students</span>
            <strong>{students.length}</strong>
          </div>

          <div className="stat-card">
            <Clock />
            <span>Pending</span>
            <strong>{pending}</strong>
          </div>

          <div className="stat-card">
            <UserCheck />
            <span>Approved</span>
            <strong>{approved}</strong>
          </div>

          <div className="stat-card">
            <UserX />
            <span>Rejected</span>
            <strong>{rejected}</strong>
          </div>
        </section>

        <section
          className="dashboard-table-section teacher-management"
          id="teachers"
        >
          <div className="table-heading">
            <div>
              <h2>Teacher Management</h2>
              <p>Create and manage teacher portal accounts.</p>
            </div>
            <img
              src={SCHOOL_LOGO}
              alt="MNHS Logo"
              className="section-school-logo"
            />
          </div>

          <form className="teacher-form" onSubmit={createTeacher}>
            <h3>
              <UserPlus size={19} />
              Create Teacher Account
            </h3>

            <div className="teacher-form-grid">
              <label>
                Full Name
                <div className="teacher-input-wrap">
                  <UserRound size={17} />
                  <input
                    type="text"
                    placeholder="Enter teacher's full name"
                    value={teacherName}
                    onChange={(e) => setTeacherName(e.target.value)}
                    required
                  />
                </div>
              </label>

              <label>
                Email Address
                <div className="teacher-input-wrap">
                  <Mail size={17} />
                  <input
                    type="email"
                    placeholder="teacher@example.com"
                    value={teacherEmail}
                    onChange={(e) => setTeacherEmail(e.target.value)}
                    required
                  />
                </div>
              </label>

              <label className="teacher-password-field">
                Temporary Password
                <div className="teacher-input-wrap">
                  <Lock size={17} />
                  <input
                    type="password"
                    placeholder="At least 12 characters"
                    value={teacherPassword}
                    onChange={(e) => setTeacherPassword(e.target.value)}
                    minLength={12}
                    autoComplete="new-password"
                    required
                  />
                </div>
              </label>
            </div>

            <p className="teacher-form-note">
              Provide a temporary password securely to the intended teacher.
              Do not reuse an existing password.
            </p>

            <button
              type="submit"
              className="teacher-create-button"
              disabled={creatingTeacher}
            >
              {creatingTeacher ? (
                <>
                  <Loader2 className="dashboard-spinner" size={17} />
                  Creating Account...
                </>
              ) : (
                <>
                  <Plus size={17} />
                  Create Teacher Account
                </>
              )}
            </button>
          </form>

          <div className="teacher-list-heading">
            <div>
              <h3>Registered Teachers</h3>
              <p>{teachers.length} teacher account(s)</p>
            </div>
          </div>

          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Teacher Name</th>
                  <th>Account ID</th>
                  <th>Role</th>
                </tr>
              </thead>

              <tbody>
                {teachers.length === 0 ? (
                  <tr>
                    <td colSpan="3" className="empty-table">
                      No teacher accounts found.
                    </td>
                  </tr>
                ) : (
                  teachers.map((teacher) => (
                    <tr key={teacher.id}>
                      <td>{teacher.full_name || "Unnamed Teacher"}</td>
                      <td>{teacher.id}</td>
                      <td>
                        <span className="status-badge approved">
                          {teacher.role}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="dashboard-table-section" id="students">
          <div className="table-heading">
            <div>
              <h2>Student Accounts</h2>
              <p>Review and manage registered student accounts.</p>
            </div>
          </div>

          <div className="student-tools">
            <div className="student-search">
              <Search size={18} />
              <input
                type="search"
                placeholder="Search name, student number, or grade..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter student status"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Student Number</th>
                  <th>Grade Level</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="empty-table">
                      No matching student records found.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((student) => {
                    const status =
                      student.verification_status || "pending";

                    return (
                      <tr key={student.id}>
                        <td>{student.full_name || "—"}</td>
                        <td>{student.student_number || "—"}</td>
                        <td>{student.grade_level || "—"}</td>
                        <td>
                          <span className={`status-badge ${status}`}>
                            {status}
                          </span>
                        </td>
                        <td>
                          <div className="student-actions">
                            <button
                              className="action-view"
                              onClick={() => viewStudentProfile(student.id)}
                            >
                              <Eye size={15} />
                              View
                            </button>

                            {status !== "approved" && (
                              <button
                                className="action-approve"
                                onClick={() =>
                                  updateStudentStatus(student.id, "approved")
                                }
                                disabled={updatingId === student.id}
                              >
                                <Check size={15} />
                                Approve
                              </button>
                            )}

                            {status !== "rejected" && (
                              <button
                                className="action-reject"
                                onClick={() =>
                                  updateStudentStatus(student.id, "rejected")
                                }
                                disabled={updatingId === student.id}
                              >
                                <X size={15} />
                                Reject
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <p className="table-count">
            Showing {filteredStudents.length} of {students.length} student
            accounts
          </p>
        </section>
      </main>

      {profileLoading && (
        <div className="profile-overlay">
          <div className="profile-loading-card">
            <Loader2 className="dashboard-spinner" size={32} />
            <p>Loading student profile...</p>
          </div>
        </div>
      )}

      {selectedStudent && (
        <div
          className="profile-overlay"
          onClick={() => setSelectedStudent(null)}
        >
          <section
            className="student-profile-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="profile-modal-header">
              <div>
                <span>MNHS • SHS DEPARTMENT</span>
                <h2>Student Profile</h2>
              </div>

              <button
                className="profile-close"
                onClick={() => setSelectedStudent(null)}
                aria-label="Close profile"
              >
                <X />
              </button>
            </header>

            <div className="profile-student-heading">
              <div className="profile-avatar">
                <UserRound size={34} />
              </div>

              <div>
                <h3>{selectedStudent.full_name || "Unnamed Student"}</h3>
                <p>
                  Student No. {selectedStudent.student_number || "Not provided"}
                </p>
                <span
                  className={`status-badge ${
                    selectedStudent.verification_status || "pending"
                  }`}
                >
                  {selectedStudent.verification_status || "pending"}
                </span>
              </div>
            </div>

            <div className="profile-details-grid">
              <div className="profile-detail">
                <BookOpen />
                <div>
                  <label>Grade Level</label>
                  <strong>
                    {selectedStudent.grade_level || "Not provided"}
                  </strong>
                </div>
              </div>

              <div className="profile-detail">
                <Users />
                <div>
                  <label>Section</label>
                  <strong>
                    {selectedStudent.sections?.name ||
                      selectedStudent.sections?.[0]?.name ||
                      "Not assigned"}
                  </strong>
                </div>
              </div>

              <div className="profile-detail">
                <CalendarDays />
                <div>
                  <label>Date of Birth</label>
                  <strong>
                    {selectedStudent.date_of_birth || "Not provided"}
                  </strong>
                </div>
              </div>

              <div className="profile-detail">
                <UserRound />
                <div>
                  <label>Sex</label>
                  <strong>{selectedStudent.sex || "Not provided"}</strong>
                </div>
              </div>

              <div className="profile-detail">
                <MapPin />
                <div>
                  <label>Place of Birth</label>
                  <strong>
                    {selectedStudent.place_of_birth || "Not provided"}
                  </strong>
                </div>
              </div>

              <div className="profile-detail">
                <Phone />
                <div>
                  <label>Personal Contact</label>
                  <strong>
                    {selectedStudent.personal_number || "Not provided"}
                  </strong>
                </div>
              </div>

              <div className="profile-detail full-width">
                <MapPin />
                <div>
                  <label>Complete Address</label>
                  <strong>
                    {selectedStudent.address || "Not provided"}
                  </strong>
                </div>
              </div>

              <div className="profile-detail">
                <UserRound />
                <div>
                  <label>Emergency Contact Person</label>
                  <strong>
                    {selectedStudent.emergency_contact_person || "Not provided"}
                  </strong>
                </div>
              </div>

              <div className="profile-detail">
                <Phone />
                <div>
                  <label>Emergency Contact Number</label>
                  <strong>
                    {selectedStudent.emergency_contact_number || "Not provided"}
                  </strong>
                </div>
              </div>
            </div>

            <footer className="profile-modal-footer">
              <button
                className="profile-close-button"
                onClick={() => setSelectedStudent(null)}
              >
                Close
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}
