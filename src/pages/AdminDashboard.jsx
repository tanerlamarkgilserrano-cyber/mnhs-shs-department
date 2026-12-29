
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  FileEdit,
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
  UserPlus,
  Save,
  GraduationCap
} from "lucide-react";

import { supabase } from "../lib/supabase";
import WebsiteManagement from "./WebsiteManagement.jsx";
import "./AdminDashboard.css";

const SCHOOL_LOGO = "/mnhs-logo.webp";

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [admin, setAdmin] = useState(null);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [sections, setSections] = useState([]);

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState(null);

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [savingSection, setSavingSection] = useState(false);

  const [studentNumberInput, setStudentNumberInput] = useState("");
  const [savingStudentNumber, setSavingStudentNumber] = useState(false);

  const [teacherName, setTeacherName] = useState("");
  const [teacherEmail, setTeacherEmail] = useState("");
  const [teacherPassword, setTeacherPassword] = useState("");
  const [creatingTeacher, setCreatingTeacher] = useState(false);

  // LOAD ADMIN DASHBOARD
  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setMessage("");
    setSuccessMessage("");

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

      const [
        studentResult,
        teacherResult,
        sectionResult
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select(
            "id, full_name, student_number, grade_level, section_id, verification_status"
          )
          .eq("role", "student")
          .order("full_name", { ascending: true }),

        supabase
          .from("profiles")
          .select("id, full_name, role")
          .eq("role", "teacher")
          .order("full_name", { ascending: true }),

        supabase
          .from("sections")
          .select("id, name")
          .order("name", { ascending: true })
      ]);

      if (studentResult.error) throw studentResult.error;
      if (teacherResult.error) throw teacherResult.error;
      if (sectionResult.error) throw sectionResult.error;

      setStudents(studentResult.data || []);
      setTeachers(teacherResult.data || []);
      setSections(sectionResult.data || []);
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

  // LOGOUT
  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/admin/login", { replace: true });
  };

  // CREATE TEACHER ACCOUNT
  const createTeacher = async (e) => {
    e.preventDefault();

    setMessage("");
    setSuccessMessage("");

    if (
      !teacherName.trim() ||
      !teacherEmail.trim() ||
      !teacherPassword
    ) {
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

          if (response?.error) {
            details = response.error;
          }
        } catch {
          // Keep original error.
        }

        throw new Error(
          details || "Unable to create teacher account."
        );
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      setTeacherName("");
      setTeacherEmail("");
      setTeacherPassword("");

      setSuccessMessage(
        data?.message || "Teacher account created successfully."
      );

      await loadDashboard();
    } catch (error) {
      console.error("Create teacher error:", error);
      setMessage(
        error.message || "Unable to create teacher account."
      );
    } finally {
      setCreatingTeacher(false);
    }
  };

  // VIEW STUDENT PROFILE
  const viewStudentProfile = async (studentId) => {
    setProfileLoading(true);
    setSelectedStudent(null);
    setSelectedSectionId("");
    setStudentNumberInput("");
    setMessage("");
    setSuccessMessage("");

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
      setSelectedSectionId(data.section_id || "");
      setStudentNumberInput(data.student_number || "");
    } catch (error) {
      console.error("Student profile error:", error);
      setMessage(
        error.message || "Unable to load student profile."
      );
    } finally {
      setProfileLoading(false);
    }
  };

  // SAVE STUDENT NUMBER WITH DUPLICATE VALIDATION
  const saveStudentNumber = async () => {
    if (!selectedStudent || savingStudentNumber) return;

    setMessage("");
    setSuccessMessage("");

    const studentNumber = studentNumberInput.trim();
    const currentStudentNumber = (
      selectedStudent.student_number || ""
    ).trim();

    if (!studentNumber) {
      setMessage("Please enter the official student number.");
      return;
    }

    if (studentNumber === currentStudentNumber) {
      setMessage("No changes were made to the student number.");
      return;
    }

    setSavingStudentNumber(true);

    try {
      // Check whether another student already uses this number.
      const { data: duplicate, error: duplicateError } =
        await supabase
          .from("profiles")
          .select("id, full_name")
          .eq("role", "student")
          .eq("student_number", studentNumber)
          .neq("id", selectedStudent.id)
          .limit(1);

      if (duplicateError) {
        throw duplicateError;
      }

      if (duplicate && duplicate.length > 0) {
        throw new Error(
          "This student number is already assigned to another student. Please verify the official school records."
        );
      }

      // Save the verified student number.
      const { data, error } = await supabase
        .from("profiles")
        .update({
          student_number: studentNumber
        })
        .eq("id", selectedStudent.id)
        .eq("role", "student")
        .select("id, student_number")
        .single();

      if (error) {
        if (error.code === "23505") {
          throw new Error(
            "This student number is already assigned to another student."
          );
        }

        throw error;
      }

      if (!data) {
        throw new Error(
          "The student number was not updated. Please refresh and try again."
        );
      }

      // Update the selected student profile.
      setSelectedStudent((current) => ({
        ...current,
        student_number: data.student_number
      }));

      setStudentNumberInput(data.student_number || "");

      // Update the student table without reloading the page.
      setStudents((current) =>
        current.map((student) =>
          student.id === selectedStudent.id
            ? {
                ...student,
                student_number: data.student_number
              }
            : student
        )
      );

      setSuccessMessage(
        `Student number successfully updated for ${
          selectedStudent.full_name || "student"
        }.`
      );
    } catch (error) {
      console.error("Student number update error:", error);

      setMessage(
        error.message ||
          "Unable to update student number. Check database permissions."
      );
    } finally {
      setSavingStudentNumber(false);
    }
  };

  // SAVE SECTION ASSIGNMENT
  const saveStudentSection = async () => {
    if (!selectedStudent || savingSection) return;

    setMessage("");
    setSuccessMessage("");

    if (!selectedSectionId) {
      setMessage("Please select a section before saving.");
      return;
    }

    const selectedSection = sections.find(
      (section) => section.id === selectedSectionId
    );

    if (!selectedSection) {
      setMessage("The selected section could not be found.");
      return;
    }

    const sectionName = selectedSection.name.trim();

    const gradeLevel = sectionName.startsWith("11")
      ? "Grade 11"
      : sectionName.startsWith("12")
        ? "Grade 12"
        : null;

    if (!gradeLevel) {
      setMessage(
        "Unable to determine the grade level from the selected section name."
      );
      return;
    }

    setSavingSection(true);

    try {
      const { data, error } = await supabase
        .from("profiles")
        .update({
          section_id: selectedSection.id,
          grade_level: gradeLevel
        })
        .eq("id", selectedStudent.id)
        .eq("role", "student")
        .select("id, section_id, grade_level")
        .single();

      if (error) throw error;

      setSelectedStudent((current) => ({
        ...current,
        section_id: data.section_id,
        grade_level: data.grade_level,
        sections: { name: selectedSection.name }
      }));

      setStudents((current) =>
        current.map((student) =>
          student.id === selectedStudent.id
            ? {
                ...student,
                section_id: data.section_id,
                grade_level: data.grade_level
              }
            : student
        )
      );

      setSuccessMessage(
        `${selectedStudent.full_name || "Student"} has been assigned to ${selectedSection.name}.`
      );
    } catch (error) {
      console.error("Section assignment error:", error);

      setMessage(
        error.message ||
          "Unable to save section assignment. Check database permissions."
      );
    } finally {
      setSavingSection(false);
    }
  };

  // UPDATE STUDENT STATUS
  const updateStudentStatus = async (studentId, newStatus) => {
    const confirmed = window.confirm(
      `Are you sure you want to ${newStatus} this student account?`
    );

    if (!confirmed) return;

    setUpdatingId(studentId);
    setMessage("");
    setSuccessMessage("");

    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          verification_status: newStatus
        })
        .eq("id", studentId)
        .eq("role", "student");

      if (error) throw error;

      setStudents((current) =>
        current.map((student) =>
          student.id === studentId
            ? {
                ...student,
                verification_status: newStatus
              }
            : student
        )
      );

      if (selectedStudent?.id === studentId) {
        setSelectedStudent((current) => ({
          ...current,
          verification_status: newStatus
        }));
      }

      setSuccessMessage(
        `Student account ${newStatus} successfully.`
      );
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

  // DASHBOARD COUNTS
  const pending = students.filter(
    (student) => student.verification_status === "pending"
  ).length;

  const approved = students.filter(
    (student) => student.verification_status === "approved"
  ).length;

  const rejected = students.filter(
    (student) => student.verification_status === "rejected"
  ).length;

  // SECTION NAME
  const getSectionName = (sectionId) => {
    return (
      sections.find((section) => section.id === sectionId)?.name ||
      "Not assigned"
    );
  };

  // STUDENT SEARCH AND FILTER
  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const query = search.toLowerCase().trim();

      const sectionName =
        sections.find(
          (section) => section.id === student.section_id
        )?.name || "";

      const matchesSearch =
        (student.full_name || "").toLowerCase().includes(query) ||
        (student.student_number || "").toLowerCase().includes(query) ||
        (student.grade_level || "").toLowerCase().includes(query) ||
        sectionName.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        (student.verification_status || "pending") === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [students, search, statusFilter, sections]);

  // CLOSE PROFILE MODAL
  const closeStudentProfile = () => {
    if (savingSection || savingStudentNumber) return;

    setSelectedStudent(null);
    setSelectedSectionId("");
    setStudentNumberInput("");
  };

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
            <UserRound size={18} />
            Teacher Accounts
          </a>

          <a href="#website-management" className="sidebar-link">
            <FileEdit size={18} />
            Website Management
          </a>
        </nav>

        <button
          className="sidebar-logout"
          onClick={handleLogout}
        >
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

          <button
            className="refresh-button"
            onClick={loadDashboard}
            disabled={loading}
          >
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

        {/* DASHBOARD STATISTICS */}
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

        {/* WEBSITE MANAGEMENT */}
        <section
          className="dashboard-table-section"
          id="website-management"
        >
          <WebsiteManagement />
        </section>

        {/* TEACHER MANAGEMENT */}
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

          <form
            className="teacher-form"
            onSubmit={createTeacher}
          >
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
                    onChange={(e) =>
                      setTeacherName(e.target.value)
                    }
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
                    onChange={(e) =>
                      setTeacherEmail(e.target.value)
                    }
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
                    onChange={(e) =>
                      setTeacherPassword(e.target.value)
                    }
                    minLength={12}
                    autoComplete="new-password"
                    required
                  />
                </div>
              </label>
            </div>

            <p className="teacher-form-note">
              Provide a temporary password securely to the intended
              teacher. Do not reuse an existing password.
            </p>

            <button
              type="submit"
              className="teacher-create-button"
              disabled={creatingTeacher}
            >
              {creatingTeacher ? (
                <>
                  <Loader2
                    className="dashboard-spinner"
                    size={17}
                  />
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
                      <td>
                        {teacher.full_name || "Unnamed Teacher"}
                      </td>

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

        {/* STUDENT MANAGEMENT */}
        <section
          className="dashboard-table-section"
          id="students"
        >
          <div className="table-heading">
            <div>
              <h2>Student Accounts</h2>

              <p>
                Review, approve, edit student numbers, and assign
                students to their official sections.
              </p>
            </div>
          </div>

          <div className="student-tools">
            <div className="student-search">
              <Search size={18} />

              <input
                type="search"
                placeholder="Search name, student number, grade, or section..."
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
                  <th>Section</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="empty-table">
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
                          {getSectionName(student.section_id)}
                        </td>

                        <td>
                          <span
                            className={`status-badge ${status}`}
                          >
                            {status}
                          </span>
                        </td>

                        <td>
                          <div className="student-actions">
                            <button
                              className="action-view"
                              onClick={() =>
                                viewStudentProfile(student.id)
                              }
                            >
                              <Eye size={15} />
                              View
                            </button>

                            {status !== "approved" && (
                              <button
                                className="action-approve"
                                onClick={() =>
                                  updateStudentStatus(
                                    student.id,
                                    "approved"
                                  )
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
                                  updateStudentStatus(
                                    student.id,
                                    "rejected"
                                  )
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
            Showing {filteredStudents.length} of {students.length}{" "}
            student accounts
          </p>
        </section>
      </main>

      {/* PROFILE LOADING */}
      {profileLoading && (
        <div className="profile-overlay">
          <div className="profile-loading-card">
            <Loader2
              className="dashboard-spinner"
              size={32}
            />
            <p>Loading student profile...</p>
          </div>
        </div>
      )}

      {/* STUDENT PROFILE MODAL */}
      {selectedStudent && (
        <div
          className="profile-overlay"
          onClick={closeStudentProfile}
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
                onClick={closeStudentProfile}
                disabled={
                  savingSection || savingStudentNumber
                }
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
                <h3>
                  {selectedStudent.full_name || "Unnamed Student"}
                </h3>

                <p>
                  Student No.{" "}
                  {selectedStudent.student_number || "Not provided"}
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

            {/* STUDENT DETAILS */}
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

                  <strong>
                    {selectedStudent.sex || "Not provided"}
                  </strong>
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
                    {selectedStudent.emergency_contact_person ||
                      "Not provided"}
                  </strong>
                </div>
              </div>

              <div className="profile-detail">
                <Phone />

                <div>
                  <label>Emergency Contact Number</label>

                  <strong>
                    {selectedStudent.emergency_contact_number ||
                      "Not provided"}
                  </strong>
                </div>
              </div>
            </div>

            {/* STUDENT NUMBER EDITOR */}
            <div className="section-assignment student-number-editor">
              <h3>
                <UserRound size={19} />
                Official Student Number
              </h3>

              <p>
                Update the student's official student number using
                verified school records.
              </p>

              <label htmlFor="student-number-input">
                Student Number
              </label>

              <input
                id="student-number-input"
                type="text"
                value={studentNumberInput}
                onChange={(e) =>
                  setStudentNumberInput(e.target.value)
                }
                placeholder="Enter official student number"
                disabled={savingStudentNumber}
                autoComplete="off"
                spellCheck={false}
              />

              <button
                type="button"
                className="teacher-create-button"
                onClick={saveStudentNumber}
                disabled={
                  savingStudentNumber ||
                  !studentNumberInput.trim() ||
                  studentNumberInput.trim() ===
                    (selectedStudent.student_number || "").trim()
                }
              >
                {savingStudentNumber ? (
                  <>
                    <Loader2
                      className="dashboard-spinner"
                      size={17}
                    />
                    Saving Student Number...
                  </>
                ) : (
                  <>
                    <Save size={17} />
                    Save Student Number
                  </>
                )}
              </button>
            </div>

            {/* SECTION ASSIGNMENT */}
            <div className="section-assignment">
              <h3>
                <GraduationCap size={19} />
                Official Section Assignment
              </h3>

              <p>
                Assign the student's official grade level and section.
                This information is managed by authorized school
                personnel.
              </p>

              <label htmlFor="student-section-select">
                Select Section
              </label>

              <select
                id="student-section-select"
                value={selectedSectionId}
                onChange={(e) =>
                  setSelectedSectionId(e.target.value)
                }
                disabled={savingSection}
              >
                <option value="">Choose a section</option>

                {sections.map((section) => (
                  <option
                    key={section.id}
                    value={section.id}
                  >
                    {section.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="teacher-create-button"
                onClick={saveStudentSection}
                disabled={
                  savingSection ||
                  !selectedSectionId ||
                  selectedSectionId === selectedStudent.section_id
                }
              >
                {savingSection ? (
                  <>
                    <Loader2
                      className="dashboard-spinner"
                      size={17}
                    />
                    Saving Assignment...
                  </>
                ) : (
                  <>
                    <Save size={17} />
                    Save Section Assignment
                  </>
                )}
              </button>

              {sections.length === 0 && (
                <p className="section-assignment-warning">
                  No sections were found in the sections table.
                </p>
              )}
            </div>

            <footer className="profile-modal-footer">
              <button
                className="profile-close-button"
                onClick={closeStudentProfile}
                disabled={
                  savingSection || savingStudentNumber
                }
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
