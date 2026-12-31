
import { useState, useEffect } from "react";
import "./App.css";

const API_URL = "http://127.0.0.1:8000";

const sections = [
  { key: "technical_skills", title: "Technical Skills" },
  { key: "education", title: "Education" },
  { key: "work_experience", title: "Work Experience"},
  { key: "projects", title: "Projects" },
  { key: "certifications", title: "Certifications" },
];

const navigation = [
  {
    items: [
      { id: "upload", label: "Upload Resume", icon: "↑" },
      { id: "resumes", label: "My Resumes", icon: "▤" },
    ],
  },
  {
    items: [
      { id: "ats", label: "ATS Score Checker", icon: "▥" },
      { id: "matcher", label: "Job Description Matcher", icon: "⇄" },
    ],
  },
  {
    items: [
      { id: "profile", label: "Profile", icon: "👤" },
      { id: "settings", label: "Settings", icon: "⚙" },
    ],
  },
];

const getSavedUser = () => {
  try {
    const savedUser = sessionStorage.getItem("resumeParserUser");
    return savedUser ? JSON.parse(savedUser) : null;
  } catch {
    return null;
  }
};

const ThemeToggleButton = ({ theme, setTheme }) => {
  return (
    <button
      className="theme-toggle"
      onClick={() => setTheme(theme === "light" ? "dark" : "light")}
      title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
    >
      {theme === "light" ? "🌙" : "☀️"}
    </button>
  );
};

