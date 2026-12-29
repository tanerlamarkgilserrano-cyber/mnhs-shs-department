
import { useEffect, useState } from "react";
import {
  Bell,
  FileEdit,
  Trophy,
  Image,
  Save,
  Trash2,
  Edit,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  X,
  FileText
} from "lucide-react";
import { supabase } from "../lib/supabase";

const PAGE_OPTIONS = [
  ["home", "Home"],
  ["about", "About"],
  ["faculty", "Faculty"],
  ["strands", "Strands"],
  ["announcements", "Announcements"],
  ["activities", "Activities"],
  ["gallery", "Gallery"],
  ["achievements", "Achievements"],
  ["contact", "Contact"]
];

const CATEGORIES = [
  "Academic Excellence",
  "Leadership and Service",
  "Competitions and Recognition",
  "School and Department Milestones"
];

const ANNOUNCEMENT_CATEGORIES = [
  "General Announcement",
  "Academic",
  "School Activities",
  "Student Affairs",
  "Important Notice"
];

const styles = {
  wrapper: {
    width: "100%",
    display: "flex",
    flexDirection: "column",
    gap: "24px",
    color: "#263247"
  },
  heading: {
    marginBottom: "4px",
    color: "#122946",
    fontSize: "25px",
    fontWeight: 800
  },
  muted: {
    color: "#778397",
    fontSize: "14px",
    lineHeight: 1.6
  },
  tabs: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap"
  },
  tab: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "12px 17px",
    border: "1px solid #e5e8ed",
    borderRadius: "9px",
    background: "#fff",
    color: "#43536a",
    fontWeight: 700,
    cursor: "pointer"
  },
  activeTab: {
    background: "#122946",
    color: "#fff",
    borderColor: "#122946"
  },
  card: {
    background: "#fff",
    border: "1px solid #e8eaf0",
    borderRadius: "14px",
    padding: "24px",
    display: "flex",
    flexDirection: "column",
    gap: "18px"
  },
  label: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
    fontSize: "13px",
    fontWeight: 700,
    color: "#35445b"
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    padding: "12px 14px",
    border: "1px solid #dce1e8",
    borderRadius: "8px",
    background: "#fff",
    color: "#263247",
    fontSize: "14px",
    outlineColor: "#b49345"
  },
  textarea: {
    width: "100%",
    boxSizing: "border-box",
    minHeight: "110px",
    padding: "13px 14px",
    border: "1px solid #dce1e8",
    borderRadius: "8px",
    fontFamily: "inherit",
    fontSize: "14px",
    resize: "vertical",
    outlineColor: "#b49345"
  },
  button: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    padding: "11px 17px",
    border: "none",
    borderRadius: "8px",
    background: "#122946",
    color: "#fff",
    fontWeight: 700,
    cursor: "pointer"
  },
  secondaryButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    padding: "10px 14px",
    border: "1px solid #dce1e8",
    borderRadius: "8px",
    background: "#fff",
    color: "#35445b",
    fontWeight: 700,
    cursor: "pointer"
  },
  gold: {
    color: "#b49345"
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
    gap: "16px"
  },
  notice: {
    padding: "13px 15px",
    borderRadius: "8px",
    background: "#f2f5f9",
    color: "#35445b",
    fontSize: "14px"
  },
  item: {
    border: "1px solid #e8eaf0",
    borderRadius: "10px",
    padding: "17px",
    display: "flex",
    flexDirection: "column",
    gap: "12px"
  }
};

function ActionButton({
  children,
  onClick,
  disabled,
  secondary = false,
  type = "button"
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        ...(secondary ? styles.secondaryButton : styles.button),
        opacity: disabled ? 0.6 : 1
      }}
    >
      {children}
    </button>
  );
}

