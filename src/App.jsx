import StudentReport from "./components/student-reports/StudentReport";
import "./components/student-reports/StudentReport.css";
import { useState, useEffect } from "react";

import {
  Menu,
  X,
  GraduationCap,
  BookOpen,
  CalendarDays,
  Users,
  Bell,
  ArrowRight,
  ShieldCheck,
  School,
  FileText,
  ChevronRight,
  BookMarked,
  Award,
  LogOut,
  UserRound,
  LayoutDashboard,
  Camera,
  Save,
  Loader2,
  QrCode,
  Download,
  RefreshCw
} from "lucide-react";

import { QRCodeSVG } from "qrcode.react";

import {
  Routes,
  Route,
  Navigate,
  NavLink,
  useLocation
} from "react-router-dom";

import "./App.css";
import { supabase } from "./lib/supabase";

import AdminLogin from "./pages/AdminLogin.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import TeacherLogin from "./pages/TeacherLogin.jsx";
import TeacherDashboard from "./pages/TeacherDashboard.jsx";

const features = [
  {
    icon: CalendarDays,
    title: "Daily Attendance",
    desc: "Check and monitor your daily attendance records."
  },
  {
    icon: FileText,
    title: "Student Reports",
    desc: "Send confidential concerns directly to your class adviser."
  },
  {
    icon: BookOpen,
    title: "Learning Materials",
    desc: "Access learning resources uploaded by your teachers."
  },
  {
    icon: Bell,
    title: "Announcements",
    desc: "Stay informed about important school announcements."
  }
];

const strands = [
  { name: "HUMSS", full: "Humanities and Social Sciences" },
  { name: "STEM", full: "Science, Technology, Engineering and Mathematics" },
  { name: "ABM", full: "Accountancy, Business and Management" },
  { name: "TVL", full: "Technical-Vocational-Livelihood" }
];

const emptyProfile = {
  full_name: "",
  student_number: "",
  student_number_verified: false,
  grade_level: "",
  section_id: "",
  section_name: "",
  date_of_birth: "",
  personal_number: "",
  sex: "",
  place_of_birth: "",
  address: "",
  emergency_contact_person: "",
  emergency_contact_number: "",
  avatar_path: "",
  verification_status: "unavailable"
};

function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return "";

  const birthDate = new Date(`${dateOfBirth}T00:00:00`);

  if (Number.isNaN(birthDate.getTime())) return "";

  const today = new Date();

  let age = today.getFullYear() - birthDate.getFullYear();

  if (
    today.getMonth() < birthDate.getMonth() ||
    (
      today.getMonth() === birthDate.getMonth() &&
      today.getDate() < birthDate.getDate()
    )
  ) {
    age--;
  }

  return age >= 0 ? age : "";
}

