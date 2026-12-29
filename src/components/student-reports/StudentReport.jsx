
import { useCallback, useEffect, useState } from "react";
import {
  FileText,
  Send,
  RefreshCw,
  Clock,
  CheckCircle2,
  Loader2,
  AlertCircle
} from "lucide-react";

import { supabase } from "../../lib/supabase";

export default function StudentReport({ session }) {
  const [teachers, setTeachers] = useState([]);
  const [reports, setReports] = useState([]);

  const [selectedTeacher, setSelectedTeacher] = useState("");
  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const studentId = session?.user?.id;

  const loadReportsData = useCallback(async () => {
    if (!studentId) return;

    setLoading(true);
    setError("");

    try {
      const [teacherResult, reportResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name")
          .eq("role", "teacher")
          .order("full_name", { ascending: true }),

        supabase
          .from("student_reports")
          .select("id, adviser_id, message, status, created_at")
          .eq("student_id", studentId)
          .order("created_at", { ascending: false })
      ]);

      if (teacherResult.error) throw teacherResult.error;
      if (reportResult.error) throw reportResult.error;

      setTeachers(teacherResult.data || []);
      setReports(reportResult.data || []);
    } catch (err) {
      console.error("Student reports loading error:", err);
      setError(err.message || "Unable to load student reports.");
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    loadReportsData();
  }, [loadReportsData]);

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!studentId) {
      setError("Please sign in to submit a report.");
      return;
    }

    if (!selectedTeacher) {
      setError("Please select a teacher.");
      return;
    }

    const trimmedMessage = message.trim();

    if (!trimmedMessage) {
      setError("Please enter your concern or report.");
      return;
    }

    setSubmitting(true);

    try {
      const { error: submitError } = await supabase
        .from("student_reports")
        .insert({
          student_id: studentId,
          adviser_id: selectedTeacher,
          message: trimmedMessage,
          status: "pending"
        });

      if (submitError) throw submitError;

      setMessage("");
      setSelectedTeacher("");
      setSuccess("Your report has been submitted successfully.");

      await loadReportsData();
    } catch (err) {
      console.error("Student report submission error:", err);
      setError(err.message || "Unable to submit your report.");
    } finally {
      setSubmitting(false);
    }
  }

  function getStatusIcon(status) {
    switch (status) {
      case "reviewing":
        return <Clock size={16} />;

      case "resolved":
        return <CheckCircle2 size={16} />;

      default:
        return <AlertCircle size={16} />;
    }
  }

  function getStatusLabel(status) {
    switch (status) {
      case "reviewing":
        return "Under Review";

      case "resolved":
        return "Resolved";

      default:
        return "Pending";
    }
  }

  function getTeacherName(teacherId) {
    const teacher = teachers.find(
      (item) => item.id === teacherId
    );

    return teacher?.full_name || "Assigned Teacher";
  }

  function formatDate(date) {
    return new Date(date).toLocaleString("en-PH", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  }

  if (!studentId) {
    return (
      <div className="student-report-page">
        <p>Please sign in to access Student Reports.</p>
      </div>
    );
  }

  return (
    <div className="student-report-page">
      <div className="student-report-header">
        <div>
          <div className="student-report-title">
            <FileText size={27} />
            <h3>Student Reports</h3>
          </div>

          <p>
            Submit your concerns directly to a teacher and monitor
            the status of your reports.
          </p>
        </div>

        <button
          type="button"
          className="student-report-refresh"
          onClick={loadReportsData}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <form
        className="student-report-form"
        onSubmit={handleSubmit}
      >
        <h4>Submit a New Report</h4>

        <label htmlFor="report-teacher">
          Select Teacher
        </label>

        <select
          id="report-teacher"
          value={selectedTeacher}
          onChange={(event) =>
            setSelectedTeacher(event.target.value)
          }
          disabled={submitting || loading}
          required
        >
          <option value="">Choose a teacher</option>

          {teachers.map((teacher) => (
            <option key={teacher.id} value={teacher.id}>
              {teacher.full_name}
            </option>
          ))}
        </select>

        {teachers.length === 0 && !loading && (
          <p className="student-report-hint">
            No available teacher accounts were found.
          </p>
        )}

        <label htmlFor="report-message">
          Your Concern or Report
        </label>

        <textarea
          id="report-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Write your concern here..."
          rows={6}
          maxLength={5000}
          disabled={submitting}
          required
        />

        <div className="student-report-form-footer">
          <span>{message.length}/5000 characters</span>

          <button
            type="submit"
            disabled={
              submitting ||
              loading ||
              teachers.length === 0
            }
          >
            {submitting ? (
              <>
                <Loader2 size={17} className="report-spinner" />
                Submitting...
              </>
            ) : (
              <>
                <Send size={17} />
                Submit Report
              </>
            )}
          </button>
        </div>
      </form>

      {error && (
        <div className="student-report-alert error">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {success && (
        <div className="student-report-alert success">
          <CheckCircle2 size={17} />
          {success}
        </div>
      )}

      <div className="student-report-history">
        <div className="student-report-history-heading">
          <div>
            <h4>My Submitted Reports</h4>
            <p>Track the status of your submitted concerns.</p>
          </div>

          <span>{reports.length} Reports</span>
        </div>

        {loading ? (
          <div className="student-report-empty">
            <Loader2 size={25} className="report-spinner" />
            <p>Loading your reports...</p>
          </div>
        ) : reports.length === 0 ? (
          <div className="student-report-empty">
            <FileText size={32} />
            <h4>No Reports Yet</h4>
            <p>Your submitted reports will appear here.</p>
          </div>
        ) : (
          <div className="student-report-list">
            {reports.map((report) => (
              <article
                className="student-report-card"
                key={report.id}
              >
                <div className="student-report-card-top">
                  <span className="student-report-teacher">
                    To: {getTeacherName(report.adviser_id)}
                  </span>

                  <span
                    className={`student-report-status ${report.status}`}
                  >
                    {getStatusIcon(report.status)}
                    {getStatusLabel(report.status)}
                  </span>
                </div>

                <p className="student-report-message">
                  {report.message}
                </p>

                <span className="student-report-date">
                  <Clock size={14} />
                  Submitted: {formatDate(report.created_at)}
                </span>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