function App() {
  // ==========================================
  // DASHBOARD STATES
  // ==========================================

  const [activePage, setActivePage] = useState(() => {
    return sessionStorage.getItem("resumeParserActivePage") || "upload";
  });

  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [resumes, setResumes] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [selectedResumeId, setSelectedResumeId] = useState("");

  // ==========================================
  // ATS STATES
  // ==========================================

  const [atsReport, setAtsReport] = useState(null);
  const [atsLoading, setAtsLoading] = useState(false);
  const [atsError, setAtsError] = useState("");

  // ==========================================
  // JOB DESCRIPTION MATCHER STATES
  // ==========================================

  const [jobDescription, setJobDescription] = useState("");
  const [jdReport, setJdReport] = useState(null);
  const [jdLoading, setJdLoading] = useState(false);
  const [jdError, setJdError] = useState("");

  // ==========================================
  // AUTHENTICATION STATES
  // ==========================================

  const [accessToken, setAccessToken] = useState(() => {
    return sessionStorage.getItem("resumeParserToken") || "";
  });

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return Boolean(sessionStorage.getItem("resumeParserToken"));
  });

  const [currentUser, setCurrentUser] = useState(() => getSavedUser());

  // Keep authenticated users on the dashboard URL.
  useEffect(() => {
    if (isAuthenticated) {
      if (window.location.pathname !== "/dashboard") {
        window.history.replaceState(null, "", "/dashboard");
      }
    }
  }, [isAuthenticated]);

  // Authentication screen modes:
  // signup, login, forgot-password, verify-otp, reset-password
  const [authMode, setAuthMode] = useState(() => {
    return (
      sessionStorage.getItem("resumeParserAuthMode") ||
      (localStorage.getItem("resumeParserHasAccount") === "true"
        ? "login"
        : "signup")
    );
  });

  const [authForm, setAuthForm] = useState({
    full_name: "",
    email: "",
    password: "",
    confirm_password: "",
  });

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");

  // Forgot Password states.
  const [resetEmail, setResetEmail] = useState("");
  const [resetOTP, setResetOTP] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  // Save current page and authentication screen.
  useEffect(() => {
    sessionStorage.setItem("resumeParserActivePage", activePage);
  }, [activePage]);

  useEffect(() => {
    sessionStorage.setItem("resumeParserAuthMode", authMode);
  }, [authMode]);

  // ==========================================
  // THEME STATES
  // ==========================================

  const [theme, setTheme] = useState(
    localStorage.getItem("resumeParserTheme") || "light"
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("resumeParserTheme", theme);
  }, [theme]);

  // ==========================================
  // PROFILE STATES
  // ==========================================

  const [profile, setProfile] = useState({
    full_name: "",
    email: "",
    phone: "",
    professional_summary: "",
    technical_skills: [],
    education: [],
    work_experience: [],
    projects: [],
    certifications: [],
  });

  const [savedProfile, setSavedProfile] = useState(null);

  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);

  const [profileMode, setProfileMode] = useState("choose");

  const [profileResumes, setProfileResumes] = useState([]);
  const [selectedProfileResume, setSelectedProfileResume] = useState("");

  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  const [resumeView, setResumeView] = useState(
    localStorage.getItem("resumeView") || "list"
  );

  useEffect(() => {
    localStorage.setItem("resumeView", resumeView);
  }, [resumeView]);

  // ==========================================
  // FETCH RESUMES
  // ==========================================

  const fetchResumes = async () => {
    try {
      setHistoryLoading(true);

      const response = await fetch(`${API_URL}/resumes`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch resume history");
      }

      const data = await response.json();

      setResumes(
        Array.isArray(data)
          ? data
          : Array.isArray(data.resumes)
            ? data.resumes
            : []
      );
    } catch (err) {
      console.error("History error:", err);
      setResumes([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && accessToken) {
      fetchResumes();
      fetchProfile();
    }
  }, [isAuthenticated, accessToken]);

  // ==========================================
  // FETCH USER PROFILE
  // ==========================================


const fetchProfile = async () => {
  try {
    setProfileLoading(true);
    setProfileError("");

    const response = await fetch(`${API_URL}/profile`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      throw new Error("Failed to load profile");
    }

    const result = await response.json();

    if (result.exists && result.profile) {
      setProfile(result.profile);
      setSavedProfile(result.profile);
      setProfileMode("view");
    } else {
      setSavedProfile(null);
      setProfileMode("choose");
    }
  } catch (error) {
    setProfileError(error.message);
  } finally {
    setProfileLoading(false);
  }
};




  // ==========================================
  // SAVE USER PROFILE
  // ==========================================

 
const saveProfile = async () => {
  try {
    setProfileSaving(true);
    setProfileError("");
    setProfileMessage("");

    const profileToSave = {
      ...profile,
      email: profile.email?.trim() || null,
      full_name: profile.full_name.trim(),
    };

    const response = await fetch(`${API_URL}/profile`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(profileToSave),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.detail || "Failed to save profile");
    }

    setProfile(result.profile);
    setSavedProfile(result.profile);

    setProfileMode("view");
    setProfileMessage("Profile saved successfully!");
  } catch (error) {
    setProfileError(error.message);
  } finally {
    setProfileSaving(false);
  }
};


  // ==========================================
  // FETCH RESUMES FOR PROFILE IMPORT
  // ==========================================

  const fetchProfileResumes = async () => {
    try {
      setProfileLoading(true);
      setProfileError("");

      const response = await fetch(`${API_URL}/resumes`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to load resume history");
      }

      const result = await response.json();

      const resumeList = Array.isArray(result)
        ? result
        : result.resumes || [];

      setProfileResumes(resumeList);

      if (resumeList.length > 0) {
        setSelectedProfileResume(resumeList[0]._id);
      }
    } catch (error) {
      setProfileError(error.message);
    } finally {
      setProfileLoading(false);
    }
  };

  // ==========================================
  // IMPORT PROFILE FROM RESUME
  // ==========================================

  const importResumeToProfile = async (resumeId) => {
    try {
      setProfileLoading(true);
      setProfileError("");
      setProfileMessage("");

      const response = await fetch(`${API_URL}/resumes/${resumeId}`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch selected resume");
      }

      const result = await response.json();
      const resumeData = result.resume_data;

      setProfile({
        full_name: resumeData.full_name || resumeData.name || "",
        email: resumeData.email || "",
        phone: resumeData.phone || "",
        professional_summary:
          resumeData.professional_summary || resumeData.summary || "",
        technical_skills: resumeData.technical_skills || [],
        education: resumeData.education || [],
        work_experience: resumeData.work_experience || [],
        projects: resumeData.projects || [],
        certifications: resumeData.certifications || [],
      });

      setProfileMode("edit");
      setProfileMessage(
        "Resume information imported. Review and edit before saving."
      );
    } catch (error) {
      setProfileError(error.message);
    } finally {
      setProfileLoading(false);
    }
  };

  // ==========================================
  // IMPORT LATEST RESUME
  // ==========================================

  const importLatestResume = () => {
    if (profileResumes.length === 0) {
      setProfileError(
        "No uploaded resumes found. Please upload a resume first."
      );
      return;
    }

    const latestResume = profileResumes[0];
    importResumeToProfile(latestResume._id);
  };

  // ==========================================
  // AUTHENTICATION INPUT
  // ==========================================

  const handleAuthInputChange = (event) => {
    const { name, value } = event.target;

    setAuthForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setAuthError("");
    setAuthMessage("");
  };

  // ==========================================
  // REGISTER
  // ==========================================

  const handleRegister = async (event) => {
    event.preventDefault();
    setAuthError("");
    setAuthMessage("");

    if (authForm.password !== authForm.confirm_password) {
      setAuthError("Passwords do not match.");
      return;
    }

    try {
      setAuthLoading(true);

      const response = await fetch(`${API_URL}/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(authForm),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Registration failed.");
      }

      localStorage.setItem("resumeParserHasAccount", "true");

      setAuthMode("login");

      setAuthForm({
        full_name: "",
        email: authForm.email,
        password: "",
        confirm_password: "",
      });

      setAuthMessage("Account created successfully. Please log in.");
    } catch (error) {
      setAuthError(error.message || "Unable to register.");
    } finally {
      setAuthLoading(false);
    }
  };

  // ==========================================
  // LOGIN
  // ==========================================

  const handleLogin = async (event) => {
    event.preventDefault();
    setAuthError("");
    setAuthMessage("");

    try {
      setAuthLoading(true);

      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: authForm.email,
          password: authForm.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Login failed.");
      }

      sessionStorage.setItem("resumeParserToken", data.access_token);
      sessionStorage.setItem(
        "resumeParserUser",
        JSON.stringify(data.user)
      );

      setAccessToken(data.access_token);
      setCurrentUser(data.user);
      setIsAuthenticated(true);

      setActivePage("upload");

      setAuthForm({
        full_name: "",
        email: authForm.email,
        password: "",
        confirm_password: "",
      });
    } catch (error) {
      setAuthError(error.message || "Unable to login.");
    } finally {
      setAuthLoading(false);
    }
  };

  // ==========================================
  // FORGOT PASSWORD - SEND OTP
  // ==========================================

  const handleForgotPassword = async (event) => {
    event.preventDefault();

    setAuthError("");
    setAuthMessage("");

    if (!resetEmail.trim()) {
      setAuthError("Please enter your email address.");
      return;
    }

    try {
      setAuthLoading(true);

      const response = await fetch(`${API_URL}/forgot-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: resetEmail.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to send password reset OTP."
        );
      }

      setAuthMode("verify-otp");

      setAuthMessage(
        data.message ||
          "If an account exists, a reset OTP will be sent."
      );
    } catch (error) {
      setAuthError(error.message || "Unable to send OTP.");
    } finally {
      setAuthLoading(false);
    }
  };

  // ==========================================
  // FORGOT PASSWORD - VERIFY OTP
  // ==========================================

  const handleVerifyOTP = async (event) => {
    event.preventDefault();

    setAuthError("");
    setAuthMessage("");

    if (!/^\d{6}$/.test(resetOTP)) {
      setAuthError("Please enter a valid 6-digit OTP.");
      return;
    }

    try {
      setAuthLoading(true);

      const response = await fetch(`${API_URL}/verify-reset-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: resetEmail.trim(),
          otp: resetOTP,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "OTP verification failed.");
      }

      setAuthMode("reset-password");

      setAuthMessage("OTP verified successfully. Set your new password.");
    } catch (error) {
      setAuthError(error.message || "Unable to verify OTP.");
    } finally {
      setAuthLoading(false);
    }
  };

  // ==========================================
  // FORGOT PASSWORD - RESET PASSWORD
  // ==========================================

  const handleResetPassword = async (event) => {
    event.preventDefault();

    setAuthError("");
    setAuthMessage("");

    if (newPassword.length < 8) {
      setAuthError("Password must contain at least 8 characters.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setAuthError("Passwords do not match.");
      return;
    }

    try {
      setAuthLoading(true);

      const response = await fetch(`${API_URL}/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: resetEmail.trim(),
          otp: resetOTP,
          new_password: newPassword,
          confirm_password: confirmNewPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Password reset failed.");
      }

      setAuthMode("login");

      setAuthForm({
        full_name: "",
        email: resetEmail,
        password: "",
        confirm_password: "",
      });

      setResetOTP("");
      setNewPassword("");
      setConfirmNewPassword("");

      setAuthMessage(
        data.message || "Password reset successfully. Please login."
      );
    } catch (error) {
      setAuthError(error.message || "Unable to reset password.");
    } finally {
      setAuthLoading(false);
    }
  };

  // ==========================================
  // RETURN TO LOGIN
  // ==========================================

  const returnToLogin = () => {
    setAuthMode("login");
    setAuthError("");
    setAuthMessage("");

    setResetOTP("");
    setNewPassword("");
    setConfirmNewPassword("");
  };

  // ==========================================
  // LOGOUT
  // ==========================================

  const handleLogout = () => {
    sessionStorage.removeItem("resumeParserToken");
    sessionStorage.removeItem("resumeParserUser");
    sessionStorage.removeItem("resumeParserActivePage");

    setIsAuthenticated(false);
    setCurrentUser(null);
    setAccessToken("");

    setResumes([]);
    setResult(null);
    setSelectedResumeId("");

    setAuthMode("login");

    setAuthForm({
      full_name: "",
      email: "",
      password: "",
      confirm_password: "",
    });

    setAuthError("");
    setAuthMessage("");

    setActivePage("upload");

    window.history.replaceState(null, "", "/login");
  };

  // ==========================================
  // AUTHENTICATION PAGE
  // ==========================================

  const renderAuthPage = () => (
    <div className="auth-page">
      <div className="auth-card">

        {/* SIGNUP AND LOGIN HEADING */}
        <div className="auth-heading">
          <h2>
            {authMode === "signup"
              ? "Create your account"
              : authMode === "login"
                ? "Welcome back"
                : authMode === "forgot-password"
                  ? "Forgot Password?"
                  : authMode === "verify-otp"
                    ? "Verify OTP"
                    : "Create New Password"}
          </h2>

          <p>
            {authMode === "signup"
              ? "Sign up to get started with ResumeParser."
              : authMode === "login"
                ? "Log in to continue to your workspace."
                : authMode === "forgot-password"
                  ? "Enter your registered email address to receive a password reset OTP."
                  : authMode === "verify-otp"
                    ? `Enter the 6-digit OTP sent to ${resetEmail}.`
                    : "Choose a new password for your account."}
          </p>
        </div>

        {/* SIGNUP FORM */}
        {authMode === "signup" && (
          <form onSubmit={handleRegister}>
            <label className="auth-field">
              Full name

              <input
                type="text"
                name="full_name"
                value={authForm.full_name}
                onChange={handleAuthInputChange}
                placeholder="Enter your full name"
                minLength={2}
                maxLength={100}
                required
              />
            </label>

            <label className="auth-field">
              Email address

              <input
                type="email"
                name="email"
                value={authForm.email}
                onChange={handleAuthInputChange}
                placeholder="you@example.com"
                required
              />
            </label>

            <label className="auth-field">
              Password

              <input
                type="password"
                name="password"
                value={authForm.password}
                onChange={handleAuthInputChange}
                placeholder="Enter your password"
                minLength={8}
                required
              />
            </label>

            <label className="auth-field">
              Confirm password

              <input
                type="password"
                name="confirm_password"
                value={authForm.confirm_password}
                onChange={handleAuthInputChange}
                placeholder="Re-enter your password"
                minLength={8}
                required
              />
            </label>

            {authError && <p className="auth-error">{authError}</p>}
            {authMessage && <p className="auth-message">{authMessage}</p>}

            <button
              className="auth-submit"
              type="submit"
              disabled={authLoading}
            >
              {authLoading ? "Please wait..." : "Create account"}
            </button>
          </form>
        )}

        {/* LOGIN FORM */}
        {authMode === "login" && (
          <form onSubmit={handleLogin}>
            <label className="auth-field">
              Email address

              <input
                type="email"
                name="email"
                value={authForm.email}
                onChange={handleAuthInputChange}
                placeholder="you@example.com"
                required
              />
            </label>

            <label className="auth-field">
              Password

              <input
                type="password"
                name="password"
                value={authForm.password}
                onChange={handleAuthInputChange}
                placeholder="Enter your password"
                required
              />
            </label>

            <div className="forgot-password-link">
              <button
                type="button"
                onClick={() => {
                  setResetEmail(authForm.email);
                  setAuthMode("forgot-password");
                  setAuthError("");
                  setAuthMessage("");
                }}
              >
                Forgot Password?
              </button>
            </div>

            {authError && <p className="auth-error">{authError}</p>}
            {authMessage && <p className="auth-message">{authMessage}</p>}

            <button
              className="auth-submit"
              type="submit"
              disabled={authLoading}
            >
              {authLoading ? "Please wait..." : "Log in"}
            </button>
          </form>
        )}

        {/* FORGOT PASSWORD FORM */}
        {authMode === "forgot-password" && (
          <form onSubmit={handleForgotPassword}>
            <label className="auth-field">
              Email address

              <input
                type="email"
                value={resetEmail}
                onChange={(event) => {
                  setResetEmail(event.target.value);
                  setAuthError("");
                  setAuthMessage("");
                }}
                placeholder="Enter your registered email"
                required
              />
            </label>

            {authError && <p className="auth-error">{authError}</p>}
            {authMessage && <p className="auth-message">{authMessage}</p>}

            <button
              className="auth-submit"
              type="submit"
              disabled={authLoading}
            >
              {authLoading ? "Sending OTP..." : "Send OTP"}
            </button>

            <p className="auth-switch">
              Remember your password?

              <button type="button" onClick={returnToLogin}>
                Back to Login
              </button>
            </p>
          </form>
        )}

        {/* VERIFY OTP FORM */}
        {authMode === "verify-otp" && (
          <form onSubmit={handleVerifyOTP}>
            <label className="auth-field">
              Enter 6-digit OTP

              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={resetOTP}
                onChange={(event) => {
                  const value = event.target.value.replace(/\D/g, "");
                  setResetOTP(value);
                  setAuthError("");
                  setAuthMessage("");
                }}
                placeholder="Enter OTP"
                required
              />
            </label>

            {authError && <p className="auth-error">{authError}</p>}
            {authMessage && <p className="auth-message">{authMessage}</p>}

            <button
              className="auth-submit"
              type="submit"
              disabled={authLoading || resetOTP.length !== 6}
            >
              {authLoading ? "Verifying..." : "Verify OTP"}
            </button>

            <p className="auth-switch">
              Didn't receive the OTP?

              <button
                type="button"
                onClick={() => {
                  setAuthMode("forgot-password");
                  setResetOTP("");
                  setAuthError("");
                  setAuthMessage("");
                }}
              >
                Request Again
              </button>
            </p>

            <p className="auth-switch">
              <button type="button" onClick={returnToLogin}>
                Back to Login
              </button>
            </p>
          </form>
        )}

        {/* RESET PASSWORD FORM */}
        {authMode === "reset-password" && (
          <form onSubmit={handleResetPassword}>
            <label className="auth-field">
              New password

              <input
                type="password"
                value={newPassword}
                onChange={(event) => {
                  setNewPassword(event.target.value);
                  setAuthError("");
                  setAuthMessage("");
                }}
                placeholder="Enter your new password"
                minLength={8}
                required
              />
            </label>

            <label className="auth-field">
              Confirm new password

              <input
                type="password"
                value={confirmNewPassword}
                onChange={(event) => {
                  setConfirmNewPassword(event.target.value);
                  setAuthError("");
                  setAuthMessage("");
                }}
                placeholder="Re-enter your new password"
                minLength={8}
                required
              />
            </label>

            {authError && <p className="auth-error">{authError}</p>}
            {authMessage && <p className="auth-message">{authMessage}</p>}

            <button
              className="auth-submit"
              type="submit"
              disabled={authLoading}
            >
              {authLoading ? "Resetting Password..." : "Reset Password"}
            </button>

            <p className="auth-switch">
              <button type="button" onClick={returnToLogin}>
                Back to Login
              </button>
            </p>
          </form>
        )}

        {/* SIGNUP / LOGIN SWITCH */}
        {(authMode === "signup" || authMode === "login") && (
          <p className="auth-switch">
            {authMode === "signup"
              ? "Already have an account?"
              : "New to ResumeParser?"}

            <button
              type="button"
              onClick={() => {
                setAuthMode(
                  authMode === "signup" ? "login" : "signup"
                );

                setAuthError("");
                setAuthMessage("");
              }}
            >
              {authMode === "signup"
                ? "Log in"
                : "Create an account"}
            </button>
          </p>
        )}
      </div>
    </div>
  );

  // ==========================================
  // SETTINGS PAGE
  // ==========================================

  const renderSettingsPage = () => (
    <section className="profile-page">
      <div className="profile-form-card">
        <h2>Account Information</h2>

        <label>Full Name</label>

        <input
          type="text"
          value={currentUser?.full_name || ""}
          disabled
        />

        <label>Email Address</label>

        <input
          type="email"
          value={currentUser?.email || ""}
          disabled
        />

       <button
  className="logout-button"
  onClick={handleLogout}
>
  Logout
</button>
      </div>
    </section>
  );

  // ==========================================
  // NAVIGATION
  // ==========================================

  const navigateTo = (page) => {
    setActivePage(page);

    if (window.innerWidth <= 800) {
      setSidebarOpen(false);
    }
  };

  // ==========================================
  // RESUME UPLOAD
  // ==========================================

  const handleFileChange = (selectedFile) => {
    if (!selectedFile) return;

    if (
      selectedFile.type !== "application/pdf" &&
      !selectedFile.name.toLowerCase().endsWith(".pdf")
    ) {
      setError("Please select a valid PDF file.");
      setFile(null);
      return;
    }

    if (selectedFile.size === 0) {
      setError("The selected PDF is empty.");
      setFile(null);
      return;
    }

    setFile(selectedFile);
    setError("");
    setResult(null);
  };

  const handleUpload = async (event) => {
    event.preventDefault();

    if (!file) {
      setError("Please select a PDF resume first.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch(`${API_URL}/upload-resume`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Resume processing failed.");
      }

      setResult(data);
      await fetchResumes();
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // DELETE RESUME
  // ==========================================

  const deleteResume = async (resumeId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this resume?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API_URL}/resumes/${resumeId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to delete resume.");
      }

      setResumes((previous) =>
        previous.filter((resume) => resume._id !== resumeId)
      );

      setResult((previous) =>
        previous?.id === resumeId ? null : previous
      );
    } catch (err) {
      alert(err.message);
    }
  };

  const viewResume = (resume) => {
    setResult({
      id: resume._id,
      filename: resume.filename,
      resume_data: resume.resume_data,
    });

    setActivePage("upload");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ==========================================
  // ATS SCORE CHECKER
  // ==========================================

  const handleCheckATS = async () => {
    if (!selectedResumeId) {
      setAtsError("Please select a resume first.");
      return;
    }

    try {
      setAtsLoading(true);
      setAtsError("");
      setAtsReport(null);

      const response = await fetch(
        `${API_URL}/ats-score/${selectedResumeId}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Failed to evaluate resume.");
      }

      setAtsReport(data.ats_report);
    } catch (error) {
      setAtsError(error.message);
    } finally {
      setAtsLoading(false);
    }
  };

  // ==========================================
  // JOB DESCRIPTION MATCHER
  // ==========================================

  const handleJobMatch = async () => {
    if (!selectedResumeId) {
      setJdError("Please select a resume");
      return;
    }

    if (jobDescription.trim().length < 50) {
      setJdError(
        "Job description must contain at least 50 characters"
      );
      return;
    }

    try {
      setJdLoading(true);
      setJdError("");
      setJdReport(null);

      const response = await fetch(
        `${API_URL}/match-job/${selectedResumeId}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            job_description: jobDescription,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Job matching failed");
      }

      setJdReport(data.match_report);
    } catch (error) {
      setJdError(error.message);
    } finally {
      setJdLoading(false);
    }
  };

  // ==========================================
  // HELPER FUNCTIONS
  // ==========================================

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    return Number.isNaN(parsedDate.getTime())
      ? "Date unavailable"
      : parsedDate.toLocaleString();
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };


const getProfileCompletion = () => {
  const fields = [
    profile.full_name,
    profile.email,
    profile.phone,
    profile.professional_summary,
    profile.technical_skills,
    profile.education,
    profile.work_experience,
    profile.projects,
    profile.certifications,
  ];

  const completedFields = fields.filter((field) => {
    if (Array.isArray(field)) {
      return field.length > 0;
    }

    return Boolean(field && String(field).trim());
  }).length;

  return Math.round((completedFields / fields.length) * 100);
};

const formatProfileItem = (item) => {
  if (typeof item === "string") {
    return item;
  }

  if (item && typeof item === "object") {
    return Object.entries(item)
      .filter(([, value]) => value !== null && value !== "")
      .map(([key, value]) => {
        const label = key
          .replace(/_/g, " ")
          .replace(/\b\w/g, (letter) => letter.toUpperCase());

        return `${label}: ${
          Array.isArray(value) ? value.join(", ") : value
        }`;
      })
      .join(" • ");
  }

  return String(item ?? "");
};

const cancelProfileEdit = () => {
  if (savedProfile) {
    setProfile(savedProfile);
    setProfileMode("view");
  } else {
    setProfileMode("choose");
  }

  setProfileError("");
  setProfileMessage("");
};


  // ==========================================
  // RESUME RESULTS
  // ==========================================

  const renderResults = () => (
    <section className="results">
      <div className="result-heading">
        <div>
          <p className="eyebrow">ANALYSIS COMPLETE</p>
          <h2>Extracted Resume Details</h2>
          <p className="result-filename">📄 {result.filename}</p>
        </div>

        <span className="success">✓ Successful</span>
      </div>

      <div className="results-grid">
        {sections.map((section) => {
          const items = Array.isArray(
            result.resume_data?.[section.key]
          )
            ? result.resume_data[section.key]
            : [];

          return (
            <div className="result-card" key={section.key}>
              <div className="card-heading">
                <span className="section-icon">{section.icon}</span>
                <h3>{section.title}</h3>
                <span className="item-count">{items.length}</span>
              </div>

              {items.length > 0 ? (
                section.key === "technical_skills" ? (
                  <div className="skill-list">
                    {items.map((item, index) => (
                      <span className="skill-tag" key={index}>
                        {item}
                      </span>
                    ))}
                  </div>
                ) : (
                  <ul className="detail-list">
                    {items.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                )
              ) : (
                <p className="empty">
                  No information found in this section.
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );

  // ==========================================
  // UPLOAD PAGE
  // ==========================================

  const renderUploadPage = () => (
    <>
      <section className="page-heading">
        <h1>Upload Resume</h1>
      </section>

      <section className="upload-card">
        <div className="upload-icon">↑</div>
        <h2>Upload your resume</h2>
        <p>
          Choose a PDF file to extract and organize its information.
        </p>

        <form onSubmit={handleUpload}>
          <label className="file-label">
            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={(event) =>
                handleFileChange(event.target.files[0])
              }
            />

            <span className="file-symbol">📄</span>

            <strong>
              {file ? file.name : "Choose your resume"}
            </strong>

            <span className="file-hint">
              {file
                ? formatFileSize(file.size)
                : "PDF format supported"}
            </span>
          </label>

          <button
            type="submit"
            className="analyze-button"
            disabled={loading}
          >
            {loading ? "Analyzing..." : "Analyze Resume"}
          </button>
        </form>

        {loading && (
          <div className="loading">
            <span className="loader"></span>
          </div>
        )}

        {error && <p className="error">{error}</p>}
      </section>

      {result && renderResults()}
    </>
  );

  // ==========================================
  // RESUME HISTORY PAGE
  // ==========================================

  const renderHistoryPage = () => (
    <>
      <section className="page-heading">
        <h1>My Resumes</h1>
      </section>

      <section className="history-page">
        <div className="history-heading">
          <div>
            <h2>Uploaded Documents</h2>
            <p>Your resume library.</p>
          </div>

          <span className="history-count">
            {resumes.length}{" "}
            {resumes.length === 1 ? "Resume" : "Resumes"}
          </span>
        </div>

        {historyLoading && (
          <p className="history-message">Loading resumes...</p>
        )}

        {!historyLoading && resumes.length === 0 && (
          <div className="empty-history">
            <span>📂</span>
            <h3>No resumes yet</h3>
            <p>Your uploaded resumes will appear here.</p>

            <button
              className="analyze-button empty-upload-button"
              onClick={() => navigateTo("upload")}
            >
              Upload a Resume
            </button>
          </div>
        )}

        {!historyLoading &&
          resumes.map((resume) => (
            <div className="history-card" key={resume._id}>
              <div className="history-file">
                <div className="pdf-icon">PDF</div>

                <div className="history-info">
                  <h3>{resume.filename}</h3>
                  <p>{formatDate(resume.created_at)}</p>
                </div>
              </div>

              <div className="history-actions">
                <button
                  className="view-button"
                  onClick={() => viewResume(resume)}
                >
                  View Details
                </button>

                <button
                  className="delete-button"
                  onClick={() => deleteResume(resume._id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
      </section>
    </>
  );

  // ==========================================
  // PROFILE PAGE
  // ==========================================


const renderProfilePage = () => {
  const completion = getProfileCompletion();

  return (
    <section className="profile-page">
      <div className="page-heading">
        <p className="eyebrow">ACCOUNT</p>
        <h1>My Profile</h1>
        <p>Manage your personal and professional information.</p>
      </div>

      {profileError && (
        <div className="error-message">{profileError}</div>
      )}

      {profileMessage && (
        <div className="success-message">{profileMessage}</div>
      )}

      {profileLoading && <p>Loading profile...</p>}

      {/* FIRST-TIME PROFILE: CHOOSE AN OPTION */}
      {!profileLoading && profileMode === "choose" && (
        <div className="profile-choice-container">
          <div className="profile-choice-card">
            <div className="profile-choice-icon">📄</div>
            <h2>Import from Resume</h2>

            <p>
              Use information from a resume you have already uploaded.
              Review and edit the information before saving.
            </p>

            <button
              onClick={() => {
                setProfileMessage("");
                setProfileError("");
                setProfileMode("import");
                fetchProfileResumes();
              }}
            >
              Import Resume
            </button>
          </div>

          <div className="profile-choice-card">
            <div className="profile-choice-icon">✍️</div>
            <h2>Enter Manually</h2>

            <p>
              Create your profile by entering your personal and
              professional information yourself.
            </p>

            <button
              onClick={() => {
                setProfile({
                  full_name: currentUser?.full_name || "",
                  email: currentUser?.email || "",
                  phone: "",
                  professional_summary: "",
                  technical_skills: [],
                  education: [],
                  work_experience: [],
                  projects: [],
                  certifications: [],
                });

                setProfileMode("manual");
                setProfileMessage("");
                setProfileError("");
              }}
            >
              Enter Manually
            </button>
          </div>
        </div>
      )}

      {/* IMPORT RESUME */}
      {!profileLoading && profileMode === "import" && (
        <div className="profile-form-card">
          <h2>Import Resume Information</h2>
          <p>Select a resume from your upload history.</p>

          {profileResumes.length === 0 ? (
            <p>
              No uploaded resumes found. Please upload a resume first.
            </p>
          ) : (
            <>
              <label>Select Resume</label>

              <select
                value={selectedProfileResume}
                onChange={(event) =>
                  setSelectedProfileResume(event.target.value)
                }
              >
                {profileResumes.map((resume) => (
                  <option key={resume._id} value={resume._id}>
                    {resume.filename || "Untitled Resume"}
                  </option>
                ))}
              </select>

              <div className="profile-actions">
                <button
                  onClick={() =>
                    importResumeToProfile(selectedProfileResume)
                  }
                  disabled={!selectedProfileResume || profileLoading}
                >
                  Import Selected Resume
                </button>

                <button
                  className="secondary-button"
                  onClick={importLatestResume}
                  disabled={profileResumes.length === 0 || profileLoading}
                >
                  Import Latest Resume
                </button>
              </div>
            </>
          )}

          <button
            className="secondary-button"
            onClick={() => {
              setProfileMode("choose");
              setProfileError("");
              setProfileMessage("");
            }}
          >
            Back
          </button>
        </div>
      )}

      {/* MANUAL ENTRY OR EDIT PROFILE */}
      {(profileMode === "manual" || profileMode === "edit") && (
        <div className="profile-form-card">
          <h2>
            {profileMode === "edit"
              ? "Edit Your Profile"
              : "Create Your Profile"}
          </h2>

          <p>
            Enter your information below. You can edit these details
            whenever you need.
          </p>

          <label>Full Name</label>

          <input
            type="text"
            value={profile.full_name || ""}
            onChange={(event) =>
              setProfile((previous) => ({
                ...previous,
                full_name: event.target.value,
              }))
            }
            placeholder="Enter your full name"
          />

          <label>Email</label>

          <input
            type="email"
            value={profile.email || ""}
            onChange={(event) =>
              setProfile((previous) => ({
                ...previous,
                email: event.target.value,
              }))
            }
            placeholder="Enter your email"
          />

          <label>Phone</label>

          <input
            type="text"
            value={profile.phone || ""}
            onChange={(event) =>
              setProfile((previous) => ({
                ...previous,
                phone: event.target.value,
              }))
            }
            placeholder="Enter your phone number"
          />

          <label>Professional Summary</label>

          <textarea
            value={profile.professional_summary || ""}
            onChange={(event) =>
              setProfile((previous) => ({
                ...previous,
                professional_summary: event.target.value,
              }))
            }
            placeholder="Write a short professional summary..."
            rows="4"
          />

          {[
            ["technical_skills", "Technical Skills"],
            ["education", "Education"],
            ["work_experience", "Work Experience"],
            ["projects", "Projects"],
            ["certifications", "Certifications"],
          ].map(([field, heading]) => (
            <div className="profile-field" key={field}>
              <label>{heading}</label>

              <textarea
                value={(profile[field] || [])
                  .map(formatProfileItem)
                  .join("\n")}
                onChange={(event) =>
                  setProfile((previous) => ({
                    ...previous,
                    [field]: event.target.value
                      .split("\n")
                      .map((item) => item.trim())
                      .filter(Boolean),
                  }))
                }
                placeholder={`Enter ${heading.toLowerCase()}, one entry per line`}
                rows="4"
              />

            
            </div>
          ))}

          <div className="profile-actions">
            <button onClick={saveProfile} disabled={profileSaving}>
              {profileSaving ? "Saving..." : "Save Profile"}
            </button>

            <button
              className="secondary-button"
              onClick={cancelProfileEdit}
              disabled={profileSaving}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* SAVED PROFILE OVERVIEW */}
      {!profileLoading && profileMode === "view" && (
        <div className="profile-overview">
          <div className="profile-overview-header">
            <div className="profile-avatar">
              {(profile.full_name || "U").charAt(0).toUpperCase()}
            </div>

            <div className="profile-identity">
              <h2>{profile.full_name || "Your Name"}</h2>
              <p>{profile.email || "No email added"}</p>
              <p>{profile.phone || "No phone number added"}</p>
            </div>

            <button
              className="profile-edit-button"
              onClick={() => {
                setProfileMessage("");
                setProfileError("");
                setProfileMode("edit");
              }}
            >
              Edit Profile
            </button>
          </div>

          <div className="profile-completion-card">
            <div className="profile-completion-heading">
              <div>
                <h3>Profile Completion</h3>
                <p>Complete your information to build your profile.</p>
              </div>

              <strong>{completion}%</strong>
            </div>

            <div className="profile-completion-track">
              <div
                className="profile-completion-fill"
                style={{ width: `${completion}%` }}
              />
            </div>
          </div>

          <div className="profile-overview-section">
            <h3>Professional Summary</h3>
            <p>
              {profile.professional_summary ||
                "No professional summary added yet."}
            </p>
          </div>

          {[
            ["technical_skills", "Technical Skills", "⚡"],
            ["education", "Education", "🎓"],
            ["work_experience", "Work Experience", "💼"],
            ["projects", "Projects", "🚀"],
            ["certifications", "Certifications", "🏅"],
          ].map(([field, heading, icon]) => {
            const items = Array.isArray(profile[field])
              ? profile[field]
              : [];

            return (
              <div className="profile-overview-section" key={field}>
                <h3>
                  <span>{icon}</span> {heading}
                </h3>

                {items.length > 0 ? (
                  field === "technical_skills" ? (
                    <div className="profile-skill-list">
                      {items.map((item, index) => (
                        <span className="profile-skill-tag" key={index}>
                          {formatProfileItem(item)}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <ul className="profile-detail-list">
                      {items.map((item, index) => (
                        <li key={index}>
                          {formatProfileItem(item)}
                        </li>
                      ))}
                    </ul>
                  )
                ) : (
                  <p className="profile-empty-section">
                    No information added yet.
                  </p>
                )}
              </div>
            );
          })}

          <div className="profile-overview-footer">
            <button
              onClick={() => {
                setProfileMessage("");
                setProfileError("");
                setProfileMode("edit");
              }}
            >
               Edit Profile
            </button>
          </div>
        </div>
      )}
    </section>
  );
};


  // ==========================================
  // ATS PAGE
  // ==========================================

  const renderATSPage = () => (
    <div className="ats-container">
      <div className="ats-header">
        <h2>ATS Score Checker</h2>
        <p>
          Analyze your resume and discover ways to improve
          your ATS readiness.
        </p>
      </div>

      <div className="ats-selection-card">
        <label htmlFor="ats-resume">Select your resume</label>

        <select
          id="ats-resume"
          value={selectedResumeId}
          onChange={(event) => {
            setSelectedResumeId(event.target.value);
            setAtsReport(null);
            setAtsError("");
          }}
        >
          <option value="">Choose a resume</option>

          {resumes.map((resume) => (
            <option key={resume._id} value={resume._id}>
              {resume.filename}
            </option>
          ))}
        </select>

        <button
          onClick={handleCheckATS}
          disabled={atsLoading || !selectedResumeId}
        >
          {atsLoading ? "Analyzing..." : "Check ATS Score"}
        </button>

        {atsError && <p className="ats-error">{atsError}</p>}
      </div>

      {atsReport && (
        <div className="ats-results">
          <div className="ats-overall-card">
            <h3>Overall ATS Score</h3>

            <div className="ats-score">
              {atsReport.overall_score}
              <span>/100</span>
            </div>

            <p>{atsReport.summary}</p>
          </div>

          <div className="ats-section">
            <h3>Category-wise Score</h3>

            {atsReport.category_scores.map((category, index) => (
              <div className="ats-category" key={index}>
                <div className="ats-category-info">
                  <strong>{category.category}</strong>

                  <span>
                    {category.score}/{category.max_score}
                  </span>
                </div>

                <div className="ats-progress">
                  <div
                    className="ats-progress-fill"
                    style={{
                      width: `${
                        (category.score / category.max_score) * 100
                      }%`,
                    }}
                  />
                </div>

                <p>{category.feedback}</p>
              </div>
            ))}
          </div>

          <div className="ats-section">
            <h3>Strengths</h3>
            <ul>
              {atsReport.strengths.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="ats-section">
            <h3>Areas for Improvement</h3>
            <ul>
              {atsReport.areas_for_improvement.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="ats-section">
            <h3>Recommendations</h3>
            <ul>
              {atsReport.recommendations.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );

  // ==========================================
  // JOB DESCRIPTION MATCHER PAGE
  // ==========================================

  const renderJDMatcherPage = () => (
    <div className="jd-container">
      <div className="jd-header">
        <h2>Job Description Matcher</h2>
        <p>
          Compare your resume with a job description
          and discover how well you match.
        </p>
      </div>

      <div className="jd-input-card">
        <label htmlFor="jd-resume">Select your resume</label>

        <select
          id="jd-resume"
          value={selectedResumeId}
          onChange={(event) => {
            setSelectedResumeId(event.target.value);
            setJdReport(null);
            setJdError("");
          }}
        >
          <option value="">Choose a resume</option>

          {resumes.map((resume) => (
            <option key={resume._id} value={resume._id}>
              {resume.filename}
            </option>
          ))}
        </select>

        <label htmlFor="job-description">
          Paste Job Description
        </label>

        <textarea
          id="job-description"
          value={jobDescription}
          onChange={(event) => {
            setJobDescription(event.target.value);
            setJdError("");
            setJdReport(null);
          }}
          placeholder="Paste the complete job description here..."
          rows={10}
        />

        <div className="jd-character-count">
          {jobDescription.length} characters
        </div>

       <button
  className="jd-analyze-button"
  onClick={handleJobMatch}
  disabled={jdLoading || !selectedResumeId}
>
  {jdLoading ? "Analyzing..." : "Analyze Match"}
</button>

        {jdError && <p className="jd-error">{jdError}</p>}
      </div>

      {jdReport && (
        <div className="jd-results">
          <div className="jd-overall-card">
            <h3>Job Match Score</h3>

            <div className="jd-score">
              {jdReport.match_score}
              <span>/100</span>
            </div>

            <p>{jdReport.summary}</p>
          </div>

          <div className="jd-section">
            <h3>Matched Skills</h3>
            <ul>
              {jdReport.matched_skills.map((skill, index) => (
                <li key={index}>{skill}</li>
              ))}
            </ul>
          </div>

          <div className="jd-section">
            <h3>Missing Skills</h3>
            <ul>
              {jdReport.missing_skills.map((skill, index) => (
                <li key={index}>{skill}</li>
              ))}
            </ul>
          </div>

          <div className="jd-section">
            <h3>Experience Analysis</h3>
            <p>{jdReport.experience_analysis}</p>
          </div>

          <div className="jd-section">
            <h3>Education Analysis</h3>
            <p>{jdReport.education_analysis}</p>
          </div>

          <div className="jd-section">
            <h3>Recommendations</h3>
            <ul>
              {jdReport.recommendations.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );

  // ==========================================
  // AUTHENTICATION CHECK
  // ==========================================

  if (!isAuthenticated) {
    return renderAuthPage();
  }

  // ==========================================
  // MAIN DASHBOARD
  // ==========================================

  return (
    <div
      className={`app ${
        sidebarOpen ? "sidebar-expanded" : "sidebar-collapsed"
      }`}
    >
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "open" : "closed"}`}>
        <div className="sidebar-brand">
          <div className="sidebar-logo">R</div>

          {sidebarOpen && (
            <span className="sidebar-brand-name">
              Resume<span>Parser</span>
            </span>
          )}
        </div>

        <nav className="sidebar-nav">
          {navigation.map((group, index) => (
            <div className="nav-group" key={index}>
              {group.heading && sidebarOpen && (
                <p className="nav-heading">{group.heading}</p>
              )}

              {group.items.map((item) => (
                <button
                  key={item.id}
                  className={`nav-item ${
                    activePage === item.id ? "active" : ""
                  }`}
                  onClick={() => navigateTo(item.id)}
                  title={!sidebarOpen ? item.label : ""}
                >
                  <span className="nav-icon">{item.icon}</span>

                  {sidebarOpen && (
                    <span className="nav-label">{item.label}</span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      <div className="main-layout">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-toggle"
              onClick={() =>
                setSidebarOpen((previous) => !previous)
              }
              aria-label="Toggle sidebar"
            >
              ☰
            </button>
          </div>

          <div className="topbar-right">
            <button
              className="profile-icon-btn"
              onClick={() => navigateTo("profile")}
              title="View Profile"
              aria-label="Open Profile"
            >
              <span className="profile-icon">👤</span>
            </button>

            <ThemeToggleButton
              theme={theme}
              setTheme={setTheme}
            />

            <button
              className="logout-button"
              onClick={handleLogout}
              title="Log out"
            >
              Log out
            </button>
          </div>
        </header>

        <main className="main-content">
          {activePage === "upload" && renderUploadPage()}

          {activePage === "resumes" && renderHistoryPage()}

          {activePage === "ats" && renderATSPage()}

          {activePage === "matcher" && renderJDMatcherPage()}

          {activePage === "profile" && renderProfilePage()}

          {activePage === "settings" && renderSettingsPage()}
        </main>
      </div>
    </div>
  );
}

export default App;