function downloadStudentQR() {
  const svg = document.querySelector("#student-qr-code svg");

  if (!svg) return;

  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(svg);

  const blob = new Blob(
    [svgString],
    { type: "image/svg+xml;charset=utf-8" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "MNHS-Student-QR-Code.svg";

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

/* =====================================================
   PUBLIC WEBSITE PAGES
===================================================== */

function HomePage() {
  const { pathname } = useLocation();

  const [pageContent, setPageContent] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);

  const [achievements, setAchievements] = useState([]);
  const [achievementsLoading, setAchievementsLoading] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadPageContent() {
      setPageLoading(true);

      try {
        const slug = pathname === "/" ? "home" : pathname.slice(1);

        const { data, error } = await supabase
          .from("website_pages")
          .select("slug, label, title, description, sections, is_published")
          .eq("slug", slug)
          .eq("is_published", true)
          .maybeSingle();

        if (error) throw error;

        if (active) {
          setPageContent(data);
        }
      } catch (error) {
        console.error("Unable to load public page:", error);

        if (active) {
          setPageContent(null);
        }
      } finally {
        if (active) {
          setPageLoading(false);
        }
      }
    }

    loadPageContent();

    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    if (pathname !== "/achievements") return;

    let active = true;

    async function loadAchievements() {
      setAchievementsLoading(true);

      try {
        const { data, error } = await supabase
          .from("website_achievements")
          .select("*")
          .eq("is_published", true)
          .order("created_at", { ascending: false });

        if (error) throw error;

        if (active) {
          setAchievements(data || []);
        }
      } catch (error) {
        console.error("Unable to load achievements:", error);

        if (active) {
          setAchievements([]);
        }
      } finally {
        if (active) {
          setAchievementsLoading(false);
        }
      }
    }

    loadAchievements();

    return () => {
      active = false;
    };
  }, [pathname]);

  const pages = {
    "/about": {
      label: "ABOUT OUR DEPARTMENT",
      title: "Education with Purpose.",
      description:
        "The Senior High School Department of Maronquillo National High School is committed to helping learners develop their knowledge, skills, character, and sense of responsibility.",
      sections: [
        {
          title: "Our Commitment",
          text: "We aim to provide meaningful learning experiences that prepare students for higher education, employment, entrepreneurship, and responsible citizenship."
        },
        {
          title: "Our Core Values",
          text: "Knowledge, Character, and Service guide our commitment to academic growth, integrity, leadership, and community involvement."
        }
      ]
    },

    "/faculty": {
      label: "MEET OUR EDUCATORS",
      title: "Faculty and Staff",
      description:
        "Meet the teachers and personnel who support the learning and development of our Senior High School students.",
      sections: [
        {
          title: "Faculty Directory",
          text: "Official faculty names, positions, and photographs will be published here once verified and approved by the school."
        }
      ]
    },

    "/strands": {
      label: "ACADEMIC PROGRAMS",
      title: "Explore Our Strands.",
      description:
        "Discover the Senior High School learning pathways offered by the department.",
      sections: strands.map((strand) => ({
        title: strand.name,
        text: strand.full
      }))
    },

    "/announcements": {
      label: "SCHOOL UPDATES",
      title: "Announcements",
      description:
        "Stay informed about important reminders, schedules, and official updates from the Senior High School Department.",
      sections: [
        {
          title: "Official Announcements",
          text: "There are no published announcements to display yet. Please check this page for future school updates."
        }
      ]
    },

    "/activities": {
      label: "CAMPUS LIFE",
      title: "Activities and Events",
      description:
        "Discover the programs, celebrations, competitions, and meaningful experiences that bring the MNHS Senior High School community together.",
      sections: [
        {
          title: "School Programs",
          text: "Explore department-wide programs, educational initiatives, and school celebrations that encourage participation and learning."
        },
        {
          title: "Student Activities",
          text: "Discover activities that develop students' creativity, leadership, teamwork, confidence, and talents."
        },
        {
          title: "Competitions and Events",
          text: "Stay informed about academic contests, sports events, performances, and other school competitions."
        },
        {
          title: "Community Engagement",
          text: "Learn about outreach programs, volunteer initiatives, and collaborative projects that strengthen our school community."
        }
      ]
    },

    "/gallery": {
      label: "MEMORIES AND MOMENTS",
      title: "Our School Gallery",
      description:
        "A visual collection of memorable experiences, celebrations, programs, and accomplishments of the MNHS Senior High School community.",
      sections: [
        {
          title: "School Events",
          text: "Explore photographs documenting school celebrations, department programs, and special events."
        },
        {
          title: "Student Life",
          text: "Discover moments of friendship, collaboration, classroom experiences, and student participation."
        },
        {
          title: "Competitions and Performances",
          text: "View highlights from academic competitions, performances, exhibits, and student showcases."
        },
        {
          title: "Leadership and Community",
          text: "See the meaningful work of student leaders, organizations, volunteers, and community partners."
        }
      ]
    },

    "/achievements": {
      label: "CELEBRATING EXCELLENCE",
      title: "Our Achievements",
      description:
        "A celebration of the dedication, leadership, creativity, and excellence of the Maronquillo National High School Senior High School community.",
      sections: [
        {
          title: "Academic Excellence",
          text: "Recognizing outstanding academic performance, honors, and achievements that reflect students' commitment to learning."
        },
        {
          title: "Leadership and Service",
          text: "Celebrating student leaders, organizations, and volunteers whose initiatives create meaningful contributions to the school and community."
        },
        {
          title: "Competitions and Recognition",
          text: "Featuring verified awards, competition placements, special citations, and recognitions received by students and faculty."
        },
        {
          title: "School and Department Milestones",
          text: "Preserving significant programs, successful projects, partnerships, and milestones of the Senior High School Department."
        }
      ]
    },

    "/contact": {
      label: "GET IN TOUCH",
      title: "Contact Our Department",
      description:
        "For official inquiries and concerns, please coordinate with Maronquillo National High School through its authorized school channels.",
      sections: [
        {
          title: "School Inquiries",
          text: "Official contact details and communication channels will be posted here once confirmed by the school."
        },
        {
          title: "Student Concerns",
          text: "Students may coordinate with their class adviser or the appropriate school personnel for assistance."
        }
      ]
    }
  };

  const page = pageContent || pages[pathname];

  if (!page) return null;

  if (pageLoading && !pageContent && !pages[pathname]) {
    return (
      <section className="section public-page">
        <div className="container">
          <p>Loading page...</p>
        </div>
      </section>
    );
  }

  return (
    <section className="section public-page">
      <div className="container">
        <div className="section-heading">
          <span className="section-label">{page.label}</span>
          <h2>{page.title}</h2>
          <p>{page.description}</p>
        </div>

        <div className="public-page-grid">
          {(page.sections || []).map((item) => (
            <article className="feature-card" key={item.title}>
              <div className="feature-icon">
                <BookOpen size={25} />
              </div>

              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>

        {pathname === "/achievements" && (
          <div className="public-page-grid" style={{ marginTop: "35px" }}>
            {achievementsLoading ? (
              <p>Loading published achievements...</p>
            ) : achievements.length === 0 ? (
              <p>No published achievements yet.</p>
            ) : (
              achievements.map((item) => {
                const imageUrl = item.image_path
                  ? supabase.storage
                      .from("website-media")
                      .getPublicUrl(item.image_path).data.publicUrl
                  : null;

                const documentUrl = item.document_path
                  ? supabase.storage
                      .from("website-media")
                      .getPublicUrl(item.document_path).data.publicUrl
                  : null;

                return (
                  <article className="feature-card" key={item.id}>
                    {imageUrl && (
                      <img
                        src={imageUrl}
                        alt={item.title}
                        style={{
                          width: "100%",
                          maxHeight: "230px",
                          objectFit: "cover",
                          borderRadius: "10px",
                          marginBottom: "18px"
                        }}
                      />
                    )}

                    <span>{item.category}</span>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>

                    {item.achievement_date && (
                      <p>
                        {new Date(
                          `${item.achievement_date}T00:00:00`
                        ).toLocaleDateString("en-PH", {
                          year: "numeric",
                          month: "long",
                          day: "numeric"
                        })}
                      </p>
                    )}

                    {documentUrl && (
                      <a
                        href={documentUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View Documentation (PDF)
                      </a>
                    )}
                  </article>
                );
              })
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/* =====================================================
   MAIN WEBSITE AND STUDENT PORTAL
===================================================== */

function PublicPageContent() {
  const { pathname } = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [session, setSession] = useState(null);

  const [authMode, setAuthMode] = useState("login");
  const [studentNumber, setStudentNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [authMessage, setAuthMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [loading, setLoading] = useState(false);

  const [dashboardTab, setDashboardTab] = useState("overview");

  const [profile, setProfile] = useState(emptyProfile);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);

  const [profileMessage, setProfileMessage] = useState("");
  const [profileMessageType, setProfileMessageType] = useState("");

  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarUploading, setAvatarUploading] = useState(false);

  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [attendanceError, setAttendanceError] = useState("");

  // LEARNING MATERIALS STATES
  const [learningMaterials, setLearningMaterials] = useState([]);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [materialsError, setMaterialsError] = useState("");

  // AUTH SESSION
  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (mounted && !error) {
        setSession(data.session);
      }
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // LOAD STUDENT PROFILE
  useEffect(() => {
    if (session?.user?.id) {
      loadStudentProfile();
    } else {
      setProfile(emptyProfile);
      setAvatarUrl("");
      setProfileLoading(false);

      setAttendanceRecords([]);
      setAttendanceError("");

      setLearningMaterials([]);
      setMaterialsError("");
      setMaterialsLoading(false);
    }
  }, [session?.user?.id]);

  // LOAD ATTENDANCE WHEN STUDENT OPENS ATTENDANCE TAB
  useEffect(() => {
    if (
      dashboardTab === "attendance" &&
      session?.user?.id
    ) {
      loadStudentAttendance();
    }
  }, [dashboardTab, session?.user?.id]);

  // LOAD MATERIALS WHEN STUDENT OPENS MATERIALS TAB
  useEffect(() => {
    if (
      dashboardTab === "materials" &&
      session?.user?.id &&
      profile.verification_status === "approved" &&
      profile.section_id
    ) {
      loadStudentMaterials();
    }
  }, [
    dashboardTab,
    session?.user?.id,
    profile.section_id,
    profile.verification_status
  ]);

  // SCROLL TO STUDENT PORTAL WHEN /student IS OPENED
  useEffect(() => {
    if (pathname !== "/student") return;

    const timer = setTimeout(() => {
      document
        .getElementById("portal")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 150);

    return () => clearTimeout(timer);
  }, [pathname]);

  async function loadStudentProfile() {
    if (!session?.user?.id) return;

    setProfileLoading(true);
    setProfileMessage("");

    setProfile((previous) => ({
      ...previous,
      verification_status: "unavailable"
    }));

    try {
      const { data, error } = await supabase
        .from("profiles")
        .select(`
          id,
          full_name,
          student_number,
          student_number_verified,
          grade_level,
          section_id,
          date_of_birth,
          personal_number,
          sex,
          place_of_birth,
          address,
          emergency_contact_person,
          emergency_contact_number,
          avatar_path,
          verification_status,
          sections(name)
        `)
        .eq("id", session.user.id)
        .single();

      if (error) throw error;

      if (!data.verification_status) {
        throw new Error("Verification status is missing.");
      }

      const sectionName = Array.isArray(data.sections)
        ? data.sections[0]?.name
        : data.sections?.name;

      setProfile({
        ...emptyProfile,
        ...data,
        section_name: sectionName || "",
        date_of_birth: data.date_of_birth || ""
      });

      if (data.avatar_path) {
        const { data: signedData, error: signedError } =
          await supabase.storage
            .from("student-avatars")
            .createSignedUrl(data.avatar_path, 3600);

        if (signedError) throw signedError;

        setAvatarUrl(signedData.signedUrl);
      } else {
        setAvatarUrl("");
      }
    } catch (error) {
      setProfile(emptyProfile);

      setProfileMessage(
        error.message || "Unable to load your student profile."
      );

      setProfileMessageType("error");
    } finally {
      setProfileLoading(false);
    }
  }

  // LOAD ONLY THE LOGGED-IN STUDENT'S ATTENDANCE
  async function loadStudentAttendance() {
    if (!session?.user?.id) return;

    setAttendanceLoading(true);
    setAttendanceError("");

    try {
      const { data, error } = await supabase
        .from("attendance")
        .select(`
          id,
          attendance_date,
          time_in,
          status
        `)
        .eq("student_id", session.user.id)
        .order("attendance_date", { ascending: false })
        .order("time_in", { ascending: false })
        .limit(100);

      if (error) throw error;

      setAttendanceRecords(data || []);
    } catch (error) {
      setAttendanceError(
        error.message || "Unable to load attendance records."
      );
    } finally {
      setAttendanceLoading(false);
    }
  }

  // LOAD PUBLISHED MATERIALS FOR THE STUDENT'S SECTION
  async function loadStudentMaterials() {
    if (!session?.user?.id) return;

    if (!profile.section_id) {
      setLearningMaterials([]);
      setMaterialsError(
        "Your section has not yet been assigned. Please contact your class adviser."
      );
      return;
    }

    setMaterialsLoading(true);
    setMaterialsError("");

    try {
      const { data, error } = await supabase
        .from("learning_materials")
        .select(`
          id,
          title,
          description,
          subject,
          file_name,
          file_path,
          file_url,
          file_size,
          mime_type,
          section_id,
          created_at
        `)
        .eq("is_published", true)
        .or(
          `section_id.is.null,section_id.eq.${profile.section_id}`
        )
        .order("created_at", { ascending: false });

      if (error) throw error;

      setLearningMaterials(data || []);
    } catch (error) {
      console.error("Unable to load learning materials:", error);

      setMaterialsError(
        error.message || "Unable to load learning materials."
      );
    } finally {
      setMaterialsLoading(false);
    }
  }

  // OPEN OR DOWNLOAD A LEARNING MATERIAL
  async function openLearningMaterial(material) {
    const newTab = window.open("about:blank", "_blank");

    setMaterialsError("");

    try {
      let fileUrl = "";

      if (material.file_path) {
        const { data, error } = await supabase.storage
          .from("learning-materials")
          .createSignedUrl(material.file_path, 3600);

        if (error) throw error;

        fileUrl = data.signedUrl;
      } else if (material.file_url) {
        fileUrl = material.file_url;
      } else {
        throw new Error("No file is attached to this material.");
      }

      if (newTab) {
        newTab.location.href = fileUrl;
      } else {
        window.location.href = fileUrl;
      }
    } catch (error) {
      if (newTab) newTab.close();

      console.error("Unable to open learning material:", error);

      setMaterialsError(
        error.message || "Unable to open this learning material."
      );
    }
  }

  // LOGIN AND REGISTRATION
  async function handleAuth(event) {
    event.preventDefault();

    setLoading(true);
    setAuthMessage("");

    try {
      if (authMode === "register") {
        if (!studentNumber.trim()) {
          throw new Error("Please enter your Student Number / LRN.");
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              student_number: studentNumber.trim()
            },
            emailRedirectTo: window.location.origin
          }
        });

        if (error) throw error;

        if (data.session) {
          setAuthMessage(
            "Registration successful! Your account is pending school verification."
          );
        } else {
          setAuthMessage(
            "Registration received! Please verify your email. Your account will remain pending until authorized school personnel verify it."
          );
        }

        setMessageType("success");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

        if (error) throw error;

        setAuthMessage("Login successful!");
        setMessageType("success");
        setDashboardTab("overview");
      }
    } catch (error) {
      setAuthMessage(error.message || "Something went wrong.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    setLoading(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      setAuthMessage(error.message);
      setMessageType("error");
      setLoading(false);
      return;
    }

    setStudentNumber("");
    setEmail("");
    setPassword("");
    setAuthMessage("");
    setMessageType("");
    setDashboardTab("overview");
    setProfile(emptyProfile);
    setAvatarUrl("");

    setAttendanceRecords([]);
    setAttendanceError("");

    setLearningMaterials([]);
    setMaterialsError("");
    setMaterialsLoading(false);

    setLoading(false);
  }

  function changeAuthMode(mode) {
    setAuthMode(mode);
    setAuthMessage("");
    setMessageType("");
    setPassword("");
  }

  function updateProfileField(field, value) {
    setProfile((previous) => ({
      ...previous,
      [field]: value
    }));
  }

  // SAVE PROFILE
  async function handleProfileSave(event) {
    event.preventDefault();

    if (!session?.user?.id) return;

    setProfileSaving(true);
    setProfileMessage("");

    try {
      const updates = {
        full_name: profile.full_name.trim(),
        date_of_birth: profile.date_of_birth || null,
        personal_number: profile.personal_number.trim() || null,
        sex: profile.sex || null,
        place_of_birth: profile.place_of_birth.trim() || null,
        address: profile.address.trim() || null,
        emergency_contact_person:
          profile.emergency_contact_person.trim() || null,
        emergency_contact_number:
          profile.emergency_contact_number.trim() || null
      };

      if (!updates.full_name) {
        throw new Error("Please enter your full name.");
      }

      const { error } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", session.user.id);

      if (error) throw error;

      setProfileMessage("Your profile has been saved successfully.");
      setProfileMessageType("success");

      await loadStudentProfile();
    } catch (error) {
      setProfileMessage(error.message || "Unable to save your profile.");
      setProfileMessageType("error");
    } finally {
      setProfileSaving(false);
    }
  }

  // UPLOAD PROFILE PICTURE
  async function handleAvatarUpload(event) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file || !session?.user?.id) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
      setProfileMessage("Please upload a JPG, PNG, or WebP image.");
      setProfileMessageType("error");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setProfileMessage("Your image must not exceed 2 MB.");
      setProfileMessageType("error");
      return;
    }

    setAvatarUploading(true);
    setProfileMessage("");

    try {
      const extension =
        file.type === "image/jpeg"
          ? "jpg"
          : file.type === "image/png"
            ? "png"
            : "webp";

      const filePath =
        `${session.user.id}/profile-${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("student-avatars")
        .upload(filePath, file, {
          contentType: file.type,
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_path: filePath })
        .eq("id", session.user.id);

      if (updateError) throw updateError;

      const { data: signedData, error: signedError } =
        await supabase.storage
          .from("student-avatars")
          .createSignedUrl(filePath, 3600);

      if (signedError) throw signedError;

      setProfile((previous) => ({
        ...previous,
        avatar_path: filePath
      }));

      setAvatarUrl(signedData.signedUrl);

      setProfileMessage("Profile picture uploaded successfully.");
      setProfileMessageType("success");
    } catch (error) {
      setProfileMessage(
        error.message || "Unable to upload your profile picture."
      );

      setProfileMessageType("error");
    } finally {
      setAvatarUploading(false);
    }
  }

  const links = [
    ["Home", "/"],
    ["About", "/about"],
    ["Faculty", "/faculty"],
    ["Strands", "/strands"],
    ["Announcements", "/announcements"],
    ["Activities", "/activities"],
    ["Gallery", "/gallery"],
    ["Achievements", "/achievements"],
    ["Contact", "/contact"]
  ];

  const dashboardItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "profile", label: "My Profile", icon: UserRound },
    { id: "qr", label: "My QR Code", icon: QrCode },
    { id: "attendance", label: "Attendance", icon: CalendarDays },
    { id: "materials", label: "Learning Materials", icon: BookOpen },
    { id: "reports", label: "Student Reports", icon: FileText }
  ];

  const age = calculateAge(profile.date_of_birth);
  const isApproved = profile.verification_status === "approved";

  const totalPresent = attendanceRecords.filter(
    (record) =>
      String(record.status).toLowerCase() === "present"
  ).length;

  const totalRecords = attendanceRecords.length;

  return (
    <div className="website">
      <style>{`
        /* ACHIEVEMENTS PAGE DESIGN */

        .page-achievements .public-page {
          background: #faf9f5;
          padding-top: 85px;
          padding-bottom: 100px;
        }

        .page-achievements .section-heading {
          max-width: 850px;
          margin: 0 auto 55px;
          text-align: center;
        }

        .page-achievements .section-label {
          color: #b49345;
          letter-spacing: 3px;
          font-weight: 800;
        }

        .page-achievements .section-heading h2 {
          color: #122946;
          font-family: "Playfair Display", serif;
          font-size: clamp(38px, 5vw, 58px);
          margin: 18px 0;
        }

        .page-achievements .section-heading p {
          color: #737d89;
          line-height: 1.8;
          font-size: 16px;
        }

        .page-achievements .public-page-grid {
          max-width: 1100px;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 25px;
        }

        .page-achievements .feature-card {
          background: #ffffff;
          border: 1px solid #e9e2d2;
          border-radius: 16px;
          padding: 32px;
          min-height: 220px;
          box-shadow: 0 10px 30px rgba(18, 41, 70, 0.05);
          transition: transform 0.25s ease, box-shadow 0.25s ease;
        }

        .page-achievements .feature-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 16px 35px rgba(18, 41, 70, 0.10);
        }

        .page-achievements .feature-icon {
          color: #b49345;
          background: #f8f3e7;
          border-radius: 12px;
          width: 52px;
          height: 52px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 22px;
        }

        .page-achievements .feature-card h3 {
          color: #122946;
          font-family: "Playfair Display", serif;
          font-size: 22px;
          margin-bottom: 12px;
        }

        .page-achievements .feature-card p {
          color: #737d89;
          line-height: 1.75;
        }

        .portal-panel {
          max-width: 1050px;
          width: 100%;
          margin: 30px auto 0;
          padding: 30px;
          background: white;
          border-radius: 15px;
          color: #172c48;
          box-shadow: 0 12px 35px rgba(0,0,0,.12);
          box-sizing: border-box;
        }

        .portal-panel h3 {
          margin: 0 0 8px;
          font-size: 25px;
        }

        .portal-subtitle {
          color: #68778a;
          margin-bottom: 22px;
          line-height: 1.6;
        }

        .portal-field {
          display: block;
          margin-bottom: 17px;
        }

        .portal-field span {
          display: block;
          margin-bottom: 7px;
          font-size: 14px;
          font-weight: 600;
        }

        .portal-field input,
        .portal-field select,
        .portal-field textarea {
          box-sizing: border-box;
          width: 100%;
          padding: 13px 14px;
          border: 1px solid #d7dee8;
          border-radius: 8px;
          outline: none;
          font-size: 15px;
          font-family: inherit;
          background: white;
          color: #172c48;
        }

        .portal-field textarea {
          min-height: 90px;
          resize: vertical;
        }

        .portal-field input:focus,
        .portal-field select:focus,
        .portal-field textarea:focus {
          border-color: #bd963e;
          box-shadow: 0 0 0 2px rgba(189,150,62,.15);
        }

        .portal-field input:disabled {
          background: #f0f2f5;
          color: #667085;
          cursor: not-allowed;
        }

        .portal-submit {
          width: 100%;
          border: 0;
          border-radius: 8px;
          padding: 14px;
          background: #17365d;
          color: white;
          font-weight: 700;
          font-size: 15px;
          cursor: pointer;
        }

        .portal-submit:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .portal-switch {
          margin-top: 20px;
          text-align: center;
          color: #68778a;
          font-size: 14px;
        }

        .portal-switch button {
          border: 0;
          background: none;
          color: #a77b24;
          font-weight: 700;
          cursor: pointer;
        }

        .portal-message {
          padding: 12px;
          border-radius: 8px;
          font-size: 14px;
          line-height: 1.5;
          margin-bottom: 18px;
          overflow-wrap: anywhere;
        }

        .portal-message.success {
          background: #e9f7ed;
          color: #216b38;
        }

        .portal-message.error {
          background: #fff0f0;
          color: #a52c2c;
        }

        .portal-dashboard {
          text-align: left;
        }

        .dashboard-icon {
          width: 65px;
          height: 65px;
          margin-bottom: 15px;
          border-radius: 50%;
          background: #edf2f8;
          display: grid;
          place-items: center;
          color: #17365d;
        }

        .portal-layout {
          display: grid;
          grid-template-columns: 220px minmax(0, 1fr);
          gap: 22px;
          margin-top: 25px;
        }

        .portal-sidebar {
          display: flex;
          flex-direction: column;
          gap: 9px;
        }

        .portal-tab {
          display: flex;
          align-items: center;
          gap: 11px;
          width: 100%;
          padding: 14px;
          border: 0;
          border-radius: 9px;
          background: #f4f6f9;
          color: #17365d;
          font-weight: 600;
          cursor: pointer;
          text-align: left;
          transition: .2s ease;
        }

        .portal-tab:hover {
          background: #e9eef5;
        }

        .portal-tab.active {
          background: #17365d;
          color: white;
        }

        .portal-tab:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .portal-main {
          min-width: 0;
        }

        .portal-welcome {
          background: #17365d;
          color: white;
          padding: 27px;
          border-radius: 12px;
          margin-bottom: 18px;
        }

        .portal-welcome h3 {
          color: white;
          margin-bottom: 9px;
        }

        .portal-welcome p {
          color: #e4eaf2;
          margin: 0;
          line-height: 1.6;
        }

        .portal-info-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
          margin-top: 18px;
        }

        .portal-info-card {
          padding: 20px;
          background: #f4f6f9;
          border-radius: 10px;
          color: #17365d;
        }

        .portal-info-card h4 {
          margin: 12px 0 5px;
        }

        .portal-info-card p {
          color: #68778a;
          font-size: 13px;
          line-height: 1.5;
          margin: 0;
        }

        .portal-section-content {
          background: #f8f9fb;
          padding: 25px;
          border-radius: 12px;
          min-height: 220px;
          color: #17365d;
          overflow-wrap: anywhere;
        }

        .portal-section-content h3 {
          margin: 12px 0;
        }

        .portal-section-content p {
          line-height: 1.7;
          color: #68778a;
        }

        .portal-status {
          display: inline-block;
          margin-top: 15px;
          padding: 8px 12px;
          border-radius: 20px;
          background: #fff2d7;
          color: #805d18;
          font-size: 12px;
          font-weight: 700;
        }

        .portal-status.approved {
          background: #e9f7ed;
          color: #216b38;
        }

        .portal-status.rejected {
          background: #fff0f0;
          color: #a52c2c;
        }

        .portal-heading {
          margin-bottom: 18px;
        }

        .portal-heading h3 {
          margin-bottom: 5px;
        }

        .portal-heading p {
          color: #68778a;
        }

        .profile-editor {
          background: #f8f9fb;
          border-radius: 12px;
          padding: 25px;
        }

        .profile-avatar-area {
          display: flex;
          align-items: center;
          gap: 20px;
          margin-bottom: 28px;
          padding-bottom: 22px;
          border-bottom: 1px solid #e0e5ec;
        }

        .profile-avatar {
          width: 112px;
          height: 112px;
          flex-shrink: 0;
          border-radius: 50%;
          overflow: hidden;
          background: #e8edf4;
          display: grid;
          place-items: center;
          color: #17365d;
          border: 4px solid white;
          box-shadow: 0 2px 12px rgba(0,0,0,.10);
        }

        .profile-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .avatar-upload-label {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 11px 15px;
          border-radius: 8px;
          background: #17365d;
          color: white;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }

        .avatar-upload-label.disabled {
          opacity: .6;
          pointer-events: none;
        }

        .profile-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0 15px;
        }

        .profile-form-heading {
          grid-column: 1 / -1;
          margin: 12px 0 15px;
          padding-bottom: 9px;
          border-bottom: 1px solid #e0e5ec;
          font-size: 16px;
          color: #17365d;
        }

        .profile-readonly-note {
          grid-column: 1 / -1;
          color: #68778a;
          font-size: 12px;
          line-height: 1.5;
          margin: -5px 0 14px;
        }

        .profile-save-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          border: 0;
          border-radius: 8px;
          padding: 14px 22px;
          background: #17365d;
          color: white;
          font-weight: 700;
          cursor: pointer;
        }

        .profile-save-button:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .profile-help {
          color: #68778a;
          font-size: 12px;
          line-height: 1.5;
          margin-top: 8px;
        }

        .student-qr-card {
          max-width: 390px;
          margin: 24px auto;
          padding: 25px;
          text-align: center;
          background: white;
          border: 1px solid #e0e5ec;
          border-radius: 14px;
        }

        .student-qr-card svg {
          max-width: 100%;
          height: auto;
        }

        .qr-download-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          margin-top: 20px;
          padding: 13px 20px;
          border: 0;
          border-radius: 8px;
          background: #17365d;
          color: white;
          font-weight: 700;
          cursor: pointer;
        }

        .attendance-record {
          background: white;
          padding: 18px;
          border-radius: 10px;
          border: 1px solid #e0e5ec;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          flex-wrap: wrap;
        }

        .attendance-summary-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 22px;
        }

        .attendance-summary-card {
          background: white;
          padding: 20px;
          border-radius: 10px;
          border: 1px solid #e0e5ec;
        }

        .attendance-summary-card h2 {
          font-size: 30px;
          margin: 10px 0 4px;
        }

        .attendance-summary-card p {
          margin: 0;
          color: #68778a;
        }

        /* LEARNING MATERIALS */

        .materials-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          margin: 20px 0;
        }

        .materials-refresh {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 11px 16px;
          border: 0;
          border-radius: 8px;
          background: #17365d;
          color: white;
          font-weight: 700;
          cursor: pointer;
        }

        .materials-refresh:disabled {
          opacity: .6;
          cursor: not-allowed;
        }

        .materials-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 15px;
          margin-top: 18px;
        }

        .material-card {
          min-width: 0;
          padding: 20px;
          background: white;
          border: 1px solid #e0e5ec;
          border-radius: 11px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .material-card h4 {
          margin: 0;
          color: #17365d;
          font-size: 17px;
          overflow-wrap: anywhere;
        }

        .material-card p {
          margin: 0;
          color: #68778a;
          font-size: 13px;
          line-height: 1.6;
          overflow-wrap: anywhere;
        }

        .material-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
          margin-top: 3px;
        }

        .material-meta span {
          display: inline-block;
          padding: 6px 9px;
          border-radius: 20px;
          background: #edf2f8;
          color: #17365d;
          font-size: 11px;
          font-weight: 700;
        }

        .material-file-name {
          font-size: 12px;
          color: #68778a;
          overflow-wrap: anywhere;
        }

        .material-open-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          margin-top: auto;
          padding: 12px;
          border: 0;
          border-radius: 8px;
          background: #17365d;
          color: white;
          font-weight: 700;
          cursor: pointer;
        }

        .material-open-button:hover,
        .materials-refresh:hover {
          background: #244a78;
        }

        .material-empty {
          padding: 28px 18px;
          text-align: center;
          background: white;
          border: 1px dashed #cbd5e1;
          border-radius: 10px;
        }

        .material-empty h4 {
          margin: 12px 0 7px;
          color: #17365d;
        }

        .material-empty p {
          margin: 0;
          color: #68778a;
        }

        @media (max-width: 700px) {
          .page-achievements .public-page-grid {
            grid-template-columns: 1fr;
          }

          .portal-panel {
            padding: 20px;
          }

          .portal-layout {
            grid-template-columns: 1fr;
          }

          .portal-sidebar {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .portal-tab {
            font-size: 12px;
            padding: 11px;
          }

          .portal-info-grid,
          .profile-grid,
          .materials-grid {
            grid-template-columns: 1fr;
          }

          .profile-form-heading,
          .profile-readonly-note {
            grid-column: 1;
          }

          .profile-avatar-area {
            align-items: flex-start;
            flex-direction: column;
          }
        }

        @media(max-width: 420px) {
          .attendance-summary-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {/* TOP BAR */}
      <div className="topbar">
        <div className="container topbar-inner">
          <span>MARONQUILLO NATIONAL HIGH SCHOOL</span>
          <span>SENIOR HIGH SCHOOL DEPARTMENT</span>
        </div>
      </div>

      {/* HEADER */}
      <header className="header">
        <div className="container header-inner">
          <a href="/" className="brand">
            <div className="brand-logo">
              <img src="/mnhs-logo.webp" alt="Official MNHS Seal" />
            </div>

            <div className="brand-text">
              <h2>MNHS <span>SHS</span></h2>
              <small>Senior High School Department</small>
            </div>
          </a>

          <button
            className="menu-button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>

          <nav className={menuOpen ? "nav active" : "nav"}>
            {links.map(([label, href]) => (
              <NavLink
                key={label}
                to={href}
                end={href === "/"}
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </NavLink>
            ))}

            <NavLink
              to="/student"
              className="login-button"
              onClick={() => setMenuOpen(false)}
            >
              Student Portal <ArrowRight size={17} />
            </NavLink>
          </nav>
        </div>
      </header>

      {/* HOMEPAGE AND STUDENT PORTAL */}
      {pathname === "/" || pathname === "/student" ? (
        <main>
          {/* HERO SECTION */}
          <section className="hero" id="home">
            <div className="container hero-inner">
              <div className="hero-content">
                <div className="eyebrow">
                  <School size={17} />
                  LEARNING • LEADERSHIP • EXCELLENCE
                </div>

                <h1>
                  Shaping Tomorrow,
                  <span>One Student at a Time.</span>
                </h1>

                <p>
                  Welcome to the official Senior High School Department
                  of Maronquillo National High School. A community
                  committed to learning, growth, and excellence.
                </p>

                <div className="hero-actions">
                  <a href="#portal" className="primary-button">
                    Explore Student Portal <ArrowRight size={18} />
                  </a>

                  <a href="#about" className="secondary-button">
                    Discover Our Department
                  </a>
                </div>

                <div className="hero-note">
                  <ShieldCheck size={17} />
                  A community built on knowledge, character, and service.
                </div>
              </div>

              <div className="hero-seal">
                <div className="seal-circle">
                  <img src="/mnhs-logo.webp" alt="MNHS Official Seal" />
                </div>

                <span>KNOWLEDGE • CHARACTER • SERVICE</span>
              </div>
            </div>
          </section>

          {/* WELCOME SECTION */}
          <section className="welcome section" id="about">
            <div className="container welcome-grid">
              <div>
                <span className="section-label">
                  WELCOME TO OUR COMMUNITY
                </span>

                <h2>
                  Education with Purpose.
                  <span>Excellence with Integrity.</span>
                </h2>
              </div>

              <div className="welcome-description">
                <p>
                  Our Senior High School Department provides an
                  environment where students can discover their
                  potential, develop their abilities, and prepare
                  for their future.
                </p>

                <p>
                  Through quality education, meaningful experiences,
                  and responsible leadership, we strive to develop
                  learners who will contribute to their communities
                  and the nation.
                </p>
              </div>
            </div>
          </section>

          {/* DIGITAL CAMPUS */}
          <section className="services section" id="services">
            <div className="container">
              <div className="section-heading">
                <span className="section-label">DIGITAL CAMPUS</span>
                <h2>Your School, Connected.</h2>

                <p>
                  Essential school services designed for students
                  and teachers in one digital platform.
                </p>
              </div>

              <div className="feature-grid">
                {features.map((item) => {
                  const Icon = item.icon;

                  return (
                    <div className="feature-card" key={item.title}>
                      <div className="feature-icon">
                        <Icon size={26} />
                      </div>

                      <h3>{item.title}</h3>
                      <p>{item.desc}</p>

                      <span className="coming-soon">
                        Coming Soon <ChevronRight size={15} />
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* STRANDS */}
          <section className="strands section" id="strands">
            <div className="container">
              <div className="section-heading">
                <span className="section-label">ACADEMIC PROGRAMS</span>
                <h2>Explore Our Strands.</h2>

                <p>
                  Discover learning pathways that develop your
                  knowledge, skills, and future opportunities.
                </p>
              </div>

              <div className="strand-grid">
                {strands.map((strand) => (
                  <div className="strand-card" key={strand.name}>
                    <GraduationCap size={29} />
                    <h3>{strand.name}</h3>
                    <p>{strand.full}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* STUDENT PORTAL */}
          <section className="portal-section" id="portal">
            <div className="container">
              <div className="portal-inner">
                <div className="portal-icon">
                  <ShieldCheck size={43} />
                </div>

                <div className="portal-content">
                  <span className="section-label">
                    STUDENT AND TEACHER ACCESS
                  </span>

                  <h2>A Connected and Secure School Community.</h2>

                  <p>
                    Access your student account and stay connected
                    with your school community.
                  </p>
                </div>
              </div>

              <div className="portal-panel">
                {session ? (
                  profileLoading ? (
                    <div className="portal-section-content">
                      <Loader2 size={35} />
                      <h3>Checking Your Account</h3>

                      <p>
                        Please wait while we retrieve your student profile
                        and verification status.
                      </p>
                    </div>
                  ) : !isApproved ? (
                    <div className="portal-section-content">
                      <ShieldCheck size={42} />

                     {profile.verification_status === "approved" ? (
  <>
    <h3>Account Verified</h3>

    <p>
      Your student account has been successfully verified
      by authorized school personnel.
    </p>

    <span className="portal-status approved">
      APPROVED
    </span>
  </>
) : profile.verification_status === "pending" ? (
  <>
    <h3>Account Pending Verification</h3>

    <p>
      Your registration has been received. Your account
      is waiting for verification by authorized school
      personnel.
    </p>

    <span className="portal-status">
      PENDING VERIFICATION
    </span>
  </>
) : profile.verification_status === "rejected" ? (
  <>
    <h3>Verification Unsuccessful</h3>

    <p>
      Your account could not be verified. Please contact
      authorized school personnel for assistance.
    </p>

    <span className="portal-status rejected">
      VERIFICATION REJECTED
    </span>
  </>
) : (
  <>
    <h3>Verification Status Unavailable</h3>

    <p>
      We could not confirm your account status.
      Access is restricted until your profile can
      be verified.
    </p>

    {profileMessage && (
      <div className="portal-message error">
        {profileMessage}
      </div>
    )}

    <span className="portal-status">
      ACCESS RESTRICTED
    </span>
  </>
)}
                      <div>
                        <button
                          className="profile-save-button"
                          onClick={loadStudentProfile}
                          style={{ marginTop: "22px" }}
                        >
                          <ShieldCheck size={18} />
                          Check Verification Again
                        </button>
                      </div>

                      <button
                        className="portal-tab"
                        onClick={handleLogout}
                        disabled={loading}
                        style={{ marginTop: "12px", width: "auto" }}
                      >
                        <LogOut size={18} />
                        Log Out
                      </button>
                    </div>
                  ) : (
                    <div className="portal-dashboard">
                      <div className="portal-heading">
                        <div className="dashboard-icon">
                          <GraduationCap size={34} />
                        </div>

                        <h3>Welcome to your Student Portal!</h3>

                        <p className="portal-subtitle">
                          Your digital school space.
                        </p>

                        <span className="portal-status approved">
                          ACCOUNT VERIFIED
                        </span>
                      </div>

                      <div className="portal-layout">
                        <aside className="portal-sidebar">
                          {dashboardItems.map((item) => {
                            const Icon = item.icon;

                            return (
                              <button
                                key={item.id}
                                className={
                                  dashboardTab === item.id
                                    ? "portal-tab active"
                                    : "portal-tab"
                                }
                                onClick={() => setDashboardTab(item.id)}
                              >
                                <Icon size={18} />
                                {item.label}
                              </button>
                            );
                          })}

                          <button
                            className="portal-tab"
                            onClick={handleLogout}
                            disabled={loading}
                          >
                            <LogOut size={18} />
                            {loading ? "Logging out..." : "Log Out"}
                          </button>
                        </aside>

                        <div className="portal-main">
                          {/* OVERVIEW */}
                          {dashboardTab === "overview" && (
                            <>
                              <div className="portal-welcome">
                                <h3>
                                  Hello, {profile.full_name || "Student"}!
                                </h3>

                                <p>
                                  Welcome to your MNHS Senior High School
                                  student dashboard.
                                </p>
                              </div>

                              <div className="portal-info-grid">
                                <div className="portal-info-card">
                                  <CalendarDays size={25} />
                                  <h4>Attendance</h4>
                                  <p>View your attendance records.</p>
                                </div>

                                <div className="portal-info-card">
                                  <BookOpen size={25} />
                                  <h4>Learning Materials</h4>
                                  <p>Access your learning resources.</p>
                                </div>

                                <div className="portal-info-card">
                                  <FileText size={25} />
                                  <h4>Student Reports</h4>
                                  <p>Communicate with your adviser.</p>
                                </div>

                                <div className="portal-info-card">
                                  <Users size={25} />
                                  <h4>My Profile</h4>
                                  <p>Manage your student information.</p>
                                </div>
                              </div>
                            </>
                          )}

                          {/* QR CODE */}
                          {dashboardTab === "qr" && (
                            <div className="portal-section-content">
                              <QrCode size={35} />

                              <h3>My Student QR Code</h3>

                              <p>
                                Present this QR code to your authorized teacher
                                when recording your daily attendance.
                              </p>

                              <div className="student-qr-card">
                                <div id="student-qr-code">
                                  <QRCodeSVG
                                    value={JSON.stringify({
                                      type: "MNHS_STUDENT",
                                      studentId: session.user.id
                                    })}
                                    size={230}
                                    level="H"
                                    includeMargin
                                  />
                                </div>

                                <h3>
                                  {profile.full_name || "Student"}
                                </h3>

                                <p>
                                  Student Number:{" "}
                                  {profile.student_number_verified
                                    ? profile.student_number || "Not assigned"
                                    : "Pending school verification"}
                                </p>

                                <span className="portal-status approved">
                                  VERIFIED STUDENT
                                </span>

                                <div>
                                  <button
                                    type="button"
                                    className="qr-download-button"
                                    onClick={downloadStudentQR}
                                  >
                                    <Download size={18} />
                                    Download QR Code
                                  </button>
                                </div>
                              </div>

                              <p className="profile-help">
                                Keep your QR code private. It is intended for
                                attendance verification by authorized teachers.
                              </p>
                            </div>
                          )}

                          {/* PROFILE */}
                          {dashboardTab === "profile" && (
                            <div className="profile-editor">
                              <div className="portal-heading">
                                <h3>My Student Profile</h3>

                                <p>
                                  Review and update your personal information.
                                </p>
                              </div>

                              {profileMessage && (
                                <div
                                  className={`portal-message ${profileMessageType}`}
                                >
                                  {profileMessage}
                                </div>
                              )}

                              {profileLoading ? (
                                <p>Loading your profile...</p>
                              ) : (
                                <>
                                  <div className="profile-avatar-area">
                                    <div className="profile-avatar">
                                      {avatarUrl ? (
                                        <img
                                          src={avatarUrl}
                                          alt="Student profile"
                                        />
                                      ) : (
                                        <UserRound size={48} />
                                      )}
                                    </div>

                                    <div>
                                      <strong>Profile Picture</strong>

                                      <p className="profile-help">
                                        JPG, PNG, or WebP. Maximum file size: 2 MB.
                                      </p>

                                      <label
                                        className={
                                          avatarUploading
                                            ? "avatar-upload-label disabled"
                                            : "avatar-upload-label"
                                        }
                                      >
                                        {avatarUploading ? (
                                          <Loader2 size={17} />
                                        ) : (
                                          <Camera size={17} />
                                        )}

                                        {avatarUploading
                                          ? "Uploading..."
                                          : "Upload Picture"}

                                        <input
                                          type="file"
                                          accept="image/jpeg,image/png,image/webp"
                                          onChange={handleAvatarUpload}
                                          disabled={avatarUploading}
                                          hidden
                                        />
                                      </label>
                                    </div>
                                  </div>

                                  <form onSubmit={handleProfileSave}>
                                    <div className="profile-grid">
                                      <h4 className="profile-form-heading">
                                        Official Student Information
                                      </h4>

                                      <p className="profile-readonly-note">
                                        These records are assigned or verified
                                        by authorized school personnel.
                                      </p>

                                      <label className="portal-field">
  <span>Student Number / LRN</span>

  <input
    type="text"
    value={
      profile.student_number
        ? profile.student_number
        : "Pending school verification"
    }
    disabled
  />
</label>

                                      <label className="portal-field">
                                        <span>Grade Level</span>

                                        <input
                                          value={
                                            profile.grade_level || "Not yet assigned"
                                          }
                                          disabled
                                        />
                                      </label>

                                      <label className="portal-field">
                                        <span>Section</span>

                                        <input
                                          value={
                                            profile.section_name || "Not yet assigned"
                                          }
                                          disabled
                                        />
                                      </label>

                                      <h4 className="profile-form-heading">
                                        Personal Information
                                      </h4>

                                      <label className="portal-field">
                                        <span>Full Name</span>

                                        <input
                                          type="text"
                                          value={profile.full_name}
                                          onChange={(e) =>
                                            updateProfileField(
                                              "full_name",
                                              e.target.value
                                            )
                                          }
                                          placeholder="Enter your complete name"
                                          required
                                        />
                                      </label>

                                      <label className="portal-field">
                                        <span>Date of Birth</span>

                                        <input
                                          type="date"
                                          value={profile.date_of_birth || ""}
                                          onChange={(e) =>
                                            updateProfileField(
                                              "date_of_birth",
                                              e.target.value
                                            )
                                          }
                                        />
                                      </label>

                                      <label className="portal-field">
                                        <span>Age (Automatically Calculated)</span>

                                        <input
                                          value={
                                            age === ""
                                              ? "Not available"
                                              : `${age} years old`
                                          }
                                          disabled
                                        />
                                      </label>

                                      <label className="portal-field">
                                        <span>Personal Mobile Number</span>

                                        <input
                                          type="tel"
                                          value={profile.personal_number || ""}
                                          onChange={(e) =>
                                            updateProfileField(
                                              "personal_number",
                                              e.target.value
                                            )
                                          }
                                          placeholder="Enter your mobile number"
                                        />
                                      </label>

                                      <label className="portal-field">
                                        <span>Sex</span>

                                        <select
                                          value={profile.sex || ""}
                                          onChange={(e) =>
                                            updateProfileField(
                                              "sex",
                                              e.target.value
                                            )
                                          }
                                        >
                                          <option value="">Select</option>
                                          <option value="Male">Male</option>
                                          <option value="Female">Female</option>
                                        </select>
                                      </label>

                                      <label className="portal-field">
                                        <span>Place of Birth</span>

                                        <input
                                          type="text"
                                          value={profile.place_of_birth || ""}
                                          onChange={(e) =>
                                            updateProfileField(
                                              "place_of_birth",
                                              e.target.value
                                            )
                                          }
                                          placeholder="Enter your place of birth"
                                        />
                                      </label>

                                      <label
                                        className="portal-field"
                                        style={{ gridColumn: "1 / -1" }}
                                      >
                                        <span>Complete Address</span>

                                        <textarea
                                          value={profile.address || ""}
                                          onChange={(e) =>
                                            updateProfileField(
                                              "address",
                                              e.target.value
                                            )
                                          }
                                          placeholder="Enter your complete address"
                                        />
                                      </label>

                                      <h4 className="profile-form-heading">
                                        Emergency Contact Information
                                      </h4>

                                      <label className="portal-field">
                                        <span>Emergency Contact Person</span>

                                        <input
                                          type="text"
                                          value={
                                            profile.emergency_contact_person || ""
                                          }
                                          onChange={(e) =>
                                            updateProfileField(
                                              "emergency_contact_person",
                                              e.target.value
                                            )
                                          }
                                          placeholder="Name of parent or guardian"
                                        />
                                      </label>

                                      <label className="portal-field">
                                        <span>Emergency Contact Number</span>

                                        <input
                                          type="tel"
                                          value={
                                            profile.emergency_contact_number || ""
                                          }
                                          onChange={(e) =>
                                            updateProfileField(
                                              "emergency_contact_number",
                                              e.target.value
                                            )
                                          }
                                          placeholder="Enter emergency contact number"
                                        />
                                      </label>
                                    </div>

                                    <p className="profile-help">
                                      Please ensure that your information is
                                      accurate. Contact your school office if
                                      your official student records need correction.
                                    </p>

                                    <button
                                      type="submit"
                                      className="profile-save-button"
                                      disabled={profileSaving}
                                    >
                                      {profileSaving ? (
                                        <Loader2 size={18} />
                                      ) : (
                                        <Save size={18} />
                                      )}

                                      {profileSaving
                                        ? "Saving..."
                                        : "Save Changes"}
                                    </button>
                                  </form>
                                </>
                              )}
                            </div>
                          )}

                          {/* ATTENDANCE */}
                          {dashboardTab === "attendance" && (
                            <div className="portal-section-content">
                              <div className="portal-heading">
                                <CalendarDays size={35} />

                                <h3>Daily Attendance</h3>

                                <p>
                                  View your official attendance records
                                  recorded by your authorized teachers.
                                </p>
                              </div>

                              <button
                                type="button"
                                className="profile-save-button"
                                onClick={loadStudentAttendance}
                                disabled={attendanceLoading}
                                style={{ marginBottom: "20px" }}
                              >
                                {attendanceLoading ? (
                                  <Loader2 size={18} />
                                ) : (
                                  <CalendarDays size={18} />
                                )}

                                {attendanceLoading
                                  ? "Refreshing..."
                                  : "Refresh Records"}
                              </button>

                              {attendanceError && (
                                <div className="portal-message error">
                                  {attendanceError}
                                </div>
                              )}

                              <div className="attendance-summary-grid">
                                <div className="attendance-summary-card">
                                  <CalendarDays
                                    size={25}
                                    color="#216b38"
                                  />

                                  <h2 style={{ color: "#216b38" }}>
                                    {totalPresent}
                                  </h2>

                                  <p>Total Present</p>
                                </div>

                                <div className="attendance-summary-card">
                                  <FileText
                                    size={25}
                                    color="#17365d"
                                  />

                                  <h2 style={{ color: "#17365d" }}>
                                    {totalRecords}
                                  </h2>

                                  <p>Total Records</p>
                                </div>
                              </div>

                              {attendanceLoading &&
                              attendanceRecords.length === 0 ? (
                                <div style={{ padding: "20px 0" }}>
                                  <Loader2 size={25} />
                                  <p>
                                    Loading your attendance records...
                                  </p>
                                </div>
                              ) : attendanceRecords.length === 0 ? (
                                <div
                                  style={{
                                    background: "white",
                                    padding: "25px",
                                    borderRadius: "10px",
                                    textAlign: "center"
                                  }}
                                >
                                  <CalendarDays size={35} />

                                  <h3>No Attendance Records Yet</h3>

                                  <p>
                                    Your attendance records will appear here
                                    after your authorized teacher scans your
                                    student QR code.
                                  </p>
                                </div>
                              ) : (
                                <div>
                                  <div
                                    style={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                      gap: "10px",
                                      flexWrap: "wrap",
                                      marginBottom: "15px"
                                    }}
                                  >
                                    <strong>Attendance History</strong>

                                    <span className="portal-status approved">
                                      {totalRecords} RECORD(S)
                                    </span>
                                  </div>

                                  <div style={{ display: "grid", gap: "13px" }}>
                                    {attendanceRecords.map((record) => {
                                      const attendanceDate =
                                        record.attendance_date
                                          ? new Date(
                                              `${record.attendance_date}T00:00:00`
                                            ).toLocaleDateString("en-PH", {
                                              year: "numeric",
                                              month: "long",
                                              day: "numeric"
                                            })
                                          : "Date unavailable";

                                      const timeIn = record.time_in
                                        ? new Date(
                                            record.time_in
                                          ).toLocaleTimeString("en-PH", {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                            hour12: true
                                          })
                                        : "Not recorded";

                                      const status =
                                        record.status || "Recorded";

                                      return (
                                        <div
                                          key={record.id}
                                          className="attendance-record"
                                        >
                                          <div>
                                            <strong>
                                              {attendanceDate}
                                            </strong>

                                            <p style={{ margin: "7px 0 0" }}>
                                              TIME IN: {timeIn}
                                            </p>
                                          </div>

                                          <span className="portal-status approved">
                                            {status.toUpperCase()}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* LEARNING MATERIALS */}
                          {dashboardTab === "materials" && (
                            <div className="portal-section-content">
                              <div className="portal-heading">
                                <BookOpen size={35} />

                                <h3>Learning Materials</h3>

                                <p>
                                  Access learning resources uploaded by your
                                  teachers. Materials assigned to your section
                                  and resources available to all sections
                                  will appear here.
                                </p>
                              </div>

                              <div className="materials-toolbar">
                                <div>
                                  <strong>
                                    {profile.section_name || "My Section"}
                                  </strong>

                                  <p style={{ margin: "5px 0 0", fontSize: "13px" }}>
                                    {learningMaterials.length} published material(s)
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  className="materials-refresh"
                                  onClick={loadStudentMaterials}
                                  disabled={
                                    materialsLoading || !profile.section_id
                                  }
                                >
                                  {materialsLoading ? (
                                    <Loader2 size={17} />
                                  ) : (
                                    <RefreshCw size={17} />
                                  )}

                                  {materialsLoading
                                    ? "Loading..."
                                    : "Refresh Materials"}
                                </button>
                              </div>

                              {materialsError && (
                                <div className="portal-message error">
                                  {materialsError}
                                </div>
                              )}

                              {!profile.section_id ? (
                                <div className="material-empty">
                                  <Users size={35} />

                                  <h4>Section Not Assigned</h4>

                                  <p>
                                    Your section has not yet been assigned to
                                    your student profile. Please contact your
                                    class adviser.
                                  </p>
                                </div>
                              ) : materialsLoading &&
                                learningMaterials.length === 0 ? (
                                <div className="material-empty">
                                  <Loader2 size={30} />

                                  <h4>Loading Learning Materials</h4>

                                  <p>
                                    Please wait while we retrieve your resources.
                                  </p>
                                </div>
                              ) : materialsError ? (
                                <div className="material-empty">
                                  <BookOpen size={35} />

                                  <h4>Unable to Load Materials</h4>

                                  <p>
                                    Please refresh the section or try again later.
                                  </p>
                                </div>
                              ) : learningMaterials.length === 0 ? (
                                <div className="material-empty">
                                  <BookOpen size={38} />

                                  <h4>No Learning Materials Yet</h4>

                                  <p>
                                    There are currently no published learning
                                    materials available for your section.
                                  </p>
                                </div>
                              ) : (
                                <div className="materials-grid">
                                  {learningMaterials.map((material) => {
                                    const uploadedDate = material.created_at
                                      ? new Date(
                                          material.created_at
                                        ).toLocaleDateString("en-PH", {
                                          year: "numeric",
                                          month: "long",
                                          day: "numeric"
                                        })
                                      : "Date unavailable";

                                    const fileSize = material.file_size
                                      ? material.file_size >= 1024 * 1024
                                        ? `${(
                                            material.file_size /
                                            (1024 * 1024)
                                          ).toFixed(2)} MB`
                                        : `${(
                                            material.file_size / 1024
                                          ).toFixed(1)} KB`
                                      : "";

                                    return (
                                      <article
                                        className="material-card"
                                        key={material.id}
                                      >
                                        <div>
                                          <BookOpen
                                            size={27}
                                            color="#b49345"
                                          />

                                          <h4 style={{ marginTop: "12px" }}>
                                            {material.title || "Untitled Material"}
                                          </h4>
                                        </div>

                                        {material.subject && (
                                          <div className="material-meta">
                                            <span>{material.subject}</span>
                                          </div>
                                        )}

                                        {material.description && (
                                          <p>{material.description}</p>
                                        )}

                                        <div className="material-file-name">
                                          <FileText
                                            size={14}
                                            style={{
                                              display: "inline",
                                              verticalAlign: "middle",
                                              marginRight: "5px"
                                            }}
                                          />

                                          {material.file_name ||
                                            "Attached learning resource"}

                                          {fileSize && ` • ${fileSize}`}
                                        </div>

                                        <p style={{ fontSize: "12px" }}>
                                          Uploaded: {uploadedDate}
                                        </p>

                                        <button
                                          type="button"
                                          className="material-open-button"
                                          onClick={() =>
                                            openLearningMaterial(material)
                                          }
                                        >
                                          <Download size={17} />
                                          Open / Download Material
                                        </button>
                                      </article>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}

                          {/* STUDENT REPORTS */}
                          {dashboardTab === "reports" && (
                            <StudentReport session={session} />
                          )}
                        </div>
                      </div>
                    </div>
                  )
                ) : (
                  <>
                    <h3>
                      {authMode === "register"
                        ? "Create Student Account"
                        : "Student Login"}
                    </h3>

                    <p className="portal-subtitle">
                      {authMode === "register"
                        ? "Register using your student details and email address."
                        : "Sign in to access your student account."}
                    </p>

                    {authMessage && (
                      <div className={`portal-message ${messageType}`}>
                        {authMessage}
                      </div>
                    )}

                    <form onSubmit={handleAuth}>
                      {authMode === "register" && (
                        <label className="portal-field">
                          <span>Student Number / LRN</span>

                          <input
                            type="text"
                            value={studentNumber}
                            onChange={(e) =>
                              setStudentNumber(e.target.value)
                            }
                            placeholder="Enter your Student Number / LRN"
                            autoComplete="off"
                            required
                          />
                        </label>
                      )}

                      <label className="portal-field">
                        <span>Email Address</span>

                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="Enter your email address"
                          autoComplete="email"
                          required
                        />
                      </label>

                      <label className="portal-field">
                        <span>Password</span>

                        <input
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter your password"
                          autoComplete={
                            authMode === "register"
                              ? "new-password"
                              : "current-password"
                          }
                          minLength={6}
                          required
                        />
                      </label>

                      <button
                        type="submit"
                        className="portal-submit"
                        disabled={loading}
                      >
                        {loading
                          ? "Please wait..."
                          : authMode === "register"
                            ? "Create Account"
                            : "Sign In"}
                      </button>
                    </form>

                    <div className="portal-switch">
                      {authMode === "register"
                        ? "Already have an account? "
                        : "Don't have an account? "}

                      <button
                        type="button"
                        onClick={() =>
                          changeAuthMode(
                            authMode === "register"
                              ? "login"
                              : "register"
                          )
                        }
                      >
                        {authMode === "register"
                          ? "Sign In"
                          : "Register"}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </section>

          {/* CORE VALUES */}
          <section className="values section">
            <div className="container values-grid">
              <div>
                <BookMarked size={30} />
                <h3>Knowledge</h3>
                <p>
                  Promoting lifelong learning and academic excellence.
                </p>
              </div>

              <div>
                <Award size={30} />
                <h3>Character</h3>
                <p>
                  Developing responsible, disciplined, and principled learners.
                </p>
              </div>

              <div>
                <Users size={30} />
                <h3>Service</h3>
                <p>
                  Building leaders who serve their school and community.
                </p>
              </div>
            </div>
          </section>
        </main>
      ) : (
        <main
          className={
            pathname === "/achievements"
              ? "page-achievements"
              : ""
          }
        >
          <HomePage />
        </main>
      )}

      {/* FOOTER */}
      <footer id="contact">
        <div className="container footer-inner">
          <div className="footer-brand">
            <img src="/mnhs-logo.webp" alt="MNHS Seal" />

            <div>
              <strong>MNHS SHS DEPARTMENT</strong>
              <p>Maronquillo National High School</p>
            </div>
          </div>

          <div className="footer-message">
            <span>KNOWLEDGE • CHARACTER • SERVICE</span>

            <small>
              © {new Date().getFullYear()} Maronquillo National High School.
              All rights reserved.
            </small>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* =====================================================
   MAIN ROUTING
===================================================== */

function App() {
  return (
    <Routes>
      <Route path="/" element={<PublicPageContent />} />
      <Route path="/about" element={<PublicPageContent />} />
      <Route path="/faculty" element={<PublicPageContent />} />
      <Route path="/strands" element={<PublicPageContent />} />
      <Route path="/announcements" element={<PublicPageContent />} />
      <Route path="/activities" element={<PublicPageContent />} />
      <Route path="/gallery" element={<PublicPageContent />} />
      <Route path="/achievements" element={<PublicPageContent />} />
      <Route path="/contact" element={<PublicPageContent />} />
      <Route path="/student" element={<PublicPageContent />} />

      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin/dashboard" element={<AdminDashboard />} />

      <Route path="/teacher/login" element={<TeacherLogin />} />
      <Route path="/teacher/dashboard" element={<TeacherDashboard />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;