export default function WebsiteManagement() {
  const [activeTab, setActiveTab] = useState("pages");
  const [selectedSlug, setSelectedSlug] = useState("home");

  const [page, setPage] = useState({
    slug: "home",
    label: "",
    title: "",
    description: "",
    sections: [],
    is_published: false
  });

  const [achievements, setAchievements] = useState([]);
  const [editingAchievement, setEditingAchievement] = useState(null);

  const [achievementForm, setAchievementForm] = useState({
    title: "",
    category: CATEGORIES[0],
    description: "",
    achievement_date: "",
    image_path: "",
    document_path: "",
    is_published: false
  });

  const [announcements, setAnnouncements] = useState([]);
  const [editingAnnouncement, setEditingAnnouncement] = useState(null);

  const [announcementForm, setAnnouncementForm] = useState({
    title: "",
    category: "General Announcement",
    description: "",
    announcement_date: "",
    image_path: "",
    is_published: false
  });

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const showError = (err) => {
    console.error(err);
    setError(err.message || "Something went wrong.");
    setMessage("");
  };

  // PAGE EDITOR

  const loadPage = async (slug) => {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const { data, error } = await supabase
        .from("website_pages")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setPage(data);
      } else {
        setPage({
          slug,
          label: "",
          title: "",
          description: "",
          sections: [],
          is_published: false
        });
      }
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  };

  const savePage = async () => {
    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (!page.title.trim()) {
        throw new Error("Please enter a page title.");
      }

      if (!Array.isArray(page.sections)) {
        throw new Error("Page sections must be a valid list.");
      }

      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;

      const payload = {
        slug: selectedSlug,
        label: page.label,
        title: page.title,
        description: page.description,
        sections: page.sections,
        is_published: page.is_published,
        updated_by: userData.user?.id,
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from("website_pages")
        .upsert(payload, { onConflict: "slug" });

      if (error) throw error;

      setMessage("Page content saved successfully.");
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  };

  // ACHIEVEMENTS

  const loadAchievements = async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error } = await supabase
        .from("website_achievements")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setAchievements(data || []);
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  };

  const resetAchievementForm = () => {
    setEditingAchievement(null);
    setAchievementForm({
      title: "",
      category: CATEGORIES[0],
      description: "",
      achievement_date: "",
      image_path: "",
      document_path: "",
      is_published: false
    });
  };

  const uploadFile = async (file, type) => {
    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf"
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG, WebP, and PDF files are allowed.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("File size must not exceed 10 MB.");
      return;
    }

    if (
      (type === "image" && file.type === "application/pdf") ||
      (type === "document" && file.type !== "application/pdf")
    ) {
      setError(
        type === "image"
          ? "Please select an image file."
          : "Please select a PDF document."
      );
      return;
    }

    setUploading(true);
    setError("");
    setMessage("");

    try {
      const extension = file.name.split(".").pop().toLowerCase();
      const safeName = `${crypto.randomUUID()}.${extension}`;
      const path = `achievements/${safeName}`;

      const { error } = await supabase.storage
        .from("website-media")
        .upload(path, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type
        });

      if (error) throw error;

      setAchievementForm((current) => ({
        ...current,
        [type === "image" ? "image_path" : "document_path"]: path
      }));

      setMessage(
        `${type === "image" ? "Image" : "Document"} uploaded successfully.`
      );
    } catch (err) {
      showError(err);
    } finally {
      setUploading(false);
    }
  };

  const saveAchievement = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (!achievementForm.title.trim()) {
        throw new Error("Achievement title is required.");
      }

      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;

      const payload = {
        title: achievementForm.title.trim(),
        category: achievementForm.category,
        description: achievementForm.description,
        achievement_date: achievementForm.achievement_date || null,
        image_path: achievementForm.image_path || null,
        document_path: achievementForm.document_path || null,
        is_published: achievementForm.is_published
      };

      let result;

      if (editingAchievement) {
        result = await supabase
          .from("website_achievements")
          .update(payload)
          .eq("id", editingAchievement);
      } else {
        result = await supabase
          .from("website_achievements")
          .insert({
            ...payload,
            created_by: userData.user?.id
          });
      }

      if (result.error) throw result.error;

      setMessage("Achievement saved successfully.");
      resetAchievementForm();
      await loadAchievements();
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  };

  const editAchievement = (item) => {
    setEditingAchievement(item.id);

    setAchievementForm({
      title: item.title || "",
      category: item.category || CATEGORIES[0],
      description: item.description || "",
      achievement_date: item.achievement_date || "",
      image_path: item.image_path || "",
      document_path: item.document_path || "",
      is_published: item.is_published || false
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteAchievement = async (item) => {
    if (!item?.id) {
      setError("Unable to delete this achievement because its record ID is missing.");
      setMessage("");
      return;
    }

    if (!window.confirm(`Delete "${item.title}" permanently?`)) return;

    setError("");
    setMessage("");

    try {
      // Ask Supabase to return the deleted row.
      // A DELETE request can return no error even when RLS prevents
      // the row from being deleted, so verify that a row was affected.
      const { data: deletedRows, error: deleteError } = await supabase
        .from("website_achievements")
        .delete()
        .eq("id", item.id)
        .select("id");

      if (deleteError) throw deleteError;

      if (!deletedRows || deletedRows.length === 0) {
        throw new Error(
          "No achievement was deleted. Supabase may be blocking this action. Check the DELETE policy for website_achievements and make sure the signed-in admin is allowed to delete records."
        );
      }

      // Remove it from the screen immediately after confirmed deletion.
      setAchievements((current) =>
        current.filter((achievement) => achievement.id !== item.id)
      );

      setMessage("Achievement deleted successfully.");
    } catch (err) {
      showError(err);
    }
  };

  const toggleAchievementPublish = async (item) => {
    try {
      const { error } = await supabase
        .from("website_achievements")
        .update({ is_published: !item.is_published })
        .eq("id", item.id);

      if (error) throw error;

      await loadAchievements();
      setMessage("Publication status updated.");
    } catch (err) {
      showError(err);
    }
  };

  // ANNOUNCEMENTS

  const loadAnnouncements = async () => {
    setLoading(true);
    setError("");

    try {
      const { data, error } = await supabase
        .from("website_announcements")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setAnnouncements(data || []);
    } catch (err) {
      showError(err);
    } finally {
      setLoading(false);
    }
  };

  const resetAnnouncementForm = () => {
    setEditingAnnouncement(null);
    setAnnouncementForm({
      title: "",
      category: "General Announcement",
      description: "",
      announcement_date: "",
      image_path: "",
      is_published: false
    });
  };

  const saveAnnouncement = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    try {
      if (!announcementForm.title.trim()) {
        throw new Error("Announcement title is required.");
      }

      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;

      const payload = {
        title: announcementForm.title.trim(),
        category: announcementForm.category,
        description: announcementForm.description,
        announcement_date: announcementForm.announcement_date || null,
        image_path: announcementForm.image_path || null,
        is_published: announcementForm.is_published
      };

      let result;

      if (editingAnnouncement) {
        result = await supabase
          .from("website_announcements")
          .update(payload)
          .eq("id", editingAnnouncement);
      } else {
        result = await supabase
          .from("website_announcements")
          .insert({
            ...payload,
            created_by: userData.user?.id
          });
      }

      if (result.error) throw result.error;

      setMessage("Announcement saved successfully.");
      resetAnnouncementForm();
      await loadAnnouncements();
    } catch (err) {
      showError(err);
    } finally {
      setSaving(false);
    }
  };

  const editAnnouncement = (item) => {
    setEditingAnnouncement(item.id);

    setAnnouncementForm({
      title: item.title || "",
      category: item.category || "General Announcement",
      description: item.description || "",
      announcement_date: item.announcement_date || "",
      image_path: item.image_path || "",
      is_published: item.is_published || false
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteAnnouncement = async (item) => {
    if (!window.confirm(`Delete "${item.title}" permanently?`)) return;

    setError("");
    setMessage("");

    try {
      const { error } = await supabase
        .from("website_announcements")
        .delete()
        .eq("id", item.id);

      if (error) throw error;

      setMessage("Announcement deleted.");
      await loadAnnouncements();
    } catch (err) {
      showError(err);
    }
  };

  const toggleAnnouncementPublish = async (item) => {
    try {
      const { error } = await supabase
        .from("website_announcements")
        .update({ is_published: !item.is_published })
        .eq("id", item.id);

      if (error) throw error;

      await loadAnnouncements();
      setMessage("Publication status updated.");
    } catch (err) {
      showError(err);
    }
  };

  // STORAGE URL

  const getPublicUrl = (path) => {
    if (!path) return "";

    return supabase.storage
      .from("website-media")
      .getPublicUrl(path).data.publicUrl;
  };

  // LOAD ACTIVE TAB

  useEffect(() => {
    if (activeTab === "pages") {
      loadPage(selectedSlug);
    } else if (activeTab === "achievements") {
      loadAchievements();
    } else if (activeTab === "announcements") {
      loadAnnouncements();
    }
  }, [activeTab, selectedSlug]);

  // MAIN UI

  return (
    <div style={styles.wrapper}>
      <div>
        <h2 style={styles.heading}>Website Content Management</h2>
        <p style={styles.muted}>
          Manage public website pages, achievements, and announcements.
        </p>
      </div>

      {/* TABS */}

      <div style={styles.tabs}>
        <button
          type="button"
          style={{
            ...styles.tab,
            ...(activeTab === "pages" ? styles.activeTab : {})
          }}
          onClick={() => setActiveTab("pages")}
        >
          <FileEdit size={17} />
          Page Editor
        </button>

        <button
          type="button"
          style={{
            ...styles.tab,
            ...(activeTab === "achievements" ? styles.activeTab : {})
          }}
          onClick={() => setActiveTab("achievements")}
        >
          <Trophy size={17} />
          Achievements
        </button>

        <button
          type="button"
          style={{
            ...styles.tab,
            ...(activeTab === "announcements" ? styles.activeTab : {})
          }}
          onClick={() => setActiveTab("announcements")}
        >
          <Bell size={17} />
          Announcements
        </button>
      </div>

      {/* NOTIFICATIONS */}

      {error && (
        <div
          style={{
            ...styles.notice,
            background: "#fff0ef",
            color: "#a52e27"
          }}
        >
          {error}
        </div>
      )}

      {message && (
        <div
          style={{
            ...styles.notice,
            background: "#edf8f0",
            color: "#246b3b"
          }}
        >
          {message}
        </div>
      )}

      {/* PAGE EDITOR */}

      {activeTab === "pages" && (
        <section style={styles.card}>
          <div>
            <h3 style={{ margin: 0, color: "#122946" }}>
              <FileEdit size={19} style={{ verticalAlign: "middle" }} /> Page
              Editor
            </h3>
            <p style={styles.muted}>
              Select a public page and update its content.
            </p>
          </div>

          <label style={styles.label}>
            Select Page
            <select
              style={styles.input}
              value={selectedSlug}
              onChange={(e) => setSelectedSlug(e.target.value)}
            >
              {PAGE_OPTIONS.map(([slug, name]) => (
                <option key={slug} value={slug}>
                  {name}
                </option>
              ))}
            </select>
          </label>

          {loading ? (
            <p style={styles.muted}>
              <Loader2 className="dashboard-spinner" size={18} />
              Loading page...
            </p>
          ) : (
            <>
              <div style={styles.grid}>
                <label style={styles.label}>
                  Section Label
                  <input
                    style={styles.input}
                    value={page.label || ""}
                    onChange={(e) =>
                      setPage({ ...page, label: e.target.value })
                    }
                    placeholder="Example: CELEBRATING EXCELLENCE"
                  />
                </label>

                <label style={styles.label}>
                  Page Title
                  <input
                    style={styles.input}
                    value={page.title || ""}
                    onChange={(e) =>
                      setPage({ ...page, title: e.target.value })
                    }
                    placeholder="Enter page title"
                  />
                </label>
              </div>

              <label style={styles.label}>
                Page Description
                <textarea
                  style={styles.textarea}
                  value={page.description || ""}
                  onChange={(e) =>
                    setPage({ ...page, description: e.target.value })
                  }
                  placeholder="Enter page description..."
                />
              </label>

              <label style={styles.label}>
                Page Sections (JSON)
                <textarea
                  style={{ ...styles.textarea, minHeight: "230px" }}
                  value={JSON.stringify(page.sections || [], null, 2)}
                  onChange={(e) => {
                    try {
                      setPage({
                        ...page,
                        sections: JSON.parse(e.target.value)
                      });
                      setError("");
                    } catch {
                      setError("Your sections JSON is not valid yet.");
                    }
                  }}
                />
                <span style={{ ...styles.muted, fontWeight: 400 }}>
                  Each section should have a title and text property. Keep the
                  JSON format valid.
                </span>
              </label>

              <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <input
                  type="checkbox"
                  checked={!!page.is_published}
                  onChange={(e) =>
                    setPage({ ...page, is_published: e.target.checked })
                  }
                />
                <strong>Publish this page</strong>
              </label>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <ActionButton
                  onClick={savePage}
                  disabled={saving || loading}
                >
                  {saving ? <Loader2 size={17} /> : <Save size={17} />}
                  Save Page
                </ActionButton>

                <ActionButton
                  secondary
                  onClick={() => loadPage(selectedSlug)}
                  disabled={loading || saving}
                >
                  <RefreshCw size={16} />
                  Reload
                </ActionButton>
              </div>
            </>
          )}
        </section>
      )}

      {/* ACHIEVEMENTS */}

      {activeTab === "achievements" && (
        <>
          <form style={styles.card} onSubmit={saveAchievement}>
            <div>
              <h3 style={{ margin: 0, color: "#122946" }}>
                <Trophy size={19} style={{ verticalAlign: "middle" }} />{" "}
                {editingAchievement ? "Edit Achievement" : "Add Achievement"}
              </h3>
              <p style={styles.muted}>
                Add verified achievements and supporting documentation.
              </p>
            </div>

            <label style={styles.label}>
              Achievement Title
              <input
                style={styles.input}
                value={achievementForm.title}
                onChange={(e) =>
                  setAchievementForm({
                    ...achievementForm,
                    title: e.target.value
                  })
                }
                placeholder="Enter achievement title"
                required
              />
            </label>

            <div style={styles.grid}>
              <label style={styles.label}>
                Category
                <select
                  style={styles.input}
                  value={achievementForm.category}
                  onChange={(e) =>
                    setAchievementForm({
                      ...achievementForm,
                      category: e.target.value
                    })
                  }
                >
                  {CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label style={styles.label}>
                Achievement Date
                <input
                  type="date"
                  style={styles.input}
                  value={achievementForm.achievement_date}
                  onChange={(e) =>
                    setAchievementForm({
                      ...achievementForm,
                      achievement_date: e.target.value
                    })
                  }
                />
              </label>
            </div>

            <label style={styles.label}>
              Description
              <textarea
                style={styles.textarea}
                value={achievementForm.description}
                onChange={(e) =>
                  setAchievementForm({
                    ...achievementForm,
                    description: e.target.value
                  })
                }
                placeholder="Describe the achievement..."
              />
            </label>

            <div style={styles.grid}>
              <label style={styles.label}>
                <span>
                  <Image size={16} style={{ verticalAlign: "middle" }} />{" "}
                  Achievement Photo
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) =>
                    uploadFile(e.target.files?.[0], "image")
                  }
                />

                {achievementForm.image_path && (
                  <img
                    src={getPublicUrl(achievementForm.image_path)}
                    alt="Achievement preview"
                    style={{
                      width: "100%",
                      maxHeight: "180px",
                      objectFit: "cover",
                      borderRadius: "8px"
                    }}
                  />
                )}
              </label>

              <label style={styles.label}>
                <span>
                  <FileText size={16} style={{ verticalAlign: "middle" }} />{" "}
                  PDF Documentation
                </span>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) =>
                    uploadFile(e.target.files?.[0], "document")
                  }
                />

                {achievementForm.document_path && (
                  <span style={styles.muted}>
                    PDF uploaded:{" "}
                    {achievementForm.document_path.split("/").pop()}
                  </span>
                )}
              </label>
            </div>

            {uploading && (
              <p style={styles.muted}>
                <Loader2 size={16} /> Uploading file...
              </p>
            )}

            <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <input
                type="checkbox"
                checked={achievementForm.is_published}
                onChange={(e) =>
                  setAchievementForm({
                    ...achievementForm,
                    is_published: e.target.checked
                  })
                }
              />
              <strong>Publish achievement</strong>
            </label>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <ActionButton
                type="submit"
                disabled={saving || uploading}
              >
                {saving ? <Loader2 size={17} /> : <Save size={17} />}
                {editingAchievement
                  ? "Update Achievement"
                  : "Save Achievement"}
              </ActionButton>

              {editingAchievement && (
                <ActionButton
                  secondary
                  onClick={resetAchievementForm}
                >
                  <X size={17} />
                  Cancel Edit
                </ActionButton>
              )}
            </div>
          </form>

          <section style={styles.card}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap"
              }}
            >
              <div>
                <h3 style={{ margin: 0, color: "#122946" }}>
                  Achievement Records
                </h3>
                <p style={styles.muted}>
                  {achievements.length} record(s)
                </p>
              </div>

              <ActionButton secondary onClick={loadAchievements}>
                <RefreshCw size={16} />
                Refresh
              </ActionButton>
            </div>

            {loading ? (
              <p style={styles.muted}>Loading achievements...</p>
            ) : achievements.length === 0 ? (
              <p style={styles.notice}>
                No achievements have been added yet.
              </p>
            ) : (
              <div style={styles.grid}>
                {achievements.map((item) => (
                  <article key={item.id} style={styles.item}>
                    {item.image_path && (
                      <img
                        src={getPublicUrl(item.image_path)}
                        alt={item.title}
                        style={{
                          width: "100%",
                          height: "150px",
                          objectFit: "cover",
                          borderRadius: "8px"
                        }}
                      />
                    )}

                    <div>
                      <span style={{ ...styles.muted, ...styles.gold }}>
                        {item.category}
                      </span>

                      <h4 style={{ margin: "7px 0", color: "#122946" }}>
                        {item.title}
                      </h4>

                      <p style={styles.muted}>
                        {item.description || "No description provided."}
                      </p>

                      {item.achievement_date && (
                        <p style={styles.muted}>
                          {item.achievement_date}
                        </p>
                      )}
                    </div>

                    <strong
                      style={{
                        fontSize: "12px",
                        color: item.is_published ? "#267444" : "#9b762e"
                      }}
                    >
                      {item.is_published ? "PUBLISHED" : "DRAFT"}
                    </strong>

                    {item.document_path && (
                      <a
                        href={getPublicUrl(item.document_path)}
                        target="_blank"
                        rel="noreferrer"
                        style={{ color: "#244e78", fontSize: "13px" }}
                      >
                        <FileText size={15} /> View PDF documentation
                      </a>
                    )}

                    <div
                      style={{
                        display: "flex",
                        gap: 8,
                        flexWrap: "wrap"
                      }}
                    >
                      <ActionButton
                        secondary
                        onClick={() => editAchievement(item)}
                      >
                        <Edit size={15} />
                        Edit
                      </ActionButton>

                      <ActionButton
                        secondary
                        onClick={() => toggleAchievementPublish(item)}
                      >
                        {item.is_published ? (
                          <>
                            <EyeOff size={15} /> Unpublish
                          </>
                        ) : (
                          <>
                            <Eye size={15} /> Publish
                          </>
                        )}
                      </ActionButton>

                      <button
                        type="button"
                        onClick={() => deleteAchievement(item)}
                        style={{
                          ...styles.secondaryButton,
                          color: "#b43b35"
                        }}
                      >
                        <Trash2 size={15} />
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* ANNOUNCEMENTS */}

      {activeTab === "announcements" && (
        <>
          <form style={styles.card} onSubmit={saveAnnouncement}>
            <div>
              <h3 style={{ margin: 0, color: "#122946" }}>
                <Bell size={19} style={{ verticalAlign: "middle" }} />{" "}
                {editingAnnouncement
                  ? "Edit Announcement"
                  : "Create Announcement"}
              </h3>

              <p style={styles.muted}>
                Publish important school announcements and updates.
              </p>
            </div>

            <label style={styles.label}>
              Announcement Title
              <input
                type="text"
                required
                style={styles.input}
                value={announcementForm.title}
                onChange={(e) =>
                  setAnnouncementForm({
                    ...announcementForm,
                    title: e.target.value
                  })
                }
                placeholder="Enter announcement title"
              />
            </label>

            <div style={styles.grid}>
              <label style={styles.label}>
                Category
                <select
                  style={styles.input}
                  value={announcementForm.category}
                  onChange={(e) =>
                    setAnnouncementForm({
                      ...announcementForm,
                      category: e.target.value
                    })
                  }
                >
                  {ANNOUNCEMENT_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>

              <label style={styles.label}>
                Announcement Date
                <input
                  type="date"
                  style={styles.input}
                  value={announcementForm.announcement_date}
                  onChange={(e) =>
                    setAnnouncementForm({
                      ...announcementForm,
                      announcement_date: e.target.value
                    })
                  }
                />
              </label>
            </div>

            <label style={styles.label}>
              Description
              <textarea
                rows={5}
                style={styles.textarea}
                value={announcementForm.description}
                onChange={(e) =>
                  setAnnouncementForm({
                    ...announcementForm,
                    description: e.target.value
                  })
                }
                placeholder="Write the announcement details..."
              />
            </label>

            <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={announcementForm.is_published}
                onChange={(e) =>
                  setAnnouncementForm({
                    ...announcementForm,
                    is_published: e.target.checked
                  })
                }
              />
              <strong>Publish this announcement</strong>
            </label>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <ActionButton type="submit" disabled={saving}>
                {saving ? <Loader2 size={17} /> : <Save size={17} />}
                {editingAnnouncement
                  ? "Update Announcement"
                  : "Save Announcement"}
              </ActionButton>

              {editingAnnouncement && (
                <ActionButton
                  secondary
                  onClick={resetAnnouncementForm}
                >
                  <X size={17} />
                  Cancel Edit
                </ActionButton>
              )}
            </div>
          </form>

          <section style={styles.card}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap"
              }}
            >
              <div>
                <h3 style={{ margin: 0, color: "#122946" }}>
                  Announcement Records
                </h3>
                <p style={styles.muted}>
                  {announcements.length} record(s)
                </p>
              </div>

              <ActionButton secondary onClick={loadAnnouncements}>
                <RefreshCw size={16} />
                Refresh
              </ActionButton>
            </div>

            {loading ? (
              <p style={styles.muted}>Loading announcements...</p>
            ) : announcements.length === 0 ? (
              <p style={styles.notice}>
                No announcements have been added yet.
              </p>
            ) : (
              <div style={styles.grid}>
                {announcements.map((item) => (
                  <article key={item.id} style={styles.item}>
                    <div>
                      <span style={{ ...styles.muted, ...styles.gold }}>
                        {item.category}
                      </span>

                      <h4 style={{ margin: "7px 0", color: "#122946" }}>
                        {item.title}
                      </h4>

                      <p style={styles.muted}>
                        {item.announcement_date || "No date specified"}
                      </p>

                      <p style={styles.muted}>
                        {item.description || "No description provided."}
                      </p>
                    </div>

                    <strong
                      style={{
                        fontSize: "12px",
                        color: item.is_published ? "#267444" : "#9b762e"
                      }}
                    >
                      {item.is_published ? "PUBLISHED" : "DRAFT"}
                    </strong>

                    <div
                      style={{
                        display: "flex",
                        gap: 8,
                        flexWrap: "wrap"
                      }}
                    >
                      <ActionButton
                        secondary
                        onClick={() => editAnnouncement(item)}
                      >
                        <Edit size={15} />
                        Edit
                      </ActionButton>

                      <ActionButton
                        secondary
                        onClick={() => toggleAnnouncementPublish(item)}
                      >
                        {item.is_published ? (
                          <>
                            <EyeOff size={15} /> Unpublish
                          </>
                        ) : (
                          <>
                            <Eye size={15} /> Publish
                          </>
                        )}
                      </ActionButton>

                      <button
                        type="button"
                        onClick={() => deleteAnnouncement(item)}
                        style={{
                          ...styles.secondaryButton,
                          color: "#b43b35"
                        }}
                      >
                        <Trash2 size={15} />
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
