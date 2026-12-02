
// ============================================================
// ECOQUEST - FRONTEND JAVASCRIPT
// File: js/app.js
// ============================================================

// ----------------------
// APPLICATION STATE
// ----------------------

// ================================
// LOAD LOGGED-IN USER
// ================================

const savedName =
    localStorage.getItem("ecoquestUserName") || "Guest";

const savedEmail =
    localStorage.getItem("ecoquestEmail") || "";

const savedRole =
    localStorage.getItem("ecoquestRole") || "Student";

const savedUserId =
    localStorage.getItem("ecoquestUserId") || "";

const savedCollege =
    localStorage.getItem("ecoquestCollege") || "";

const savedCollegeId =
    localStorage.getItem("ecoquestCollegeId") || "";

const state = {
    currentPage: "dashboard",

    currentUser: {
        name: savedName,
        email: savedEmail,
        college: savedCollege,
        collegeId: savedCollegeId,
        role: savedRole,
        userId: savedUserId,
        avatar: getInitials(savedName)
    },

    points: 0,
    level: 1,
    missionsCompleted: 0,
    missionsSubmitted: 0,
    streak: 0,

    completedMissions: [],
submittedMissions: [],
rejectedMissions: [],

    quizScore: 0,
    quizQuestionIndex: 0,
    quizAnswered: false,
    quizTopicResults: {},
    activeQuizQuestions: [],
    quizMode: "general",
    personalizedPracticeTopic: null,

    memoryGame: {},
    wordSearch: {},
    recycleGame: {},

    notifications: []
};

// ----------------------

// ============================================================
// PERFORMANCE & ANALYTICS
// ============================================================
async function renderAnalytics() {
    const token = localStorage.getItem("ecoquestToken");
    content.innerHTML = `<div class="fade-in"><button class="btn btn-secondary mb-20" onclick="navigateTo('dashboard')"><i class="fa-solid fa-arrow-left"></i> Back to Dashboard</button><div class="card"><p>Loading your EcoQuest analytics...</p></div></div>`;
    try {
        const response = await fetch("https://ecoquest-lyvg.onrender.com/api/analytics", { headers: { Authorization: `Bearer ${token}` } });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Could not load analytics.");
        const s = data.summary || {};
        const n = value => Number(value || 0).toLocaleString();
        const isStudent = data.scope === "personal";
        const months = Array.isArray(data.monthly) ? data.monthly : [];
        const maxMonth = Math.max(1, ...months.map(x => Number(x.submissions) || 0));
        content.innerHTML = `
          <div class="fade-in">
            <button class="btn btn-secondary mb-20" onclick="navigateTo('dashboard')"><i class="fa-solid fa-arrow-left"></i> Back to Dashboard</button>
            <section class="section-header mb-20"><div><h2>Performance & Analytics</h2><p>${isStudent ? 'Your personal environmental learning progress' : (data.scope === 'all_colleges' ? 'Combined performance across all colleges' : 'Performance across your college')}</p></div><i class="fa-solid fa-chart-line text-green"></i></section>
            <div class="grid grid-4 mb-20">
              <div class="card stat-card"><div class="stat-value">${n(s.student_count)}</div><div class="stat-label">${isStudent ? 'Student Account' : 'Students'}</div></div>
              <div class="card stat-card"><div class="stat-value">${n(s.total_points)}</div><div class="stat-label">Eco Points</div></div>
              <div class="card stat-card"><div class="stat-value">${n(s.approved)}</div><div class="stat-label">Missions Approved</div></div>
              <div class="card stat-card"><div class="stat-value">${n(s.quiz_accuracy)}%</div><div class="stat-label">Quiz Accuracy</div></div>
            </div>
            <div class="grid grid-2 mb-20">
              <div class="card"><h3>Mission Submissions</h3><div class="grid grid-3 mt-20">
                <div><div class="stat-value">${n(s.pending)}</div><div class="stat-label">Pending</div></div>
                <div><div class="stat-value">${n(s.approved)}</div><div class="stat-label">Approved</div></div>
                <div><div class="stat-value">${n(s.rejected)}</div><div class="stat-label">Rejected</div></div>
              </div></div>
              <div class="card"><h3>Quiz Activity</h3><div class="stat-value mt-20">${n(s.quiz_attempts)}</div><div class="stat-label">Quiz attempts recorded</div><p class="mt-10">Accuracy is calculated from saved quiz scores.</p></div>
            </div>
            <div class="card mb-20"><h3>Monthly Mission Activity</h3>${months.length ? months.map(m => `<div class="mb-15"><div class="flex-between"><strong>${escapeHTML(m.month || '')}</strong><span>${n(m.submissions)} submitted · ${n(m.approved)} approved</span></div><div style="height:10px;background:var(--border-color,#e5e7eb);border-radius:20px;overflow:hidden;margin-top:7px"><div style="height:100%;width:${Math.max(2, Number(m.submissions || 0) / maxMonth * 100)}%;background:#22a06b;border-radius:20px"></div></div></div>`).join('') : '<p>No monthly submission records yet.</p>'}</div>
            ${!isStudent ? `<div class="card"><h3>Top Student Performers</h3>${(data.topStudents || []).length ? `<div class="leaderboard-list">${data.topStudents.map((u,i)=>`<div class="leaderboard-item"><div class="leaderboard-avatar">${i+1}</div><div class="leaderboard-info"><strong>${escapeHTML(u.full_name || 'Student')}</strong><span>${escapeHTML(u.college_name || 'College not set')} · ${n(u.missions_completed)} approved missions</span></div><div class="leaderboard-score">${n(u.points)} pts</div></div>`).join('')}</div>` : '<p>No student activity recorded yet.</p>'}</div>` : ''}
            <p class="mt-20" style="font-size:12px;opacity:.75">Figures are calculated from EcoQuest database records. Environmental impact estimates are not included in this dashboard.</p>
          </div>`;
    } catch (error) {
        content.innerHTML = `<div class="fade-in"><button class="btn btn-secondary mb-20" onclick="navigateTo('dashboard')">← Back to Dashboard</button><div class="card"><h3>Analytics unavailable</h3><p>${escapeHTML(error.message)}</p><button class="btn btn-primary mt-10" onclick="renderAnalytics()">Try again</button></div></div>`;
    }
}

// LEADERBOARD DATA (from ecoquest-data.js)
// ----------------------

// Leaderboard data is loaded from the same MySQL-backed API used by analytics.
let studentsLeaderboard = [];
let collegeLeaderboard = [];

async function loadLeaderboardData() {
    const [studentResponse, collegeResponse] = await Promise.all([
        fetch("https://ecoquest-lyvg.onrender.com/api/leaderboard/students"),
        fetch("https://ecoquest-lyvg.onrender.com/api/leaderboard/colleges")
    ]);
    if (!studentResponse.ok || !collegeResponse.ok) {
        throw new Error("Unable to load live leaderboard data.");
    }
    const studentRows = await studentResponse.json();
    const collegeRows = await collegeResponse.json();
    studentsLeaderboard = (Array.isArray(studentRows) ? studentRows : []).map(row => ({
        id: row.user_id,
        collegeId: row.college_id,
        name: row.full_name || "Student",
        college: row.college_short_name || row.college_name || "College not set",
        points: Number(row.points) || 0,
        avatar: getInitials(row.full_name || "Student")
    }));
    collegeLeaderboard = (Array.isArray(collegeRows) ? collegeRows : []).map(row => ({
        id: row.college_id,
        name: row.college_name,
        points: Number(row.total_points) || 0,
        students: Number(row.student_count) || 0
    }));
}

// ============================================================
// DOM ELEMENTS
// ============================================================

const content = document.getElementById("content");
const pageTitle = document.getElementById("pageTitle");
const sidebar = document.getElementById("sidebar");

const modalOverlay = document.getElementById("modalOverlay");
const modalContent = document.getElementById("modalContent");

const menuBtn = document.getElementById("menuBtn");
const notificationBtn = document.getElementById("notificationBtn");
const logoutBtn = document.getElementById("logoutBtn");

// ============================================================
// UTILITIES
// ============================================================

function escapeHTML(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function getInitials(name) {
    return name
        .split(" ")
        .map(word => word[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();
}
// ============================================
// UPDATE LOGGED-IN USER PROFILE IN UI
// ============================================

function updateUserUI() {

    const name =
        state.currentUser.name || "Guest";

    const initials =
        getInitials(name);

    const sidebarName =
        document.getElementById("sidebarName");

    const sidebarAvatar =
        document.getElementById("sidebarAvatar");

    const topAvatar =
        document.getElementById("topAvatar");

    const sidebarLevel =
        document.getElementById("sidebarLevel");

    if (sidebarName) {
        sidebarName.textContent = name;
    }

    if (sidebarAvatar) {
        sidebarAvatar.textContent = initials;
    }

    if (topAvatar) {
        topAvatar.textContent = initials;
    }

    if (sidebarLevel) {
        sidebarLevel.textContent =
            `${state.currentUser.role || "Student"} · Level ${state.level || 1}`;
    }
}


function formatNumber(number) {
    return new Intl.NumberFormat("en-IN").format(number);
}

function showToast(message, icon = "fa-circle-check") {
    const existingToast = document.querySelector(".toast");

    if (existingToast) {
        existingToast.remove();
    }

    const toast = document.createElement("div");

    toast.className = "toast";

    toast.innerHTML = `
        <i class="fa-solid ${icon}"></i>
        <span>${escapeHTML(message)}</span>
    `;

    document.body.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 3500);
}

function showModal(html) {
    if (!modalOverlay || !modalContent) return;

    modalContent.innerHTML = html;

    // Keep long mission forms usable on smaller screens.
    modalContent.style.maxHeight = "85vh";
    modalContent.style.overflowY = "auto";
    modalContent.style.overscrollBehavior = "contain";
    modalContent.style.webkitOverflowScrolling = "touch";

    modalOverlay.style.overflowY = "auto";
    modalOverlay.style.alignItems = "center";

    modalOverlay.classList.remove("hidden");
    modalOverlay.classList.add("active");

    modalOverlay.style.display = "flex";
}

function closeModal() {
    if (!modalOverlay) return;

    modalOverlay.classList.remove("active");
    modalOverlay.classList.add("hidden");

    modalOverlay.style.display = "none";
    if (modalContent) {
        modalContent.style.maxHeight = "";
        modalContent.style.overflowY = "";
        modalContent.style.overscrollBehavior = "";
        modalContent.style.webkitOverflowScrolling = "";
    }
}

function isMissionCompleted(id) {
    return state.completedMissions.some(
        missionId => String(missionId) === String(id)
    );
}

function isMissionSubmitted(id) {
    return state.submittedMissions.some(
        missionId => String(missionId) === String(id)
    );
}

function getMissionStatus(mission) {
    if (isMissionCompleted(mission.id)) {
        return "Completed";
    }

    if (isMissionSubmitted(mission.id)) {
        return "Submitted";
    }

    if ((state.rejectedMissions || []).some(
        item => String(item.missionId) === String(mission.id)
    )) {
        return "Rejected";
    }

    return "Available";
}

function getPageHeading(page) {
    const headings = {
        dashboard: "Dashboard",
        missions: "Eco Missions",
        games: "Eco Games",
        quiz: "Eco Quiz",
        leaderboard: "Leaderboard",
        profile: "My Profile",
        settings: "Settings",
        carbon: "Carbon Footprint Analyzer",
        certificates: "Eco Achievement Certificate",
        challenges: "Eco Action Challenges",
        campaigns: "Community Eco Campaigns",
        impact: "My Eco Impact Report",
        ecomap: "EcoMap – Environmental Location Finder",
        streaks: "My Eco Streak",
        analytics: "Performance & Analytics"
    };

    return headings[page] || "EcoQuest";
}

// ============================================================
// NAVIGATION
// ============================================================

function navigateTo(page) {
    state.currentPage = page;

    document.querySelectorAll(".nav-link").forEach(item => {
        item.classList.remove("active");

        if (item.dataset.page === page) {
            item.classList.add("active");
        }
    });

    if (pageTitle) {
        pageTitle.textContent = getPageHeading(page);
    }

    renderPage();

    if (sidebar) {
        sidebar.classList.remove("open");
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

function renderPage() {
    if (!content) return;

    switch (state.currentPage) {
        case "dashboard":
            renderDashboard();
            break;

        case "analytics":
            renderAnalytics();
            break;

        case "missions":
            renderMissions();
            break;

        case "games":
            renderGames();
            break;

        case "quiz":
            renderQuiz();
            break;

        case "leaderboard":
            renderLeaderboard();
            break;

        case "profile":
            renderProfile();
            break;

        case "settings":
            renderSettings();
            break;

        case "learning":
            renderLearningPath();
            break;

        case "carbon":
            renderCarbonFootprint();
            break;

        case "certificates":
            renderCertificatePage();
            break;

        case "challenges":
            renderEcoChallenges();
            break;

        case "campaigns":
            renderCommunityCampaigns();
            break;

        case "impact":
            renderEcoImpactReport();
            break;

        case "ecomap":
            renderEcoMap();
            break;

        case "streaks":
            renderEcoStreaks();
            break;

        case "tips":
            renderEcoTips();
            break;

        default:
            renderDashboard();
    }
}

// ============================================================
// DASHBOARD
// ============================================================

function renderDashboard() {
    const availableMissions = missions.filter(mission => {
        return !isMissionCompleted(mission.id) &&
            !isMissionSubmitted(mission.id);
    });

    const completedCount = state.completedMissions.length;

    const progress = Math.min(
        100,
        Math.round((completedCount / missions.length) * 100)
    );

    content.innerHTML = `
        <div class="fade-in">

            <!-- WELCOME SECTION -->

            <section class="welcome-card">

                <div class="welcome-content">

                    <h1>
                        Welcome back,
                        <span>${escapeHTML(state.currentUser.name.split(" ")[0])}!</span>
                        🌱
                    </h1>

                    <p>
                        Every small action creates a greener future.
                        Continue your environmental journey and make
                        a difference today.
                    </p>

                    <button class="btn btn-primary"
                        onclick="navigateTo('missions')">

                        <i class="fa-solid fa-leaf"></i>
                        Explore Missions

                    </button>
                    <button class="btn btn-secondary" onclick="navigateTo('analytics')" style="margin-left:8px;">
                        <i class="fa-solid fa-chart-column"></i> View Analytics
                    </button>

                </div>

                <div class="welcome-earth float">
                    <div class="earth-glow"></div>
                    <div class="earth-orbit"></div>
                    <div class="earth"></div>
                </div>

            </section>

            <!-- STATISTICS -->

            <div class="grid grid-4 mb-30">

                <div class="card stat-card">

                    <div class="stat-card-header">
                        <div class="stat-icon green">
                            <i class="fa-solid fa-star"></i>
                        </div>

                        <span class="badge badge-green">
                            Level ${state.level}
                        </span>
                    </div>

                    <div class="stat-value">
                        ${formatNumber(state.points)}
                    </div>

                    <div class="stat-label">
                        Green Points
                    </div>

                </div>

                <div class="card stat-card">

                    <div class="stat-card-header">
                        <div class="stat-icon blue">
                            <i class="fa-solid fa-check-circle"></i>
                        </div>
                    </div>

                    <div class="stat-value">
                        ${completedCount}
                    </div>

                    <div class="stat-label">
                        Missions Completed
                    </div>

                </div>

                <div class="card stat-card">

                    <div class="stat-card-header">
                        <div class="stat-icon purple">
                            <i class="fa-solid fa-fire"></i>
                        </div>
                    </div>

                    <div class="stat-value">
                        ${state.streak}
                    </div>

                    <div class="stat-label">
                        Day Streak
                    </div>

                </div>

                <div class="card stat-card">

                    <div class="stat-card-header">
                        <div class="stat-icon yellow">
                            <i class="fa-solid fa-trophy"></i>
                        </div>
                    </div>

                    <div class="stat-value">
                        #${getStudentRank()}
                    </div>

                    <div class="stat-label">
                        Student Ranking
                    </div>

                </div>

            </div>

            <!-- PROGRESS AND LEADERBOARD -->

            <div class="grid grid-2 mb-30">

                <div class="card">

                    <div class="section-header">

                        <div>
                            <h2>Your Progress</h2>
                            <p>Your environmental journey so far</p>
                        </div>

                        <i class="fa-solid fa-chart-line text-green"></i>

                    </div>

                    <div class="flex-between mt-20">

                        <span class="text-secondary">
                            Mission completion
                        </span>

                        <strong class="text-green">
                            ${progress}%
                        </strong>

                    </div>

                    <div class="progress-container">
                        <div class="progress-bar"
                            style="width:${progress}%">
                        </div>
                    </div>

                    <div class="flex-between mt-20">

                        <span class="text-secondary">
                            ${completedCount} of ${missions.length} missions
                        </span>

                        <span class="text-green">
                            ${missions.length - completedCount} remaining
                        </span>

                    </div>

                    <div class="mt-30">

                        <button class="btn btn-secondary btn-full"
                            onclick="navigateTo('missions')">

                            View All Missions
                            <i class="fa-solid fa-arrow-right"></i>

                        </button>

                    </div>

                </div>

                <div class="card">

                    <div class="section-header">

                        <div>
                            <h2>Top Eco Warriors</h2>
                            <p>Student leaderboard</p>
                        </div>

                        <i class="fa-solid fa-trophy text-green"></i>

                    </div>

                    <div class="leaderboard-list">

                        ${studentsLeaderboard
                            .slice(0, 4)
                            .map((student, index) => `
                                <div class="leaderboard-item">

                                    <div class="rank ${index === 0 ? "first" : index === 1 ? "second" : index === 2 ? "third" : ""}">
                                        ${index + 1}
                                    </div>

                                    <div class="leaderboard-avatar">
                                        ${student.avatar}
                                    </div>

                                    <div class="leaderboard-info">

                                        <strong>
                                            ${escapeHTML(student.name)}
                                        </strong>

                                        <span>
                                            ${escapeHTML(student.college)}
                                        </span>

                                    </div>

                                    <div class="leaderboard-score">
                                        ${formatNumber(student.points)}
                                        <small>pts</small>
                                    </div>

                                </div>
                            `).join("")}

                    </div>

                    <button class="btn btn-secondary btn-full mt-20"
                        onclick="navigateTo('leaderboard')">

                        Full Leaderboard
                        <i class="fa-solid fa-arrow-right"></i>

                    </button>

                </div>

            </div>

            <!-- MISSIONS -->

            <div class="section-header">

                <div>
                    <h2>Recommended Missions 🌿</h2>
                    <p>Start making a positive impact</p>
                </div>

                <button class="btn btn-secondary btn-sm"
                    onclick="navigateTo('missions')">

                    View All

                </button>

            </div>

            <div class="grid grid-3">

                ${availableMissions
                    .slice(0, 3)
                    .map(mission => missionCard(mission))
                    .join("")}

            </div>

            <!-- CARBON FOOTPRINT ANALYZER -->
            <div class="card mb-30" style="border:1px solid rgba(34,197,94,.35);background:linear-gradient(135deg,rgba(22,101,52,.18),rgba(0,0,0,.08));">
                <div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;justify-content:space-between;">
                    <div style="flex:1;min-width:220px;">
                        <span class="badge badge-green">NEW ECO TOOL</span>
                        <h2 style="margin:12px 0 8px;">🌍 Carbon Footprint Analyzer</h2>
                        <p class="text-secondary">Estimate your monthly carbon footprint from travel, electricity and food habits, then discover ways to reduce it.</p>
                    </div>
                    <button class="btn btn-primary" onclick="navigateTo('carbon')">
                        Calculate My Footprint <i class="fa-solid fa-arrow-right"></i>
                    </button>
                </div>
            </div>

            <!-- PERSONALIZED LEARNING -->
            <div class="card mb-30" style="border:1px solid rgba(34,197,94,.35);background:linear-gradient(135deg,rgba(22,101,52,.18),rgba(0,0,0,.08));">
                <div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;justify-content:space-between;">
                    <div style="flex:1;min-width:220px;">
                        <span class="badge badge-green">PERSONALIZED LEARNING</span>
                        <h2 style="margin:12px 0 8px;">🧠 Your Eco Learning Path</h2>
                        <p class="text-secondary">Find topics to strengthen based on your quiz answers and follow a learning plan made around your progress.</p>
                    </div>
                    <button class="btn btn-primary" onclick="navigateTo('learning')">
                        View My Learning Path <i class="fa-solid fa-arrow-right"></i>
                    </button>
                </div>
            </div>

            <!-- ECO ACHIEVEMENT CERTIFICATE -->
            <div class="card mb-30" style="border:1px solid rgba(34,197,94,.35);background:linear-gradient(135deg,rgba(22,101,52,.18),rgba(0,0,0,.08));">
                <div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;justify-content:space-between;">
                    <div style="flex:1;min-width:220px;">
                        <span class="badge badge-green">ECO ACHIEVEMENT</span>
                        <h2 style="margin:12px 0 8px;">🏅 Your EcoQuest Certificate</h2>
                        <p class="text-secondary">Celebrate your environmental learning and completed missions with a printable achievement certificate.</p>
                    </div>
                    <button class="btn btn-primary" onclick="navigateTo('certificates')">
                        View Certificate <i class="fa-solid fa-arrow-right"></i>
                    </button>
                </div>
            </div>

            <!-- ECO ACTION CHALLENGES -->
            <div class="card mb-30" style="border:1px solid rgba(34,197,94,.35);background:linear-gradient(135deg,rgba(22,101,52,.22),rgba(0,0,0,.08));">
                <div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;justify-content:space-between;">
                    <div style="flex:1;min-width:220px;">
                        <span class="badge badge-green">TAKE ACTION</span>
                        <h2 style="margin:12px 0 8px;">🌱 Eco Action Challenges</h2>
                        <p class="text-secondary">Turn small sustainable habits into achievable weekly challenges and track your progress.</p>
                    </div>
                    <button class="btn btn-primary" onclick="navigateTo('challenges')">
                        Explore Challenges <i class="fa-solid fa-arrow-right"></i>
                    </button>
                </div>
            </div>

            <!-- COMMUNITY ECO CAMPAIGNS -->
            <div class="card mb-30" style="border:1px solid rgba(34,197,94,.35);background:linear-gradient(135deg,rgba(22,101,52,.22),rgba(0,0,0,.08));">
                <div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;justify-content:space-between;">
                    <div style="flex:1;min-width:220px;">
                        <span class="badge badge-green">COMMUNITY</span>
                        <h2 style="margin:12px 0 8px;">🤝 Community Eco Campaigns</h2>
                        <p class="text-secondary">Bring students together for tree planting, clean-ups and greener campus activities.</p>
                    </div>
                    <button class="btn btn-primary" onclick="navigateTo('campaigns')">Explore Campaigns <i class="fa-solid fa-arrow-right"></i></button>
                </div>
            </div>

            <!-- PERSONAL ECO IMPACT REPORT -->
            <div class="card mb-30" style="border:1px solid rgba(34,197,94,.35);background:linear-gradient(135deg,rgba(22,101,52,.22),rgba(0,0,0,.08));">
                <div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;justify-content:space-between;">
                    <div style="flex:1;min-width:220px;">
                        <span class="badge badge-green">YOUR PROGRESS</span>
                        <h2 style="margin:12px 0 8px;">📊 My Eco Impact Report</h2>
                        <p class="text-secondary">See your recorded missions, Eco Points, action challenges and community participation in one place.</p>
                    </div>
                    <button class="btn btn-primary" onclick="navigateTo('impact')">View My Impact <i class="fa-solid fa-arrow-right"></i></button>
                </div>
            </div>

            <!-- ECOMAP -->
            <div class="card mb-30" style="border:1px solid rgba(34,197,94,.4);background:linear-gradient(135deg,rgba(22,101,52,.24),rgba(0,0,0,.08));">
                <div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;justify-content:space-between;">
                    <div style="flex:1;min-width:220px;">
                        <span class="badge badge-green">EXPLORE NEARBY</span>
                        <h2 style="margin:12px 0 8px;">🗺️ EcoMap – Environmental Location Finder</h2>
                        <p class="text-secondary">Find recycling points, e-waste collection centres, parks and water-refill locations around you.</p>
                    </div>
                    <button class="btn btn-primary" onclick="navigateTo('ecomap')">Open EcoMap <i class="fa-solid fa-arrow-right"></i></button>
                </div>
            </div>

            <!-- ECO STREAK -->
            <div class="card mb-30" style="border:1px solid rgba(34,197,94,.35);background:linear-gradient(135deg,rgba(22,101,52,.22),rgba(0,0,0,.08));">
                <div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;justify-content:space-between;">
                    <div style="flex:1;min-width:220px;">
                        <span class="badge badge-green">BUILD A HABIT</span>
                        <h2 style="margin:12px 0 8px;">🔥 My Eco Streak</h2>
                        <p class="text-secondary">Check in once a day after doing one small eco-friendly action. Build a consistent green habit.</p>
                    </div>
                    <button class="btn btn-primary" onclick="navigateTo('streaks')">View My Streak <i class="fa-solid fa-arrow-right"></i></button>
                </div>
            </div>

            <!-- ECO TIPS LIBRARY -->
            <div class="card mb-30" style="border:1px solid rgba(34,197,94,.35);background:linear-gradient(135deg,rgba(22,101,52,.18),rgba(0,0,0,.08));">
                <div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap;justify-content:space-between;">
                    <div style="flex:1;min-width:220px;">
                        <span class="badge badge-green">LEARN SOMETHING GREEN</span>
                        <h2 style="margin:12px 0 8px;">💡 Eco Tips Library</h2>
                        <p class="text-secondary">Explore practical tips for saving water, reducing waste, conserving energy and protecting biodiversity. Bookmark useful ideas.</p>
                    </div>
                    <button class="btn btn-primary" onclick="navigateTo('tips')">Explore Eco Tips <i class="fa-solid fa-arrow-right"></i></button>
                </div>
            </div>

            <!-- GAMES -->

            <div class="section-header mt-30">

                <div>
                    <h2>Play & Learn 🎮</h2>
                    <p>Learn sustainability through games</p>
                </div>

                <button class="btn btn-secondary btn-sm"
                    onclick="navigateTo('games')">

                    Explore Games

                </button>

            </div>

            <div class="grid grid-3">

                ${gameCard(
                    "fa-brain",
                    "Eco Memory Match",
                    "Match environmental icons and improve your memory.",
                    "memory"
                )}

                ${gameCard(
                    "fa-magnifying-glass",
                    "Green Word Search",
                    "Find environmental words hidden in the grid.",
                    "wordsearch"
                )}

                ${gameCard(
                    "fa-recycle",
                    "Recycle Rush",
                    "Sort waste into the correct bins before time runs out.",
                    "recycle"
                )}

            </div>

        </div>
    `;
}


// ============================================================
// CARBON FOOTPRINT ANALYZER
// Estimates a monthly footprint from simple lifestyle inputs.
// Values are educational estimates, not a formal carbon audit.
// ============================================================

let latestCarbonResult = null;

async function renderCarbonFootprint() {
    content.innerHTML = `
        <div class="fade-in">
            <section class="welcome-card">
                <div class="welcome-content">
                    <h1>🌍 Carbon Footprint Analyzer</h1>
                    <p>Understand how everyday choices affect the planet. Enter your average habits to estimate your monthly CO₂ emissions.</p>
                </div>
                <div class="welcome-earth float"><div class="earth-glow"></div><div class="earth-orbit"></div><div class="earth"></div></div>
            </section>

            <div class="grid grid-2">
                <div class="card">
                    <div class="section-header">
                        <div><h2>Your Monthly Habits</h2><p>Use average values for a typical month.</p></div>
                        <i class="fa-solid fa-leaf text-green"></i>
                    </div>
                    <div class="form-group mt-20">
                        <label for="carbonTransport">Main mode of daily travel</label>
                        <select id="carbonTransport" class="form-control">
                            <option value="walk">Walking / Cycling</option>
                            <option value="bus">Public bus</option>
                            <option value="train">Metro / Train</option>
                            <option value="motorcycle">Motorcycle / Scooter</option>
                            <option value="car">Car</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="carbonDistance">Daily travel distance (km)</label>
                        <input id="carbonDistance" class="form-control" type="number" min="0" max="500" step="0.1" value="10">
                    </div>
                    <div class="form-group">
                        <label for="carbonElectricity">Monthly electricity use (kWh)</label>
                        <input id="carbonElectricity" class="form-control" type="number" min="0" max="100000" step="1" value="100">
                    </div>
                    <div class="form-group">
                        <label for="carbonDiet">Your usual food habit</label>
                        <select id="carbonDiet" class="form-control">
                            <option value="plant">Mostly plant-based</option>
                            <option value="mixed" selected>Mixed diet</option>
                            <option value="meat">Meat-heavy diet</option>
                        </select>
                    </div>
                    <button class="btn btn-primary btn-full mt-20" onclick="calculateCarbonFootprint()">
                        <i class="fa-solid fa-calculator"></i> Calculate My Footprint
                    </button>
                    <p class="text-secondary mt-10" style="font-size:12px;">Estimates use simplified average emission factors and assume 30 days of travel.</p>
                </div>

                <div class="card" id="carbonResultPanel">
                    <div class="empty-state">
                        <div class="empty-state-icon">🌱</div>
                        <h3>Your result will appear here</h3>
                        <p>Complete the form and calculate your estimated monthly footprint.</p>
                    </div>
                </div>
            </div>

            <div class="card mt-30">
                <div class="section-header">
                    <div><h2>Previous Calculations</h2><p>Your saved footprint history</p></div>
                    <i class="fa-solid fa-clock-rotate-left text-green"></i>
                </div>
                <div id="carbonHistory"><p class="text-secondary">Loading your history...</p></div>
            </div>
        </div>
    `;

    await loadCarbonHistory();
}

async function calculateCarbonFootprint() {
    const transport = document.getElementById("carbonTransport")?.value;
    const dailyKm = Number(document.getElementById("carbonDistance")?.value);
    const electricityKwh = Number(document.getElementById("carbonElectricity")?.value);
    const diet = document.getElementById("carbonDiet")?.value;
    const token = localStorage.getItem("ecoquestToken");

    if (!token) {
        showToast("Please log in again to save your calculation.", "fa-circle-exclamation");
        return;
    }
    if (!Number.isFinite(dailyKm) || dailyKm < 0 || dailyKm > 500 ||
        !Number.isFinite(electricityKwh) || electricityKwh < 0 || electricityKwh > 100000) {
        showToast("Enter valid, non-negative travel and electricity values.", "fa-circle-exclamation");
        return;
    }

    const button = document.querySelector("#content button[onclick='calculateCarbonFootprint()']");
    if (button) { button.disabled = true; button.textContent = "Calculating..."; }

    try {
        const response = await fetch("https://ecoquest-lyvg.onrender.com/api/carbon-footprint", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ transport, dailyKm, electricityKwh, diet })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Unable to calculate footprint.");

        latestCarbonResult = result.calculation;
        renderCarbonResult(latestCarbonResult);
        await loadCarbonHistory();
        showToast("Your carbon footprint has been calculated and saved! 🌍");
    } catch (error) {
        console.error("Carbon footprint error:", error);
        showToast(error.message || "Could not calculate your footprint.", "fa-circle-exclamation");
    } finally {
        if (button) { button.disabled = false; button.innerHTML = '<i class="fa-solid fa-calculator"></i> Calculate My Footprint'; }
    }
}

function renderCarbonResult(item) {
    const panel = document.getElementById("carbonResultPanel");
    if (!panel || !item) return;
    const total = Number(item.totalKg) || 0;
    const parts = [
        { label: "Travel", value: Number(item.travelKg) || 0, icon: "🚗" },
        { label: "Electricity", value: Number(item.electricityKg) || 0, icon: "⚡" },
        { label: "Food", value: Number(item.foodKg) || 0, icon: "🥗" }
    ];
    const max = Math.max(...parts.map(p => p.value), 1);
    const level = total < 100 ? "Lower" : total < 250 ? "Moderate" : "Higher";
    const tips = [];
    if (parts[0].value > 0) tips.push("Try walking, cycling, carpooling or public transport for suitable journeys.");
    if (parts[1].value > 0) tips.push("Switch off unused appliances and choose energy-efficient lighting.");
    if (parts[2].value > 0) tips.push("Add more plant-based meals and reduce food waste.");
    panel.innerHTML = `
        <div class="section-header"><div><h2>Your Estimated Footprint</h2><p>Monthly carbon emissions</p></div><span class="badge badge-green">${level} impact</span></div>
        <div style="text-align:center;padding:20px 0;">
            <div style="font-size:42px;font-weight:800;color:var(--green,#22c55e);">${total.toFixed(1)}</div>
            <div class="text-secondary">kg CO₂e / month</div>
        </div>
        <h3 class="mb-10">Emission Breakdown</h3>
        ${parts.map(p => `
            <div class="mb-20">
                <div class="flex-between"><span>${p.icon} ${p.label}</span><strong>${p.value.toFixed(1)} kg</strong></div>
                <div class="progress-container"><div class="progress-bar" style="width:${Math.max(2, p.value / max * 100)}%"></div></div>
            </div>
        `).join("")}
        <div style="padding:14px;border-radius:12px;background:rgba(34,197,94,.10);margin-top:18px;">
            <strong>🌿 Ways to reduce your footprint</strong>
            <ul style="padding-left:20px;margin:10px 0 0;line-height:1.8;">${tips.map(t => `<li>${escapeHTML(t)}</li>`).join("")}</ul>
        </div>
        <p class="text-secondary mt-20" style="font-size:12px;">This is a simplified educational estimate, not a certified measurement.</p>
    `;
}

async function loadCarbonHistory() {
    const container = document.getElementById("carbonHistory");
    const token = localStorage.getItem("ecoquestToken");
    if (!container || !token) return;
    try {
        const response = await fetch("https://ecoquest-lyvg.onrender.com/api/carbon-footprint", {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const rows = await response.json();
        if (!response.ok) throw new Error(rows.message || "Unable to load history.");
        if (!rows.length) {
            container.innerHTML = '<p class="text-secondary">No calculations saved yet. Complete the form above to create your first report.</p>';
            return;
        }
        container.innerHTML = `
            <div style="overflow-x:auto;">
                <table style="width:100%;border-collapse:collapse;">
                    <thead><tr><th style="text-align:left;padding:10px;">Date</th><th style="text-align:right;padding:10px;">Travel</th><th style="text-align:right;padding:10px;">Electricity</th><th style="text-align:right;padding:10px;">Food</th><th style="text-align:right;padding:10px;">Total CO₂e</th></tr></thead>
                    <tbody>${rows.map(row => `<tr>
                        <td style="padding:10px;border-top:1px solid var(--border-color,rgba(128,128,128,.2));">${new Date(row.created_at).toLocaleDateString()}</td>
                        <td style="padding:10px;text-align:right;">${Number(row.travel_kg).toFixed(1)} kg</td>
                        <td style="padding:10px;text-align:right;">${Number(row.electricity_kg).toFixed(1)} kg</td>
                        <td style="padding:10px;text-align:right;">${Number(row.food_kg).toFixed(1)} kg</td>
                        <td style="padding:10px;text-align:right;font-weight:700;">${Number(row.total_kg).toFixed(1)} kg</td>
                    </tr>`).join("")}</tbody>
                </table>
            </div>`;
    } catch (error) {
        console.error("Carbon history error:", error);
        container.innerHTML = '<p class="text-secondary">Could not load saved calculations. Please refresh and try again.</p>';
    }
}

function missionIconMarkup(icon) {
    if (!icon) return '<i class="fa-solid fa-leaf"></i>';
    if (String(icon).startsWith("fa-")) return `<i class="fa-solid ${escapeHTML(icon)}"></i>`;
    return escapeHTML(icon);
}

function missionInstructions(mission) {
    if (Array.isArray(mission.instructions) && mission.instructions.length) {
        return mission.instructions;
    }
    return [
        `Complete the ${mission.title} activity responsibly.`,
        "Take a photo or prepare a short report as evidence.",
        "Describe what you did and what you learned.",
        "Submit your evidence for teacher verification."
    ];
}

// ============================================================
// MISSION CARD
// ============================================================

// ============================================================
// MISSION CARD - CLICKABLE
// ============================================================

function missionCard(mission) {

    const status = getMissionStatus(mission);

    let buttonText = "Start Mission";
    let buttonClass = "btn-primary";
    let disabled = "";

    if (status === "Completed") {

        buttonText = "Completed ✓";
        buttonClass = "btn-secondary";
        disabled = "disabled";

    } else if (status === "Submitted") {

        buttonText = "Awaiting Verification";
        buttonClass = "btn-secondary";
        disabled = "disabled";

    } else if (status === "Rejected") {

        buttonText = "Resubmit Mission";
        buttonClass = "btn-primary";

    }

    return `
        <div class="card mission-card fade-in"
             style="cursor:pointer;"
             onclick="openMission(${mission.id})">

            <div class="mission-header">

                <div class="mission-icon">
                    ${missionIconMarkup(mission.icon)}
                </div>

                <span class="mission-points">
                    +${mission.points} pts
                </span>

            </div>

            <div>

                <h3>${escapeHTML(mission.title)}</h3>

                <p class="mt-10">
                    ${escapeHTML(mission.description)}
                </p>

            </div>

            <div class="mission-meta">

                <span>
                    <i class="fa-solid fa-clock"></i>
                    ${mission.duration}
                </span>

                <span>
                    <i class="fa-solid fa-leaf"></i>
                    ${mission.category}
                </span>

            </div>

            <div class="flex-between">

                <span class="badge ${
                    status === "Completed"
                        ? "badge-green"
                        : status === "Submitted"
                            ? "badge-yellow"
                            : "badge-blue"
                }">
                    ${status}
                </span>

                <span class="badge badge-purple">
                    ${mission.difficulty}
                </span>

            </div>

            <button
                class="btn ${buttonClass} btn-full"
                ${disabled}
                onclick="event.stopPropagation(); ${
                    (status === "Available" || status === "Rejected")
                        ? `openMission(${mission.id})`
                        : ""
                }">

                ${buttonText}

            </button>

        </div>
    `;
}

// ============================================================
// MISSIONS PAGE
// ============================================================

let backendMissionCache = [];

async function renderMissions() {

    content.innerHTML = `
        <div class="fade-in">
            <div class="welcome-card">
                <div class="welcome-content">
                    <h1>Explore Eco Missions 🌎</h1>
                    <p>Complete environmental activities, submit evidence and earn Green Points.</p>
                </div>
            </div>

            <div class="card">
                <p>⏳ Loading missions from database...</p>
            </div>
        </div>
    `;

    try {

        const response = await fetch(
            "https://ecoquest-lyvg.onrender.com/api/missions"
        );

        if (!response.ok) {
            throw new Error("Unable to load missions");
        }

        const databaseMissions = await response.json();

        // =====================================
        // CONVERT DATABASE MISSIONS
        // =====================================

        backendMissionCache = databaseMissions.map(mission => ({

            id: Number(mission.mission_id),

            title: mission.title,

            description: mission.description,

            icon: "fa-seedling",

            category: mission.category || "Environment",

            points: Number(mission.points),

            difficulty: mission.difficulty || "Easy",

            duration: "Environmental Activity",

            isAIGenerated:
                Number(mission.is_ai_generated) === 1,

            approvalStatus:
                mission.approval_status || "Approved",

            instructions: [
                mission.description,
                "Complete the activity responsibly.",
                "Take a photograph as evidence.",
                "Submit your activity for verification."
            ]

        }));

        // =====================================
        // MISSION STATISTICS
        // =====================================

        const approvedMissions =
            backendMissionCache.filter(
                mission =>
                    mission.approvalStatus === "Approved"
            );

        const userRole =
    String(state.currentUser.role || "student")
        .toLowerCase();

const isStaff =
    userRole === "teacher" ||
    userRole === "college_admin" ||
    userRole === "super_admin";

const pendingMissions =
    isStaff
        ? backendMissionCache.filter(
            mission =>
                mission.approvalStatus === "Pending"
          )
        : [];

        // =====================================
        // RENDER MISSIONS
        // =====================================

        content.innerHTML = `
            <div class="fade-in">

                <div class="welcome-card">
                    <div class="welcome-content">

                        <h1>Explore Eco Missions 🌎</h1>

                        <p>
                            Complete real-world environmental activities,
                            submit evidence, get verified and earn Green Points.
                        </p>

                    </div>
                </div>

                <!-- STATISTICS -->

                <div class="grid grid-4 mb-30">

                    <div class="card stat-card">
                        <div class="stat-value">
                            ${approvedMissions.length}
                        </div>
                        <div class="stat-label">
                            Total Missions
                        </div>
                    </div>

                    <div class="card stat-card">
                        <div class="stat-value">
                            ${state.completedMissions.length}
                        </div>
                        <div class="stat-label">
                            Completed
                        </div>
                    </div>

                    <div class="card stat-card">
                        <div class="stat-value">
                            ${state.submittedMissions.length}
                        </div>
                        <div class="stat-label">
                            Pending Verification
                        </div>
                    </div>

                    <div class="card stat-card">
                        <div class="stat-value">
                            ${approvedMissions.reduce(
                                (sum, mission) =>
                                    sum + mission.points,
                                0
                            )}
                        </div>
                        <div class="stat-label">
                            Available Points
                        </div>
                    </div>

                </div>

                <!-- REJECTED SUBMISSIONS -->

${
    state.rejectedMissions.length > 0
    ? `
        <div class="card mb-30"
             style="border:1px solid #ef4444;">

            <h3 style="color:#ef4444;">
                ❌ Missions Requiring Resubmission
            </h3>

            <p class="text-secondary mt-10">
                Your teacher has reviewed these submissions.
                Check the feedback and try again.
            </p>

            ${state.rejectedMissions.map(item => `
                <div class="card mt-20"
                     style="background:rgba(239,68,68,0.07);">

                    <h4>${escapeHTML(item.title)}</h4>

                    <p class="mt-10">
                        <strong>Teacher feedback:</strong>
                        ${escapeHTML(item.feedback)}
                    </p>

                </div>
            `).join("")}

        </div>
    `
    : ""
}
                <!-- APPROVAL NOTICE -->

                ${
                    pendingMissions.length > 0
                    ? `
                        <div class="card mb-30"
                             style="
                                border: 1px solid #f59e0b;
                                background: rgba(245,158,11,0.08);
                             ">

                            <h3>⏳ AI Missions Awaiting Approval</h3>

                            <p>
                                ${pendingMissions.length}
                                AI-generated mission(s) are waiting
                                for teacher approval.
                            </p>

                            <p>
                                These missions will become available
                                after they are approved.
                            </p>

                        </div>
                    `
                    : ""
                }

                <!-- AVAILABLE MISSIONS -->

                <div class="section-header">

                    <div>
                        <h2>Available Missions 🌱</h2>

                        <p>
                            Approved missions that you can complete.
                        </p>
                    </div>

                </div>

                <div class="grid grid-3">

                    ${
                        approvedMissions.length > 0
                        ? approvedMissions
                            .map(mission => missionCard(mission))
                            .join("")
                        : `
                            <div class="card">
                                <p>No approved missions available yet.</p>
                            </div>
                        `
                    }

                </div>

                <!-- PENDING AI MISSIONS -->

                ${
                    pendingMissions.length > 0
                    ? `
                        <div class="section-header"
                             style="margin-top: 35px;">

                            <div>
                                <h2>🤖 AI-Generated Missions</h2>

                                <p>
                                    These missions are awaiting
                                    teacher approval.
                                </p>
                            </div>

                        </div>

                        <div class="grid grid-3">

                            ${
                                pendingMissions
                                    .map(mission => `
                                        <div class="card"
                                             style="
                                                border: 1px solid #f59e0b;
                                             ">

                                            <div style="
                                                display:flex;
                                                justify-content:space-between;
                                                align-items:center;
                                                margin-bottom:15px;
                                            ">

                                                <span>
                                                    🌱 AI Mission
                                                </span>

                                                <span style="
                                                    background:rgba(245,158,11,0.15);
                                                    color:#fbbf24;
                                                    padding:6px 12px;
                                                    border-radius:20px;
                                                    font-size:12px;
                                                    font-weight:700;
                                                ">
                                                    ⏳ Pending Approval
                                                </span>

                                            </div>

                                            <h3>
                                                ${mission.title}
                                            </h3>

                                            <p>
                                                ${mission.description}
                                            </p>

                                            <div style="
                                                display:flex;
                                                gap:10px;
                                                flex-wrap:wrap;
                                                margin-top:15px;
                                            ">

                                                <span class="badge">
                                                    ${mission.category}
                                                </span>

                                                <span class="badge">
                                                    ⭐ ${mission.points} Points
                                                </span>

                                                <span class="badge">
                                                    ${mission.difficulty}
                                                </span>

                                            </div>

                                            <button class="btn btn-secondary"
                                                    disabled
                                                    style="
                                                        width:100%;
                                                        margin-top:20px;
                                                        opacity:0.65;
                                                        cursor:not-allowed;
                                                    ">

                                                🔒 Awaiting Teacher Approval

                                            </button>

                                        </div>
                                    `)
                                    .join("")
                            }

                        </div>
                    `
                    : ""
                }

            </div>
        `;

        console.log("🌱 Missions loaded successfully!");
        console.log("Approved missions:", approvedMissions.length);
        console.log("Pending AI missions:", pendingMissions.length);

    } catch (error) {

        console.error("Mission loading error:", error);

        content.innerHTML = `
            <div class="card">

                <h2>⚠️ Unable to load missions</h2>

                <p>
                    Make sure your EcoQuest backend is running
                    and try refreshing the page.
                </p>

                <button class="btn btn-primary"
                        onclick="renderMissions()">
                    Retry
                </button>

            </div>
        `;
    }
}
// ============================================================
// OPEN MISSION
// ============================================================

function openMission(id) {

    console.log("Mission clicked! ID:", id);

    const mission =
        backendMissionCache.find(item => String(item.id) === String(id)) ||
        missions.find(item => String(item.id) === String(id));

    console.log("Mission found:", mission);

    if (!mission) {
        showToast("Mission not found!", "fa-circle-exclamation");
        return;
    }

    if (isMissionCompleted(id)) {
        showToast("You have already completed this mission!");
        return;
    }

    if (isMissionSubmitted(id)) {
        showToast("This mission is awaiting verification.", "fa-clock");
        return;
    }
    const rejectedSubmission = (state.rejectedMissions || [])
    .find(item => String(item.missionId) === String(id));
    showModal(`
        <div class="modal-header">

            <h2>
                ${missionIconMarkup(mission.icon)}
                ${escapeHTML(mission.title)}
            </h2>

            <button class="modal-close" onclick="closeModal()">
                <i class="fa-solid fa-xmark"></i>
            </button>

        </div>

        <button class="btn btn-secondary mb-20" onclick="closeModal();navigateTo('missions');">
            <i class="fa-solid fa-arrow-left"></i> Back to Missions
        </button>

        <div>

            <p class="text-secondary">
    ${escapeHTML(mission.description)}
</p>

${rejectedSubmission ? `
    <div class="card mt-20"
         style="border:1px solid #ef4444;">
        <h4 style="color:#ef4444;">
            ❌ Previous Submission Rejected
        </h4>
        <p class="mt-10">
            ${escapeHTML(rejectedSubmission.feedback)}
        </p>
        <p class="text-secondary mt-10">
            Correct your work and submit again.
        </p>
    </div>
` : ""}

            <div class="flex gap-10 mt-20">

                <span class="badge badge-green">
                    +${mission.points} Points
                </span>

                <span class="badge badge-blue">
                    ${mission.duration}
                </span>

            </div>

            <h3 class="mt-30 mb-10">
                Mission Instructions
            </h3>

            <ol style="
                padding-left:20px;
                color:var(--text-secondary);
                line-height:2;
            ">

                ${missionInstructions(mission)
                    .map(item => `<li>${escapeHTML(item)}</li>`)
                    .join("")}

            </ol>

            <div class="form-group mt-30">

                <label>
                    Upload Evidence
                </label>

                <input
                    type="file"
                    id="missionEvidence"
                    class="form-control"
                    accept="image/*"
                >

            </div>

            <div class="form-group">

                <label>
                    Activity Description
                </label>

                <textarea
                    id="missionDescription"
                    class="form-control"
                    placeholder="Describe what you completed..."
                ></textarea>

            </div>

            <button class="btn btn-primary btn-full"
                onclick="submitMission(${mission.id})">

                <i class="fa-solid fa-paper-plane"></i>
                ${rejectedSubmission ? "Resubmit Corrected Mission" : "Submit for Verification"}

            </button>

            <button class="btn btn-secondary btn-full mt-10" onclick="closeModal();navigateTo('missions');">
                <i class="fa-solid fa-arrow-left"></i> Back to Missions
            </button>

        </div>
    `);
}

// ============================================================
// SUBMIT MISSION
// ============================================================

async function submitMission(id) {
    const mission =
    backendMissionCache.find(item => String(item.id) === String(id)) ||
    missions.find(item => String(item.id) === String(id));

    const description = document.getElementById("missionDescription");
    const evidence = document.getElementById("missionEvidence");

    if (!description || !description.value.trim()) {
        showToast(
            "Please describe your activity.",
            "fa-circle-exclamation"
        );
        return;
    }

    if (!evidence || !evidence.files || evidence.files.length === 0) {
        showToast(
            "Please upload evidence.",
            "fa-circle-exclamation"
        );
        return;
    }

    const file = evidence.files[0];

    // Convert uploaded image to Base64
    const proofImage = await new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);

        reader.readAsDataURL(file);
    });

    // Backend login will provide this token
    const token = localStorage.getItem("ecoquestToken");

    if (!token) {
        showToast(
            "Please login through the backend first.",
            "fa-circle-exclamation"
        );

        return;
    }

    try {
        const response = await fetch(
            "https://ecoquest-lyvg.onrender.com/api/submissions",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },

                body: JSON.stringify({
                    missionId: id,
                    description: description.value.trim(),
                    proofImage: proofImage
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Submission failed");
        }

        closeModal();

if (typeof syncStudentData === "function") {
    await syncStudentData();
}

showToast(
    "Mission resubmitted successfully! Awaiting verification.",
    "fa-clock"
);

renderPage();

        console.log("🌱 Mission saved to database:", result);

    } catch (error) {
        console.error("Mission submission error:", error);

        showToast(
            error.message || "Could not submit mission.",
            "fa-circle-exclamation"
        );
    }
}

// ============================================================
// GAMES PAGE
// ============================================================

function gameCard(icon, title, description, game) {
    return `
        <div class="card game-card fade-in">

            <div class="game-icon">
                <i class="fa-solid ${icon}"></i>
            </div>

            <h3>${escapeHTML(title)}</h3>

            <p>${escapeHTML(description)}</p>

            <button class="btn btn-primary btn-full"
                onclick="startGame('${game}')">

                <i class="fa-solid fa-play"></i>
                Play Game

            </button>

        </div>
    `;
}

function renderGames() {
    content.innerHTML = `
        <div class="fade-in">

            <div class="welcome-card">

                <div class="welcome-content">

                    <h1>
                        Eco Games
                        <span>🎮</span>
                    </h1>

                    <p>
                        Learn environmental concepts through fun,
                        interactive games. Play, learn and earn rewards!
                    </p>

                </div>

            </div>

            <div class="grid grid-3">

                ${gameCard(
                    "fa-brain",
                    "Eco Memory Match",
                    "Match pairs of environmental symbols before time runs out.",
                    "memory"
                )}

                ${gameCard(
                    "fa-magnifying-glass",
                    "Green Word Search",
                    "Discover hidden words related to nature and sustainability.",
                    "wordsearch"
                )}

                ${gameCard(
                    "fa-recycle",
                    "Recycle Rush",
                    "Sort waste items into the correct recycling categories.",
                    "recycle"
                )}

            </div>

            <div class="card mt-30">

                <div class="section-header">

                    <div>
                        <h2>Game Rewards</h2>
                        <p>Earn Green Points while playing</p>
                    </div>

                </div>

                <div class="grid grid-3">

                    <div class="text-center">
                        <h2 class="text-green">+25</h2>
                        <p class="text-secondary mt-10">
                            Memory Match
                        </p>
                    </div>

                    <div class="text-center">
                        <h2 class="text-green">+30</h2>
                        <p class="text-secondary mt-10">
                            Word Search
                        </p>
                    </div>

                    <div class="text-center">
                        <h2 class="text-green">+35</h2>
                        <p class="text-secondary mt-10">
                            Recycle Rush
                        </p>
                    </div>

                </div>

            </div>

        </div>
    `;
}

// ============================================================
// GAME ROUTER
// ============================================================

function startGame(game) {
    switch (game) {
        case "memory":
            startMemoryGame();
            break;

        case "wordsearch":
            startWordSearch();
            break;

        case "recycle":
            startRecycleGame();
            break;
    }
}

// ============================================================
// MEMORY MATCH
// ============================================================

function startMemoryGame() {
    const symbols = [
        "🌱", "🌱",
        "🌳", "🌳",
        "♻️", "♻️",
        "🌍", "🌍",
        "💧", "💧",
        "☀️", "☀️",
        "🐝", "🐝",
        "🌻", "🌻"
    ];

    const cards = symbols.sort(() => Math.random() - 0.5);

    state.memoryGame = {
        cards,
        flipped: [],
        matched: [],
        moves: 0,
        locked: false,
        started: Date.now()
    };

    renderMemoryGame();
}

function renderMemoryGame() {
    const game = state.memoryGame;

    content.innerHTML = `
        <div class="fade-in">

            <div class="section-header">

                <div>
                    <h2>Eco Memory Match 🧠</h2>
                    <p>Match all pairs of environmental icons</p>
                </div>

                <button class="btn btn-secondary"
                    onclick="navigateTo('games')">

                    Back to Games

                </button>

            </div>

            <div class="grid grid-3 mb-20">

                <div class="card text-center">
                    <h2>${game.moves}</h2>
                    <p class="text-secondary mt-10">Moves</p>
                </div>

                <div class="card text-center">
                    <h2>${game.matched.length / 2}</h2>
                    <p class="text-secondary mt-10">Pairs Matched</p>
                </div>

                <div class="card text-center">
                    <h2>${game.cards.length / 2}</h2>
                    <p class="text-secondary mt-10">Total Pairs</p>
                </div>

            </div>

            <div class="card">

                <div class="game-board memory-grid">

                    ${game.cards.map((symbol, index) => {

                        const isFlipped = game.flipped.includes(index);
                        const isMatched = game.matched.includes(index);

                        return `
                            <button class="memory-card
                                ${isFlipped ? "flipped" : ""}
                                ${isMatched ? "matched" : ""}"
                                onclick="flipMemoryCard(${index})">

                                ${isFlipped || isMatched ? symbol : "?"}

                            </button>
                        `;

                    }).join("")}

                </div>

                <button class="btn btn-secondary btn-full mt-20"
                    onclick="startMemoryGame()">

                    <i class="fa-solid fa-rotate"></i>
                    Restart Game

                </button>

            </div>

        </div>
    `;
}

function flipMemoryCard(index) {
    const game = state.memoryGame;

    if (
        game.locked ||
        game.flipped.includes(index) ||
        game.matched.includes(index)
    ) {
        return;
    }

    game.flipped.push(index);

    renderMemoryGame();

    if (game.flipped.length === 2) {
        game.moves++;

        const [first, second] = game.flipped;

        if (game.cards[first] === game.cards[second]) {
            game.matched.push(first, second);
            game.flipped = [];

            renderMemoryGame();

            if (game.matched.length === game.cards.length) {
                finishMemoryGame();
            }
        } else {
            game.locked = true;

            setTimeout(() => {
                game.flipped = [];
                game.locked = false;
                renderMemoryGame();
            }, 900);
        }
    }
}

function finishMemoryGame() {
    const reward = 25;

    state.points += reward;

    showModal(`
        <div class="text-center">

            <div style="font-size:60px;margin-bottom:20px;">
                🧠🌿
            </div>

            <h2>Congratulations!</h2>

            <p class="text-secondary mt-20">
                You matched all the environmental pairs.
            </p>

            <div class="card mt-20">

                <h1 class="text-green">
                    +${reward} Points
                </h1>

                <p class="text-secondary mt-10">
                    Moves: ${state.memoryGame.moves}
                </p>

            </div>

            <button class="btn btn-primary btn-full mt-20"
                onclick="closeModal();navigateTo('games')">

                Continue

            </button>

        </div>
    `);
}

// ============================================================
// WORD SEARCH
// ============================================================

function startWordSearch() {
    const words = [
        "GREEN",
        "EARTH",
        "PLANT",
        "WATER",
        "SOLAR"
    ];

    const size = 10;

    let grid = Array.from(
        { length: size },
        () => Array(size).fill("")
    );

    // Place words horizontally
    words.forEach(word => {
        let placed = false;

        while (!placed) {
            const row = Math.floor(Math.random() * size);
            const col = Math.floor(Math.random() * (size - word.length + 1));

            const canPlace = word.split("").every((letter, index) => {
                return grid[row][col + index] === "" ||
                    grid[row][col + index] === letter;
            });

            if (canPlace) {
                word.split("").forEach((letter, index) => {
                    grid[row][col + index] = letter;
                });

                placed = true;
            }
        }
    });

    // Fill empty spaces
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

    grid = grid.map(row =>
        row.map(cell =>
            cell || alphabet[Math.floor(Math.random() * alphabet.length)]
        )
    );

    state.wordSearch = {
        grid,
        words,
        found: [],
        selected: []
    };

    renderWordSearch();
}

function renderWordSearch() {
    const game = state.wordSearch;

    content.innerHTML = `
        <div class="fade-in">

            <div class="section-header">

                <div>
                    <h2>Green Word Search 🔍</h2>
                    <p>Find all the hidden environmental words</p>
                </div>

                <button class="btn btn-secondary"
                    onclick="navigateTo('games')">

                    Back to Games

                </button>

            </div>

            <div class="card">

                <div class="grid grid-2 mb-20">

                    <div>

                        <h3>Find These Words</h3>

                        <div class="flex gap-10 mt-20" style="flex-wrap:wrap;">

                            ${game.words.map(word => `
                                <span class="badge ${
                                    game.found.includes(word)
                                        ? "badge-green"
                                        : "badge-blue"
                                }">

                                    ${game.found.includes(word) ? "✓ " : ""}
                                    ${word}

                                </span>
                            `).join("")}

                        </div>

                    </div>

                    <div>

                        <h3>Progress</h3>

                        <h2 class="text-green mt-20">
                            ${game.found.length}/${game.words.length}
                        </h2>

                    </div>

                </div>

                <div class="word-search-grid">

                    ${game.grid.flat().map((letter, index) => `
                        <button class="word-cell ${
                            game.selected.includes(index)
                                ? "selected"
                                : ""
                        }"
                            onclick="selectWordCell(${index})">

                            ${letter}

                        </button>
                    `).join("")}

                </div>

                <button class="btn btn-secondary btn-full mt-20"
                    onclick="startWordSearch()">

                    <i class="fa-solid fa-rotate"></i>
                    Restart

                </button>

            </div>

        </div>
    `;
}

function selectWordCell(index) {
    const game = state.wordSearch;

    if (game.selected.includes(index)) {
        game.selected = game.selected.filter(item => item !== index);
    } else {
        game.selected.push(index);
    }

    checkSelectedWord();
    renderWordSearch();
}

function checkSelectedWord() {
    const game = state.wordSearch;

    if (game.selected.length === 0) return;

    const selectedLetters = game.selected.map(index => {
        const row = Math.floor(index / 10);
        const col = index % 10;

        return game.grid[row][col];
    }).join("");

    const reverse = selectedLetters.split("").reverse().join("");

    const foundWord = game.words.find(word => {
        return !game.found.includes(word) &&
            (word === selectedLetters || word === reverse);
    });

    if (foundWord) {
        game.found.push(foundWord);
        game.selected = [];

        showToast(`You found ${foundWord}! 🌱`);

        if (game.found.length === game.words.length) {
            finishWordSearch();
        }
    }
}

function finishWordSearch() {
    state.points += 30;

    showModal(`
        <div class="text-center">

            <div style="font-size:60px;margin-bottom:20px;">
                🔍🌎
            </div>

            <h2>Word Search Completed!</h2>

            <p class="text-secondary mt-20">
                You discovered all environmental words.
            </p>

            <div class="card mt-20">

                <h1 class="text-green">
                    +30 Points
                </h1>

            </div>

            <button class="btn btn-primary btn-full mt-20"
                onclick="closeModal();navigateTo('games')">

                Continue

            </button>

        </div>
    `);
}

// ============================================================
// RECYCLE RUSH
// ============================================================

function startRecycleGame() {
    const items = [
        {
            name: "Banana Peel",
            emoji: "🍌",
            category: "organic"
        },
        {
            name: "Plastic Bottle",
            emoji: "🧴",
            category: "plastic"
        },
        {
            name: "Newspaper",
            emoji: "📰",
            category: "paper"
        },
        {
            name: "Apple Core",
            emoji: "🍎",
            category: "organic"
        },
        {
            name: "Cardboard",
            emoji: "📦",
            category: "paper"
        },
        {
            name: "Plastic Bag",
            emoji: "🛍️",
            category: "plastic"
        },
        {
            name: "Leaves",
            emoji: "🍃",
            category: "organic"
        },
        {
            name: "Notebook",
            emoji: "📓",
            category: "paper"
        },
        {
            name: "Bottle",
            emoji: "🥤",
            category: "plastic"
        },
        {
            name: "Vegetable Waste",
            emoji: "🥦",
            category: "organic"
        }
    ];

    state.recycleGame = {
        items: items.sort(() => Math.random() - 0.5),
        index: 0,
        score: 0,
        mistakes: 0
    };

    renderRecycleGame();
}

function renderRecycleGame() {
    const game = state.recycleGame;

    if (game.index >= game.items.length) {
        finishRecycleGame();
        return;
    }

    const currentItem = game.items[game.index];

    content.innerHTML = `
        <div class="fade-in">

            <div class="section-header">

                <div>
                    <h2>Recycle Rush ♻️</h2>
                    <p>Sort each item into the correct waste category</p>
                </div>

                <button class="btn btn-secondary"
                    onclick="navigateTo('games')">

                    Back to Games

                </button>

            </div>

            <div class="grid grid-3 mb-20">

                <div class="card text-center">
                    <h2>${game.score}</h2>
                    <p class="text-secondary mt-10">Score</p>
                </div>

                <div class="card text-center">
                    <h2>${game.index}/${game.items.length}</h2>
                    <p class="text-secondary mt-10">Items Sorted</p>
                </div>

                <div class="card text-center">
                    <h2>${game.mistakes}</h2>
                    <p class="text-secondary mt-10">Mistakes</p>
                </div>

            </div>

            <div class="card text-center">

                <div style="font-size:90px;margin:30px 0;">
                    ${currentItem.emoji}
                </div>

                <h2>
                    ${escapeHTML(currentItem.name)}
                </h2>

                <p class="text-secondary mt-10">
                    Which bin should this item go into?
                </p>

                <div class="grid grid-3 mt-30">

                    <button class="btn btn-primary"
                        onclick="sortRecycleItem('organic')">

                        🌱 Organic

                    </button>

                    <button class="btn btn-secondary"
                        onclick="sortRecycleItem('paper')">

                        📄 Paper

                    </button>

                    <button class="btn btn-outline"
                        onclick="sortRecycleItem('plastic')">

                        🧴 Plastic

                    </button>

                </div>

            </div>

        </div>
    `;
}

function sortRecycleItem(category) {

    const game = state.recycleGame;

    // Safety check
    if (!game || !game.items) {
        console.error("Recycle game data is missing!");
        showToast("Game error. Please restart the game.");
        return;
    }

    // Check if all items have already been sorted
    if (game.index >= game.items.length) {
        finishRecycleGame();
        return;
    }

    const currentItem = game.items[game.index];

    // Check whether current item exists
    if (!currentItem || !currentItem.category) {
        console.error("Invalid recycle item:", currentItem);
        game.index++;
        renderRecycleGame();
        return;
    }

    // Check answer
    if (currentItem.category === category) {

        game.score += 10;

        showToast("Correct! Great recycling 🌱");

    } else {

        game.mistakes++;

        showToast(
            "Incorrect bin! Try to remember.",
            "fa-circle-exclamation"
        );
    }

    // Move to next item
    game.index++;

    // Display next item
    renderRecycleGame();
}

function finishRecycleGame() {
    const reward = 35;

    state.points += reward;

    showModal(`
        <div class="text-center">

            <div style="font-size:60px;margin-bottom:20px;">
                ♻️🌎
            </div>

            <h2>Recycle Rush Complete!</h2>

            <p class="text-secondary mt-20">
                You sorted all the items.
            </p>

            <div class="card mt-20">

                <h1 class="text-green">
                    ${state.recycleGame.score} Score
                </h1>

                <p class="text-secondary mt-10">
                    +${reward} Green Points
                </p>

            </div>

            <button class="btn btn-primary btn-full mt-20"
                onclick="closeModal();navigateTo('games')">

                Continue

            </button>

        </div>
    `);
}


// ============================================================
// PERSONALIZED PRACTICE QUESTION BANK (10 fresh questions per topic)
// Kept separate from the general Eco Knowledge Quiz bank.
// ============================================================
const personalizedQuestionBank = [
    {
        "id": "lp-1-1",
        "topic": "Climate Change",
        "question": "Which gas is released in large amounts when coal is burned?",
        "options": [
            "Carbon dioxide",
            "Oxygen",
            "Helium",
            "Neon"
        ],
        "answer": 0,
        "explanation": "Coal combustion releases carbon dioxide, a heat-trapping greenhouse gas."
    },
    {
        "id": "lp-1-2",
        "topic": "Climate Change",
        "question": "What does the greenhouse effect describe?",
        "options": [
            "Wind removing heat from Earth",
            "Heat being trapped by gases in the atmosphere",
            "Sunlight being blocked by the Moon",
            "Oceans creating all atmospheric oxygen"
        ],
        "answer": 1,
        "explanation": "Greenhouse gases absorb and re-emit infrared radiation, warming the lower atmosphere."
    },
    {
        "id": "lp-1-3",
        "topic": "Climate Change",
        "question": "Which activity usually increases a person's carbon footprint?",
        "options": [
            "Using a bicycle",
            "Switching off unused lights",
            "Driving a petrol car for long distances",
            "Walking to nearby places"
        ],
        "answer": 2,
        "explanation": "Fuel burned by vehicles releases greenhouse gases."
    },
    {
        "id": "lp-1-4",
        "topic": "Climate Change",
        "question": "What is climate mitigation?",
        "options": [
            "Actions that measure daily weather",
            "Moving all wildlife into zoos",
            "Increasing the use of coal",
            "Actions that reduce greenhouse-gas emissions or increase their removal"
        ],
        "answer": 3,
        "explanation": "Mitigation addresses the causes of climate change."
    },
    {
        "id": "lp-1-5",
        "topic": "Climate Change",
        "question": "Which is an example of climate adaptation?",
        "options": [
            "Building flood-resilient infrastructure",
            "Increasing fossil-fuel use",
            "Removing coastal wetlands",
            "Burning crop residues"
        ],
        "answer": 0,
        "explanation": "Adaptation reduces harm from climate impacts that are occurring or expected."
    },
    {
        "id": "lp-1-6",
        "topic": "Climate Change",
        "question": "What is the long-term rise in Earth's average temperature called?",
        "options": [
            "The ozone hole",
            "Global warming",
            "Ocean acidification",
            "The water cycle"
        ],
        "answer": 1,
        "explanation": "Global warming is the increase in Earth's average surface temperature."
    },
    {
        "id": "lp-1-7",
        "topic": "Climate Change",
        "question": "Which surface generally reflects more incoming sunlight?",
        "options": [
            "Dark ocean water",
            "Black soil",
            "Fresh snow",
            "Dark asphalt"
        ],
        "answer": 2,
        "explanation": "Fresh snow has a high albedo and reflects much incoming sunlight."
    },
    {
        "id": "lp-1-8",
        "topic": "Climate Change",
        "question": "Why does melting land ice contribute to sea-level rise?",
        "options": [
            "It removes salt from seawater",
            "It stops ocean currents",
            "It increases the ocean floor's area",
            "It adds water to the oceans"
        ],
        "answer": 3,
        "explanation": "Meltwater from glaciers and ice sheets flows into the sea."
    },
    {
        "id": "lp-1-9",
        "topic": "Climate Change",
        "question": "Which gas is strongly associated with leaks from natural-gas systems?",
        "options": [
            "Methane",
            "Argon",
            "Oxygen",
            "Nitrogen"
        ],
        "answer": 0,
        "explanation": "Natural gas is mostly methane, a potent greenhouse gas."
    },
    {
        "id": "lp-1-10",
        "topic": "Climate Change",
        "question": "What is a carbon sink?",
        "options": [
            "A source that only emits methane",
            "A system that absorbs more carbon than it releases",
            "A machine that creates carbon dioxide",
            "A place where plastic is buried"
        ],
        "answer": 1,
        "explanation": "Forests, soils and oceans can absorb and store carbon."
    },
    {
        "id": "lp-2-1",
        "topic": "Waste Management",
        "question": "Which item is most suitable for a home compost bin?",
        "options": [
            "Glass shards",
            "Aluminium foil",
            "Plastic wrappers",
            "Vegetable peels"
        ],
        "answer": 3,
        "explanation": "Clean fruit and vegetable scraps can decompose in a compost system."
    },
    {
        "id": "lp-2-2",
        "topic": "Waste Management",
        "question": "What should be done first in the waste hierarchy?",
        "options": [
            "Prevent waste from being created",
            "Burn all waste",
            "Send everything to landfill",
            "Recycle only after mixing waste"
        ],
        "answer": 0,
        "explanation": "Waste prevention is preferred because it avoids resource use and disposal."
    },
    {
        "id": "lp-2-3",
        "topic": "Waste Management",
        "question": "Why should batteries be kept out of ordinary mixed waste?",
        "options": [
            "They improve soil fertility",
            "They may contain hazardous chemicals and metals",
            "They turn into compost",
            "They dissolve harmlessly in rain"
        ],
        "answer": 1,
        "explanation": "Batteries require suitable collection and treatment."
    },
    {
        "id": "lp-2-4",
        "topic": "Waste Management",
        "question": "What does source segregation mean?",
        "options": [
            "Sorting waste only at a landfill",
            "Burning waste at home",
            "Separating waste where it is generated",
            "Mixing all waste in one bin"
        ],
        "answer": 2,
        "explanation": "Separating wet, dry and hazardous waste at source improves handling."
    },
    {
        "id": "lp-2-5",
        "topic": "Waste Management",
        "question": "Which is an example of reusing an item?",
        "options": [
            "Throwing it away after one use",
            "Burning it",
            "Buying a disposable bottle each time",
            "Refilling a durable water bottle"
        ],
        "answer": 3,
        "explanation": "Reuse means using an item again rather than discarding it."
    },
    {
        "id": "lp-2-6",
        "topic": "Waste Management",
        "question": "What is e-waste?",
        "options": [
            "Discarded electrical and electronic equipment",
            "Kitchen vegetable scraps",
            "Garden leaves",
            "Clean drinking water"
        ],
        "answer": 0,
        "explanation": "Old phones, computers and appliances are examples of e-waste."
    },
    {
        "id": "lp-2-7",
        "topic": "Waste Management",
        "question": "Why is open burning of waste harmful?",
        "options": [
            "It purifies nearby water",
            "It can release toxic air pollutants",
            "It makes all materials biodegradable",
            "It removes greenhouse gases"
        ],
        "answer": 1,
        "explanation": "Open burning can release particulate matter and hazardous compounds."
    },
    {
        "id": "lp-2-8",
        "topic": "Waste Management",
        "question": "Which material is commonly recyclable when clean and accepted locally?",
        "options": [
            "Food-soiled napkins",
            "Mixed medical waste",
            "Aluminium cans",
            "Used tissues"
        ],
        "answer": 2,
        "explanation": "Aluminium can be recycled when collected and processed appropriately."
    },
    {
        "id": "lp-2-9",
        "topic": "Waste Management",
        "question": "What does biodegradable mean?",
        "options": [
            "Able to last forever unchanged",
            "Made only from metal",
            "Unable to decompose",
            "Able to be broken down by living organisms"
        ],
        "answer": 3,
        "explanation": "Microorganisms can break down biodegradable materials under suitable conditions."
    },
    {
        "id": "lp-2-10",
        "topic": "Waste Management",
        "question": "Why should hazardous household waste be collected separately?",
        "options": [
            "It needs special handling to reduce risks",
            "It is always safe to compost",
            "It improves ordinary recycling when mixed",
            "It disappears immediately"
        ],
        "answer": 0,
        "explanation": "Paints, chemicals and some lamps can harm people or the environment if mishandled."
    },
    {
        "id": "lp-3-1",
        "topic": "Water Conservation",
        "question": "Which device can reduce water used during handwashing?",
        "options": [
            "A leaking hose",
            "An oversized open outlet",
            "A low-flow tap aerator",
            "A continuously running tap"
        ],
        "answer": 2,
        "explanation": "Aerators mix air with water and can reduce flow while maintaining usability."
    },
    {
        "id": "lp-3-2",
        "topic": "Water Conservation",
        "question": "What is rainwater harvesting?",
        "options": [
            "Pumping seawater into rivers",
            "Draining wetlands",
            "Releasing treated sewage into streets",
            "Collecting and storing rainwater for later use"
        ],
        "answer": 3,
        "explanation": "Rainwater can be collected from rooftops or other catchments."
    },
    {
        "id": "lp-3-3",
        "topic": "Water Conservation",
        "question": "Why should a leaking tap be repaired promptly?",
        "options": [
            "It prevents continuous water loss",
            "It increases evaporation",
            "It makes water salty",
            "It improves water pressure everywhere"
        ],
        "answer": 0,
        "explanation": "Even a small leak can waste significant water over time."
    },
    {
        "id": "lp-3-4",
        "topic": "Water Conservation",
        "question": "What is greywater?",
        "options": [
            "Water containing sewage from toilets",
            "Relatively lightly used water from baths, sinks or laundry",
            "Untreated industrial chemical waste",
            "Ocean water"
        ],
        "answer": 1,
        "explanation": "Greywater may be reused for suitable non-potable purposes after appropriate treatment."
    },
    {
        "id": "lp-3-5",
        "topic": "Water Conservation",
        "question": "Which irrigation method can deliver water efficiently near plant roots?",
        "options": [
            "Leaving hoses running",
            "Spraying water onto roads",
            "Drip irrigation",
            "Flooding the entire field"
        ],
        "answer": 2,
        "explanation": "Drip systems deliver water close to roots and can reduce evaporation."
    },
    {
        "id": "lp-3-6",
        "topic": "Water Conservation",
        "question": "What does a watershed describe?",
        "options": [
            "A machine for desalination",
            "A type of water bottle",
            "A pipe inside a building",
            "An area that drains to a common water body or outlet"
        ],
        "answer": 3,
        "explanation": "A watershed is the land area contributing runoff to a shared outlet."
    },
    {
        "id": "lp-3-7",
        "topic": "Water Conservation",
        "question": "Why are wetlands important for water management?",
        "options": [
            "They can store water and filter some pollutants",
            "They always increase water pollution",
            "They prevent all rainfall",
            "They remove all groundwater"
        ],
        "answer": 0,
        "explanation": "Wetlands can slow flows, store floodwater and support natural filtration."
    },
    {
        "id": "lp-3-8",
        "topic": "Water Conservation",
        "question": "Which household habit saves water while brushing teeth?",
        "options": [
            "Filling and emptying the sink repeatedly",
            "Turning off the tap while brushing",
            "Keeping the tap running",
            "Using a hose"
        ],
        "answer": 1,
        "explanation": "Closing the tap avoids wasting running water when it is not needed."
    },
    {
        "id": "lp-3-9",
        "topic": "Water Conservation",
        "question": "What is groundwater recharge?",
        "options": [
            "Salt being added to a river",
            "Pumping all groundwater out",
            "Water moving down to replenish underground aquifers",
            "Water evaporating from a kettle"
        ],
        "answer": 2,
        "explanation": "Rain and other surface water can infiltrate soil and recharge aquifers."
    },
    {
        "id": "lp-3-10",
        "topic": "Water Conservation",
        "question": "Why should used cooking oil not be poured into drains?",
        "options": [
            "It makes drinking water safer",
            "It instantly dissolves in water",
            "It increases oxygen in rivers",
            "It can clog pipes and burden wastewater systems"
        ],
        "answer": 3,
        "explanation": "Oils can solidify or accumulate in pipes and interfere with treatment."
    },
    {
        "id": "lp-4-1",
        "topic": "Renewable Energy",
        "question": "Which technology converts sunlight directly into electricity?",
        "options": [
            "Petrol engines",
            "Photovoltaic solar panels",
            "Diesel generators",
            "Coal boilers"
        ],
        "answer": 1,
        "explanation": "Photovoltaic cells convert light into electrical energy."
    },
    {
        "id": "lp-4-2",
        "topic": "Renewable Energy",
        "question": "What drives wind turbines?",
        "options": [
            "Tides inside lakes",
            "Combustion of coal in the tower",
            "The kinetic energy of moving air",
            "Heat from underground magma only"
        ],
        "answer": 2,
        "explanation": "Wind turns turbine blades, which drive an electrical generator."
    },
    {
        "id": "lp-4-3",
        "topic": "Renewable Energy",
        "question": "Which renewable source uses heat from inside Earth?",
        "options": [
            "Tidal energy",
            "Solar photovoltaic energy",
            "Biomass from crop waste",
            "Geothermal energy"
        ],
        "answer": 3,
        "explanation": "Geothermal systems use Earth's internal heat."
    },
    {
        "id": "lp-4-4",
        "topic": "Renewable Energy",
        "question": "What is one limitation of solar power generation?",
        "options": [
            "Output varies with sunlight availability",
            "It requires burning coal",
            "It can only work underground",
            "It always produces power at night"
        ],
        "answer": 0,
        "explanation": "Cloud cover, night and seasonal variation affect solar output."
    },
    {
        "id": "lp-4-5",
        "topic": "Renewable Energy",
        "question": "What is hydropower?",
        "options": [
            "Power generated by vehicle exhaust",
            "Electricity generated using moving or falling water",
            "Electricity made by burning plastic",
            "Heat captured from sunlight"
        ],
        "answer": 1,
        "explanation": "Water flow turns turbines connected to generators."
    },
    {
        "id": "lp-4-6",
        "topic": "Renewable Energy",
        "question": "Which energy source uses organic material as fuel?",
        "options": [
            "Tidal energy",
            "Solar thermal energy",
            "Biomass energy",
            "Nuclear fission"
        ],
        "answer": 2,
        "explanation": "Biomass uses materials such as residues or organic waste as an energy source."
    },
    {
        "id": "lp-4-7",
        "topic": "Renewable Energy",
        "question": "Why are batteries useful with renewable electricity?",
        "options": [
            "They create sunlight",
            "They eliminate all energy losses",
            "They make wind blow",
            "They can store energy for use later"
        ],
        "answer": 3,
        "explanation": "Storage can help balance variable generation and demand."
    },
    {
        "id": "lp-4-8",
        "topic": "Renewable Energy",
        "question": "What is a benefit of offshore wind farms?",
        "options": [
            "They can access strong and consistent winds",
            "They require no maintenance",
            "They work without wind",
            "They produce energy by burning seawater"
        ],
        "answer": 0,
        "explanation": "Offshore locations can have strong wind resources, though projects have marine impacts to manage."
    },
    {
        "id": "lp-4-9",
        "topic": "Renewable Energy",
        "question": "Which source is non-renewable?",
        "options": [
            "Tidal movement",
            "Coal",
            "Wind",
            "Sunlight"
        ],
        "answer": 1,
        "explanation": "Coal is a finite fossil fuel formed over geological timescales."
    },
    {
        "id": "lp-4-10",
        "topic": "Renewable Energy",
        "question": "What does a solar thermal system mainly collect?",
        "options": [
            "Kinetic energy from tides",
            "Carbon from soil",
            "Heat from sunlight",
            "Sound from thunderstorms"
        ],
        "answer": 2,
        "explanation": "Solar thermal collectors capture solar energy as heat."
    },
    {
        "id": "lp-5-1",
        "topic": "Biodiversity",
        "question": "What does biodiversity include?",
        "options": [
            "Variety of genes, species and ecosystems",
            "Only the number of buildings",
            "Only domestic animals",
            "Only one crop species"
        ],
        "answer": 0,
        "explanation": "Biodiversity is commonly considered at genetic, species and ecosystem levels."
    },
    {
        "id": "lp-5-2",
        "topic": "Biodiversity",
        "question": "What is an endemic species?",
        "options": [
            "A species that lives only in oceans",
            "A species naturally restricted to a particular area",
            "A species found equally everywhere",
            "A species kept only as a pet"
        ],
        "answer": 1,
        "explanation": "Endemic species have a naturally limited geographic distribution."
    },
    {
        "id": "lp-5-3",
        "topic": "Biodiversity",
        "question": "Why are pollinators important to many ecosystems?",
        "options": [
            "They remove all soil nutrients",
            "They prevent plants from growing",
            "They help flowering plants reproduce",
            "They stop all seed formation"
        ],
        "answer": 2,
        "explanation": "Bees, butterflies and other pollinators transfer pollen between flowers."
    },
    {
        "id": "lp-5-4",
        "topic": "Biodiversity",
        "question": "What is habitat fragmentation?",
        "options": [
            "Connecting habitats with wildlife corridors",
            "Restoring native vegetation",
            "Increasing habitat continuity",
            "Breaking a large habitat into smaller isolated patches"
        ],
        "answer": 3,
        "explanation": "Fragmentation can isolate populations and restrict movement."
    },
    {
        "id": "lp-5-5",
        "topic": "Biodiversity",
        "question": "What is a keystone species?",
        "options": [
            "A species with a disproportionately large effect on its ecosystem",
            "The most numerous species in every habitat",
            "Any invasive species",
            "A species that has no ecological role"
        ],
        "answer": 0,
        "explanation": "Removing a keystone species can cause major ecosystem changes."
    },
    {
        "id": "lp-5-6",
        "topic": "Biodiversity",
        "question": "What is genetic diversity?",
        "options": [
            "The number of buildings in a forest",
            "Variation in genes within a species",
            "The number of rivers in a region",
            "The variety of soil colours"
        ],
        "answer": 1,
        "explanation": "Genetic variation helps populations respond to changing conditions."
    },
    {
        "id": "lp-5-7",
        "topic": "Biodiversity",
        "question": "Why can invasive species threaten native biodiversity?",
        "options": [
            "They cannot reproduce",
            "They only eat plastic",
            "They may outcompete or prey on native species",
            "They always improve every habitat"
        ],
        "answer": 2,
        "explanation": "Some introduced species spread rapidly and disrupt ecological relationships."
    },
    {
        "id": "lp-5-8",
        "topic": "Biodiversity",
        "question": "What is an ecosystem?",
        "options": [
            "A group of unrelated buildings",
            "Only the animals in a zoo",
            "A single weather measurement",
            "A community of organisms interacting with their physical environment"
        ],
        "answer": 3,
        "explanation": "Ecosystems include living communities and non-living components."
    },
    {
        "id": "lp-5-9",
        "topic": "Biodiversity",
        "question": "What is a wildlife corridor designed to do?",
        "options": [
            "Connect separated habitats for animal movement",
            "Block all animal movement",
            "Replace every forest with roads",
            "Collect household waste"
        ],
        "answer": 0,
        "explanation": "Corridors can help species move between habitat patches."
    },
    {
        "id": "lp-5-10",
        "topic": "Biodiversity",
        "question": "Why is species diversity important for ecosystem resilience?",
        "options": [
            "It removes the need for habitats",
            "Different species can support varied ecological functions",
            "It guarantees no natural disturbance",
            "It stops all competition"
        ],
        "answer": 1,
        "explanation": "A diverse community may be better able to maintain functions under change."
    },
    {
        "id": "lp-6-1",
        "topic": "Pollution",
        "question": "Which pollutant is a major component of fine particulate air pollution?",
        "options": [
            "Pure oxygen",
            "Water vapour only",
            "Visible sunlight",
            "PM2.5 particles"
        ],
        "answer": 3,
        "explanation": "PM2.5 consists of tiny particles that can penetrate deep into the lungs."
    },
    {
        "id": "lp-6-2",
        "topic": "Pollution",
        "question": "What is eutrophication?",
        "options": [
            "Excess nutrients causing algal growth and oxygen depletion in water",
            "A river becoming naturally deeper",
            "Removal of all minerals from soil",
            "Rainwater collection"
        ],
        "answer": 0,
        "explanation": "Nutrient enrichment can trigger algal blooms and reduce dissolved oxygen."
    },
    {
        "id": "lp-6-3",
        "topic": "Pollution",
        "question": "Which practice helps reduce soil contamination from pesticides?",
        "options": [
            "Spraying near waterways in windy weather",
            "Using integrated pest management",
            "Applying chemicals without guidance",
            "Dumping leftover chemicals on soil"
        ],
        "answer": 1,
        "explanation": "Integrated pest management uses monitoring and multiple control methods to reduce unnecessary pesticide use."
    },
    {
        "id": "lp-6-4",
        "topic": "Pollution",
        "question": "What is noise pollution commonly measured in?",
        "options": [
            "Kilograms",
            "Metres per second",
            "Decibels",
            "Litres"
        ],
        "answer": 2,
        "explanation": "Sound levels are commonly expressed in decibels (dB)."
    },
    {
        "id": "lp-6-5",
        "topic": "Pollution",
        "question": "Which action helps prevent water pollution from household chemicals?",
        "options": [
            "Pouring them into storm drains",
            "Dumping them into a lake",
            "Mixing them into garden soil",
            "Taking them to an approved collection point"
        ],
        "answer": 3,
        "explanation": "Proper collection prevents hazardous substances entering waterways."
    },
    {
        "id": "lp-6-6",
        "topic": "Pollution",
        "question": "What is an oil spill likely to harm first in a coastal ecosystem?",
        "options": [
            "Marine organisms and shoreline habitats",
            "Only mountain glaciers",
            "Only desert rocks",
            "No living organisms"
        ],
        "answer": 0,
        "explanation": "Oil can coat organisms, damage habitats and disrupt food webs."
    },
    {
        "id": "lp-6-7",
        "topic": "Pollution",
        "question": "Which gas is a common air pollutant from incomplete combustion?",
        "options": [
            "Argon",
            "Carbon monoxide",
            "Helium",
            "Neon"
        ],
        "answer": 1,
        "explanation": "Incomplete combustion can produce carbon monoxide, which is poisonous."
    },
    {
        "id": "lp-6-8",
        "topic": "Pollution",
        "question": "What does wastewater treatment aim to do?",
        "options": [
            "Increase disease-causing organisms",
            "Turn all water into seawater",
            "Remove contaminants before water is released or reused",
            "Add more plastic to water"
        ],
        "answer": 2,
        "explanation": "Treatment reduces physical, chemical and biological pollutants."
    },
    {
        "id": "lp-6-9",
        "topic": "Pollution",
        "question": "Which is a source of indoor air pollution?",
        "options": [
            "A clean open window",
            "A potted plant alone",
            "Filtered daylight",
            "Smoke from poorly vented cooking fuels"
        ],
        "answer": 3,
        "explanation": "Combustion smoke can build up indoors without adequate ventilation."
    },
    {
        "id": "lp-6-10",
        "topic": "Pollution",
        "question": "Why is plastic litter harmful to waterways?",
        "options": [
            "It can injure wildlife and break into smaller fragments",
            "It dissolves instantly into harmless nutrients",
            "It increases drinking-water quality",
            "It prevents all flooding"
        ],
        "answer": 0,
        "explanation": "Plastic debris can entangle or be ingested by animals and persist in the environment."
    },
    {
        "id": "lp-7-1",
        "topic": "Forests",
        "question": "What is deforestation?",
        "options": [
            "Protecting a forest reserve",
            "Allowing natural forest regeneration",
            "The permanent removal of forest cover for another land use",
            "Planting native trees"
        ],
        "answer": 2,
        "explanation": "Deforestation converts forest land to other uses."
    },
    {
        "id": "lp-7-2",
        "topic": "Forests",
        "question": "What is afforestation?",
        "options": [
            "Removing all trees from a forest",
            "Draining a wetland",
            "Harvesting every tree without replanting",
            "Establishing forest on land that was not recently forested"
        ],
        "answer": 3,
        "explanation": "Afforestation creates forest cover on previously non-forest land."
    },
    {
        "id": "lp-7-3",
        "topic": "Forests",
        "question": "Why are native tree species often preferred in restoration?",
        "options": [
            "They are adapted to local ecosystems and support native wildlife",
            "They always grow without water",
            "They cannot host insects",
            "They prevent all natural change"
        ],
        "answer": 0,
        "explanation": "Native species often provide suitable food and habitat for local organisms."
    },
    {
        "id": "lp-7-4",
        "topic": "Forests",
        "question": "What is a forest canopy?",
        "options": [
            "A river running through a forest",
            "The upper layer formed by tree crowns",
            "The underground root zone only",
            "The forest floor litter"
        ],
        "answer": 1,
        "explanation": "The canopy is the overhead layer of branches and leaves."
    },
    {
        "id": "lp-7-5",
        "topic": "Forests",
        "question": "How do forests help regulate the water cycle?",
        "options": [
            "They create seawater",
            "They prevent clouds from forming",
            "They intercept rainfall and return water vapour through transpiration",
            "They stop all evaporation"
        ],
        "answer": 2,
        "explanation": "Forest vegetation influences interception, infiltration and evapotranspiration."
    },
    {
        "id": "lp-7-6",
        "topic": "Forests",
        "question": "What is selective logging?",
        "options": [
            "Clearing every tree in one operation",
            "Burning the entire forest",
            "Removing all soil",
            "Harvesting chosen trees while retaining much of the forest"
        ],
        "answer": 3,
        "explanation": "Selective logging targets particular trees, though it still needs careful management."
    },
    {
        "id": "lp-7-7",
        "topic": "Forests",
        "question": "Why are forest soils important?",
        "options": [
            "They store nutrients and support roots and soil organisms",
            "They contain no living organisms",
            "They prevent all water infiltration",
            "They are unrelated to tree growth"
        ],
        "answer": 0,
        "explanation": "Healthy forest soils support nutrient cycling, water storage and plant growth."
    },
    {
        "id": "lp-7-8",
        "topic": "Forests",
        "question": "What is reforestation?",
        "options": [
            "Replacing all native trees with concrete",
            "Re-establishing tree cover in an area where forest was lost",
            "Converting forest into a parking lot",
            "Removing seedlings"
        ],
        "answer": 1,
        "explanation": "Reforestation restores tree cover on previously forested land."
    },
    {
        "id": "lp-7-9",
        "topic": "Forests",
        "question": "What is one role of mangrove forests?",
        "options": [
            "They live only in deserts",
            "They prevent all tides",
            "They protect shorelines and provide nursery habitat",
            "They increase coastal erosion everywhere"
        ],
        "answer": 2,
        "explanation": "Mangroves can reduce wave impacts and support many coastal species."
    },
    {
        "id": "lp-7-10",
        "topic": "Forests",
        "question": "Why can forest fires become more severe during prolonged drought?",
        "options": [
            "Wet leaves become more flammable",
            "Drought removes all fuel",
            "Fire cannot spread in dry air",
            "Dry vegetation can ignite and burn more readily"
        ],
        "answer": 3,
        "explanation": "Dry fuels and hot, windy conditions can increase fire risk and intensity."
    },
    {
        "id": "lp-8-1",
        "topic": "Recycling",
        "question": "What does recycling involve?",
        "options": [
            "Mixing hazardous waste with food scraps",
            "Processing used materials into materials or products for use again",
            "Throwing all waste into rivers",
            "Burning every discarded item"
        ],
        "answer": 1,
        "explanation": "Recycling recovers materials that can be processed into new products."
    },
    {
        "id": "lp-8-2",
        "topic": "Recycling",
        "question": "Why should recyclable containers be emptied before collection?",
        "options": [
            "It makes containers biodegradable",
            "It increases metal content",
            "Food and liquid residue can contaminate recycling",
            "Residue improves material quality"
        ],
        "answer": 2,
        "explanation": "Contamination can reduce the quality and value of recovered materials."
    },
    {
        "id": "lp-8-3",
        "topic": "Recycling",
        "question": "Which material can usually be recycled repeatedly without losing its basic material quality?",
        "options": [
            "Used tissues",
            "Food scraps",
            "Dirty mixed packaging",
            "Glass"
        ],
        "answer": 3,
        "explanation": "Glass can be remelted and remade many times when properly collected."
    },
    {
        "id": "lp-8-4",
        "topic": "Recycling",
        "question": "What does downcycling mean?",
        "options": [
            "Recycling material into a lower-value product",
            "Turning waste into energy without sorting",
            "Reusing an item unchanged",
            "Preventing waste before it exists"
        ],
        "answer": 0,
        "explanation": "Downcycling produces material with reduced quality or fewer future uses."
    },
    {
        "id": "lp-8-5",
        "topic": "Recycling",
        "question": "Why are paper fibres not recycled indefinitely?",
        "options": [
            "They become glass",
            "They become shorter and weaker with repeated processing",
            "They turn into metal",
            "They absorb sunlight permanently"
        ],
        "answer": 1,
        "explanation": "Paper fibres degrade and shorten, limiting the number of recycling cycles."
    },
    {
        "id": "lp-8-6",
        "topic": "Recycling",
        "question": "What is the purpose of a material recovery facility?",
        "options": [
            "To treat drinking water only",
            "To generate rainfall",
            "To sort and prepare recyclable materials for processing",
            "To grow forest seedlings"
        ],
        "answer": 2,
        "explanation": "A material recovery facility separates collected recyclables by material type."
    },
    {
        "id": "lp-8-7",
        "topic": "Recycling",
        "question": "Which symbol or label should guide local recycling decisions?",
        "options": [
            "A random colour on the package",
            "The product's brand name only",
            "The size of the container",
            "The local collection programme's accepted-material guidance"
        ],
        "answer": 3,
        "explanation": "Recycling acceptance varies by location and facility, so local guidance matters."
    },
    {
        "id": "lp-8-8",
        "topic": "Recycling",
        "question": "What is closed-loop recycling?",
        "options": [
            "Recycling a material back into the same or similar product",
            "Sending waste directly to landfill",
            "Burning waste in open air",
            "Mixing all materials together"
        ],
        "answer": 0,
        "explanation": "Closed-loop systems retain material in a similar product cycle."
    },
    {
        "id": "lp-8-9",
        "topic": "Recycling",
        "question": "Why is reducing packaging useful even when packaging is recyclable?",
        "options": [
            "It prevents reuse",
            "It avoids material use and processing in the first place",
            "It makes all packaging hazardous",
            "It increases landfill volume"
        ],
        "answer": 1,
        "explanation": "Waste prevention generally saves resources before recycling is needed."
    },
    {
        "id": "lp-8-10",
        "topic": "Recycling",
        "question": "Which item should generally be kept out of paper recycling if heavily soiled with food?",
        "options": [
            "Clean newspaper",
            "Uncoated clean cardboard",
            "Greasy pizza box sections",
            "Clean office paper"
        ],
        "answer": 2,
        "explanation": "Grease and food residue can contaminate paper fibres; local rules may vary."
    },
    {
        "id": "lp-9-1",
        "topic": "Energy",
        "question": "What does energy efficiency mean?",
        "options": [
            "Using less energy to provide the same service",
            "Using more energy for the same task",
            "Leaving devices on continuously",
            "Producing energy from waste only"
        ],
        "answer": 0,
        "explanation": "Efficiency reduces energy input while maintaining a useful output."
    },
    {
        "id": "lp-9-2",
        "topic": "Energy",
        "question": "Which lighting technology is generally more energy-efficient than incandescent bulbs?",
        "options": [
            "Open flames",
            "LED lighting",
            "Traditional incandescent bulbs",
            "Kerosene lamps"
        ],
        "answer": 1,
        "explanation": "LEDs produce light with less electricity and longer service life."
    },
    {
        "id": "lp-9-3",
        "topic": "Energy",
        "question": "What is a phantom load?",
        "options": [
            "Heat from the Sun",
            "Electricity generated by wind",
            "Electricity used by devices while they appear switched off or idle",
            "Energy stored in a water tank"
        ],
        "answer": 2,
        "explanation": "Some electronics draw standby power when plugged in."
    },
    {
        "id": "lp-9-4",
        "topic": "Energy",
        "question": "What does an energy audit identify?",
        "options": [
            "The number of trees in a park",
            "The amount of rainfall only",
            "The mineral content of soil",
            "Where and how energy is being used or wasted"
        ],
        "answer": 3,
        "explanation": "An energy audit examines consumption and opportunities for savings."
    },
    {
        "id": "lp-9-5",
        "topic": "Energy",
        "question": "Which building feature can reduce the need for artificial lighting?",
        "options": [
            "Well-designed daylighting",
            "Sealed dark windows",
            "Unnecessary curtains all day",
            "Blackout paint on windows"
        ],
        "answer": 0,
        "explanation": "Daylighting uses natural light to illuminate indoor spaces."
    },
    {
        "id": "lp-9-6",
        "topic": "Energy",
        "question": "What is peak electricity demand?",
        "options": [
            "The voltage of a single battery",
            "The highest level of electricity use during a period",
            "The lowest annual rainfall",
            "The total number of power plants"
        ],
        "answer": 1,
        "explanation": "Peak demand is the maximum load on the electricity system in a given period."
    },
    {
        "id": "lp-9-7",
        "topic": "Energy",
        "question": "Why does insulating a building help save energy?",
        "options": [
            "It makes lights brighter",
            "It creates electricity from walls",
            "It slows unwanted heat transfer",
            "It increases air leakage"
        ],
        "answer": 2,
        "explanation": "Insulation reduces heat flow and can lower heating or cooling needs."
    },
    {
        "id": "lp-9-8",
        "topic": "Energy",
        "question": "Which action reduces standby electricity use?",
        "options": [
            "Leaving chargers plugged in unnecessarily",
            "Keeping every device on standby",
            "Increasing screen brightness overnight",
            "Unplugging or switching off devices at the power strip"
        ],
        "answer": 3,
        "explanation": "Disconnecting devices can eliminate avoidable standby consumption."
    },
    {
        "id": "lp-9-9",
        "topic": "Energy",
        "question": "What unit is commonly used for household electrical energy consumption?",
        "options": [
            "Kilowatt-hour",
            "Kilometre",
            "Litre per second",
            "Decibel"
        ],
        "answer": 0,
        "explanation": "Electricity bills commonly report energy in kilowatt-hours (kWh)."
    },
    {
        "id": "lp-9-10",
        "topic": "Energy",
        "question": "What does a smart meter help households monitor?",
        "options": [
            "Daily ocean tides",
            "Electricity or gas consumption over time",
            "Wildlife migration routes",
            "Soil acidity only"
        ],
        "answer": 1,
        "explanation": "Smart meters record and communicate utility consumption data."
    },
    {
        "id": "lp-10-1",
        "topic": "Sustainability",
        "question": "What are the three commonly described pillars of sustainability?",
        "options": [
            "Solar, wind and coal",
            "Air, plastic and glass",
            "Past, present and future only",
            "Environmental, social and economic"
        ],
        "answer": 3,
        "explanation": "Sustainability considers environmental protection, social well-being and economic viability."
    },
    {
        "id": "lp-10-2",
        "topic": "Sustainability",
        "question": "What is a life-cycle assessment?",
        "options": [
            "Evaluating environmental impacts across a product's life stages",
            "Measuring only its shop price",
            "Counting only its packaging colour",
            "Checking only the factory's front door"
        ],
        "answer": 0,
        "explanation": "Life-cycle assessment considers impacts from raw materials through use and end of life."
    },
    {
        "id": "lp-10-3",
        "topic": "Sustainability",
        "question": "What is sustainable consumption?",
        "options": [
            "Ignoring product impacts",
            "Meeting needs while reducing resource use and environmental harm",
            "Buying the maximum amount of disposable goods",
            "Replacing usable products every day"
        ],
        "answer": 1,
        "explanation": "Sustainable consumption considers sufficiency, durability and responsible choices."
    },
    {
        "id": "lp-10-4",
        "topic": "Sustainability",
        "question": "What is a circular economy designed to do?",
        "options": [
            "Increase extraction without recovery",
            "Send all materials to landfill",
            "Keep products and materials in use and reduce waste",
            "Use resources once and discard them"
        ],
        "answer": 2,
        "explanation": "Circular systems emphasize durability, repair, reuse and material recovery."
    },
    {
        "id": "lp-10-5",
        "topic": "Sustainability",
        "question": "Which is an example of sustainable transport?",
        "options": [
            "Driving alone for every short trip",
            "Leaving a car idling",
            "Taking multiple unnecessary journeys",
            "Using public transport for a regular commute"
        ],
        "answer": 3,
        "explanation": "Public transport can reduce per-person energy use and emissions."
    },
    {
        "id": "lp-10-6",
        "topic": "Sustainability",
        "question": "What does intergenerational equity mean?",
        "options": [
            "Considering the needs and opportunities of future generations",
            "Using all resources today",
            "Giving resources only to one age group",
            "Ignoring long-term impacts"
        ],
        "answer": 0,
        "explanation": "Sustainability includes fairness between present and future generations."
    },
    {
        "id": "lp-10-7",
        "topic": "Sustainability",
        "question": "Why are durable products often more sustainable?",
        "options": [
            "They create more packaging by definition",
            "They can reduce replacement frequency and material demand",
            "They always require no resources",
            "They cannot be repaired"
        ],
        "answer": 1,
        "explanation": "Longer product life can reduce repeated manufacturing and disposal."
    },
    {
        "id": "lp-10-8",
        "topic": "Sustainability",
        "question": "What is greenwashing?",
        "options": [
            "Planting native trees",
            "Measuring energy use accurately",
            "Making misleading claims about environmental benefits",
            "Restoring a wetland"
        ],
        "answer": 2,
        "explanation": "Greenwashing exaggerates or misrepresents environmental performance."
    },
    {
        "id": "lp-10-9",
        "topic": "Sustainability",
        "question": "What is a sustainable procurement policy?",
        "options": [
            "Selecting only the cheapest item regardless of impact",
            "Buying products with no supplier information",
            "Ignoring durability and repair",
            "Choosing goods and services using environmental and social criteria"
        ],
        "answer": 3,
        "explanation": "Sustainable procurement considers whole-life impacts and responsible supply chains."
    },
    {
        "id": "lp-10-10",
        "topic": "Sustainability",
        "question": "What is the purpose of the Sustainable Development Goals?",
        "options": [
            "To provide shared global goals for people, planet and prosperity",
            "To promote unlimited resource extraction",
            "To replace all local laws",
            "To measure only company profits"
        ],
        "answer": 0,
        "explanation": "The SDGs are a set of 17 interconnected global goals adopted by UN member states."
    },
    {
        "id": "lp-11-1",
        "topic": "Wildlife",
        "question": "What is poaching?",
        "options": [
            "Restoring a natural habitat",
            "Planting native vegetation",
            "Illegally hunting, capturing or trading wildlife",
            "Monitoring animals for research"
        ],
        "answer": 2,
        "explanation": "Poaching is unlawful taking or trade of wild animals or their parts."
    },
    {
        "id": "lp-11-2",
        "topic": "Wildlife",
        "question": "Why do wildlife sanctuaries restrict certain human activities?",
        "options": [
            "To increase habitat destruction",
            "To encourage illegal hunting",
            "To remove all native plants",
            "To protect animals and their habitats"
        ],
        "answer": 3,
        "explanation": "Protected areas limit harmful disturbance and support conservation."
    },
    {
        "id": "lp-11-3",
        "topic": "Wildlife",
        "question": "What is human-wildlife conflict?",
        "options": [
            "Negative interactions between people and wild animals",
            "Animals interacting only with each other",
            "A weather event",
            "A type of tree disease"
        ],
        "answer": 0,
        "explanation": "Conflict can involve crop damage, livestock loss, injury or retaliatory harm."
    },
    {
        "id": "lp-11-4",
        "topic": "Wildlife",
        "question": "Why are wildlife population surveys conducted?",
        "options": [
            "To stop natural migration",
            "To estimate population size, distribution or trends",
            "To make every animal captive",
            "To remove all predators"
        ],
        "answer": 1,
        "explanation": "Monitoring helps conservationists assess status and plan action."
    },
    {
        "id": "lp-11-5",
        "topic": "Wildlife",
        "question": "What is bycatch?",
        "options": [
            "Planned planting of trees",
            "A wildlife photography method",
            "Unintended capture of non-target animals during fishing",
            "Fish raised in aquaculture ponds"
        ],
        "answer": 2,
        "explanation": "Bycatch can include turtles, seabirds, mammals and non-target fish."
    },
    {
        "id": "lp-11-6",
        "topic": "Wildlife",
        "question": "How can a road affect wildlife?",
        "options": [
            "It always creates safe corridors",
            "It removes all barriers to movement",
            "It guarantees more breeding sites",
            "It can fragment habitat and cause vehicle collisions"
        ],
        "answer": 3,
        "explanation": "Roads can create barriers, disturbance and mortality risks."
    },
    {
        "id": "lp-11-7",
        "topic": "Wildlife",
        "question": "What is an endangered species?",
        "options": [
            "A species facing a very high risk of extinction in the wild",
            "A species that is always abundant",
            "A species found only in gardens",
            "A species that cannot reproduce"
        ],
        "answer": 0,
        "explanation": "Endangered is a conservation status indicating a high extinction risk."
    },
    {
        "id": "lp-11-8",
        "topic": "Wildlife",
        "question": "Why should wild animals generally not be fed by visitors?",
        "options": [
            "It improves natural foraging skills",
            "Human food can harm them and change their behaviour",
            "It guarantees healthy diets",
            "It prevents disease transmission"
        ],
        "answer": 1,
        "explanation": "Feeding can cause dependency, poor nutrition and unsafe interactions."
    },
    {
        "id": "lp-11-9",
        "topic": "Wildlife",
        "question": "What is wildlife trafficking?",
        "options": [
            "Bird watching in a park",
            "Recording animal sounds",
            "Illegal trade in wild animals or their parts",
            "Legal habitat restoration"
        ],
        "answer": 2,
        "explanation": "Trafficking threatens species and can spread disease."
    },
    {
        "id": "lp-11-10",
        "topic": "Wildlife",
        "question": "What can reduce bird collisions with glass buildings?",
        "options": [
            "Adding brighter reflective glass",
            "Removing nearby vegetation everywhere",
            "Keeping lights on all night",
            "Using visible bird-safe glass patterns or treatments"
        ],
        "answer": 3,
        "explanation": "Visible patterns help birds recognize glass as a barrier."
    },
    {
        "id": "lp-12-1",
        "topic": "Plastic Pollution",
        "question": "What is a microplastic?",
        "options": [
            "A dissolved metal ion",
            "A plastic particle smaller than 5 millimetres",
            "A plastic item larger than a car",
            "A naturally occurring grain of sand"
        ],
        "answer": 1,
        "explanation": "Microplastics are commonly defined as plastic particles under 5 mm."
    },
    {
        "id": "lp-12-2",
        "topic": "Plastic Pollution",
        "question": "Why can single-use plastic bags be harmful to wildlife?",
        "options": [
            "They quickly become clean drinking water",
            "They always biodegrade in days",
            "Animals may become entangled in or ingest them",
            "They provide natural nutrition"
        ],
        "answer": 2,
        "explanation": "Plastic bags can persist and cause injury or blockage when ingested."
    },
    {
        "id": "lp-12-3",
        "topic": "Plastic Pollution",
        "question": "What is a good first step to reduce plastic waste?",
        "options": [
            "Burn plastic at home",
            "Use more disposable packaging",
            "Drop wrappers outdoors",
            "Avoid unnecessary single-use plastic items"
        ],
        "answer": 3,
        "explanation": "Avoidance reduces plastic entering the waste stream."
    },
    {
        "id": "lp-12-4",
        "topic": "Plastic Pollution",
        "question": "What does biodegradable plastic mean?",
        "options": [
            "Plastic designed to be broken down by microorganisms under specified conditions",
            "Plastic that disappears instantly anywhere",
            "Plastic made only from metal",
            "Plastic that cannot change"
        ],
        "answer": 0,
        "explanation": "Biodegradation depends on material and environmental conditions; not all products degrade in nature."
    },
    {
        "id": "lp-12-5",
        "topic": "Plastic Pollution",
        "question": "Why is litter near storm drains a concern?",
        "options": [
            "It increases drinking water supply",
            "It can be carried into rivers and oceans",
            "It turns into clean soil immediately",
            "It blocks sunlight from the Moon"
        ],
        "answer": 1,
        "explanation": "Stormwater systems can transport litter directly to waterways."
    },
    {
        "id": "lp-12-6",
        "topic": "Plastic Pollution",
        "question": "What is a refill system intended to reduce?",
        "options": [
            "The use of durable containers",
            "The need for cleaning",
            "Repeated disposable packaging",
            "Access to drinking water"
        ],
        "answer": 2,
        "explanation": "Refill models allow containers to be used repeatedly."
    },
    {
        "id": "lp-12-7",
        "topic": "Plastic Pollution",
        "question": "Why are plastic additives a concern?",
        "options": [
            "All additives are nutrients",
            "They make plastic edible",
            "They always remove pollution",
            "Some may leach or create hazards during use or disposal"
        ],
        "answer": 3,
        "explanation": "Certain additives can pose environmental or health risks depending on chemistry and exposure."
    },
    {
        "id": "lp-12-8",
        "topic": "Plastic Pollution",
        "question": "What is ocean plastic gyre accumulation?",
        "options": [
            "Floating debris gathering in circulating ocean currents",
            "Plastic being created by coral reefs",
            "A deep-sea volcano producing bottles",
            "A process that turns plastic into plankton"
        ],
        "answer": 0,
        "explanation": "Ocean currents can concentrate floating debris in large convergence zones."
    },
    {
        "id": "lp-12-9",
        "topic": "Plastic Pollution",
        "question": "Which action helps prevent plastic pellet pollution?",
        "options": [
            "Sweeping pellets into road gutters",
            "Keeping industrial resin pellets contained during handling",
            "Washing pellets into drains",
            "Storing pellets uncovered near rivers"
        ],
        "answer": 1,
        "explanation": "Containment and spill controls prevent pellets entering waterways."
    },
    {
        "id": "lp-12-10",
        "topic": "Plastic Pollution",
        "question": "Why is reusable packaging useful?",
        "options": [
            "It always weighs nothing",
            "It eliminates the need for washing",
            "It can replace many disposable packages over repeated uses",
            "It must be discarded after one use"
        ],
        "answer": 2,
        "explanation": "Repeated use can reduce single-use packaging when systems are designed well."
    }
];

// ============================================================
// QUIZ
// ============================================================

function startQuiz() {
    state.quizMode = "general";
    state.personalizedPracticeTopic = null;
    state.activeQuizQuestions = quizQuestions;
    state.quizQuestionIndex = 0;
    state.quizScore = 0;
    state.quizAnswered = false;
    state.quizTopicResults = {};
    renderQuiz();
}

function startPersonalizedPractice(topic) {
    const topicQuestions = personalizedQuestionBank.filter(q => q.topic === topic);
    if (!topicQuestions.length) {
        showToast("No practice questions are available for this topic yet.", "fa-circle-exclamation");
        return;
    }
    state.quizMode = "personalized";
    state.personalizedPracticeTopic = topic;
    // Shuffle the topic bank and serve up to 10 fresh questions in a different order.
    state.activeQuizQuestions = [...topicQuestions].sort(() => Math.random() - 0.5).slice(0, 10);
    state.quizQuestionIndex = 0;
    state.quizScore = 0;
    state.quizAnswered = false;
    state.quizTopicResults = {};
    renderQuiz();
}

function renderQuiz() {
    const questions = state.activeQuizQuestions?.length ? state.activeQuizQuestions : quizQuestions;
    const index = state.quizQuestionIndex;

    if (index >= questions.length) {
        finishQuiz();
        return;
    }

    const question = questions[index];

    content.innerHTML = `
        <div class="quiz-container fade-in">

            <div class="welcome-card">

                <div class="welcome-content">

                    <h1>
                        ${state.quizMode === "personalized" ? "Personalized Practice" : "Eco Knowledge Quiz"}
                        <span>🧠</span>
                    </h1>

                    <p>
                        ${state.quizMode === "personalized" ? `Strengthen your understanding of ${escapeHTML(state.personalizedPracticeTopic)}.` : "Test your environmental knowledge and earn points."}
                    </p>

                </div>

            </div>

            <div class="card">

                <div class="flex-between">

                    <span class="badge badge-green">
                        Question ${index + 1} / ${questions.length}
                    </span>

                    <span class="badge badge-blue">
                        Score: ${state.quizScore}
                    </span>

                </div>

                <div class="progress-container mt-20">

                    <div class="progress-bar"
                        style="width:${((index + 1) / quizQuestions.length) * 100}%">

                    </div>

                </div>

                <h2 class="quiz-question">
                    ${escapeHTML(question.question)}
                </h2>

                <div class="quiz-options">

                    ${question.options.map((option, optionIndex) => `
                        <button class="quiz-option"
                            onclick="answerQuiz(${optionIndex})">

                            <div class="option-letter">
                                ${String.fromCharCode(65 + optionIndex)}
                            </div>

                            <span>
                                ${escapeHTML(option)}
                            </span>

                        </button>
                    `).join("")}

                </div>

                <div id="quizFeedback"></div>

                <button class="btn btn-primary btn-full mt-20 hidden"
                    id="nextQuizButton"
                    onclick="nextQuizQuestion()">

                    Next Question
                    <i class="fa-solid fa-arrow-right"></i>

                </button>

            </div>

        </div>
    `;
}

function answerQuiz(selectedIndex) {
    if (state.quizAnswered) return;

    state.quizAnswered = true;

    const question = (state.activeQuizQuestions?.length ? state.activeQuizQuestions : quizQuestions)[state.quizQuestionIndex];

    const options = document.querySelectorAll(".quiz-option");

    options.forEach((option, index) => {
        option.disabled = true;

        if (index === question.answer) {
            option.classList.add("correct");
        }

        if (index === selectedIndex && index !== question.answer) {
            option.classList.add("wrong");
        }
    });

    const isCorrect = selectedIndex === question.answer;

    const topicName = question.topic || "General Environment";
    if (!state.quizTopicResults[topicName]) {
        state.quizTopicResults[topicName] = { correct: 0, total: 0 };
    }
    state.quizTopicResults[topicName].total += 1;
    if (isCorrect) state.quizTopicResults[topicName].correct += 1;

    if (isCorrect) {
        state.quizScore += 10;
    }

    const feedback = document.getElementById("quizFeedback");

    feedback.innerHTML = `
        <div class="card mt-20">

            <h3 class="${isCorrect ? "text-green" : "text-secondary"}">

                ${isCorrect ? "Correct Answer! 🌱" : "Not quite!"}

            </h3>

            <p class="text-secondary mt-10">
                ${escapeHTML(question.explanation)}
            </p>

        </div>
    `;

    document.getElementById("nextQuizButton")
        .classList.remove("hidden");
}

function nextQuizQuestion() {
    state.quizQuestionIndex++;
    state.quizAnswered = false;

    renderQuiz();
}

async function finishQuiz() {
    const reward = state.quizScore;

    // Persist quiz performance so the learning path survives future logins.
    try {
        const token = localStorage.getItem("ecoquestToken");
        if (token && String(state.currentUser.role || "").toLowerCase() === "student") {
            const response = await fetch("https://ecoquest-lyvg.onrender.com/api/learning/quiz-attempts", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    score: state.quizScore,
                    maxScore: (state.activeQuizQuestions?.length || quizQuestions.length) * 10,
                    totalQuestions: (state.activeQuizQuestions?.length || quizQuestions.length),
                    topicResults: state.quizTopicResults
                })
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.message || "Quiz result could not be saved.");
        }
    } catch (error) {
        console.error("Quiz result save error:", error);
        showToast("Quiz finished, but your learning record could not be saved.", "fa-circle-exclamation");
    }

    state.points += reward;

    content.innerHTML = `
        <div class="fade-in">

            <div class="card text-center">

                <div style="font-size:80px;margin-bottom:20px;">
                    🏆
                </div>

                <h1>
                    Quiz Completed!
                </h1>

                <p class="text-secondary mt-20">
                    Great job testing your environmental knowledge.
                </p>

                <div class="grid grid-3 mt-30">

                    <div class="card">

                        <h1 class="text-green">
                            ${state.quizScore}
                        </h1>

                        <p class="text-secondary mt-10">
                            Score
                        </p>

                    </div>

                    <div class="card">

                        <h1 class="text-green">
                            ${state.quizScore / 10}
                        </h1>

                        <p class="text-secondary mt-10">
                            Correct Answers
                        </p>

                    </div>

                    <div class="card">

                        <h1 class="text-green">
                            +${reward}
                        </h1>

                        <p class="text-secondary mt-10">
                            Green Points
                        </p>

                    </div>

                </div>

                <button class="btn btn-primary mt-30"
                    onclick="${state.quizMode === "personalized" ? `startPersonalizedPractice('${escapeHTML(state.personalizedPracticeTopic || "")}')` : "startQuiz()"}">
                    <i class="fa-solid fa-rotate"></i>
                    ${state.quizMode === "personalized" ? "Practice This Topic Again" : "Try Again"}
                </button>

                ${state.quizMode === "personalized" ? `<button class="btn btn-secondary mt-20" onclick="navigateTo('learning')">Back to My Learning Path</button>` : ""}

                <button class="btn btn-secondary mt-20"
                    onclick="navigateTo('dashboard')">

                    Back to Dashboard

                </button>

            </div>

        </div>
    `;
}


// ============================================================
// PERSONALIZED ECO LEARNING PATH
// Recommendations are generated from saved quiz topic accuracy.
// ============================================================

async function renderLearningPath() {
    content.innerHTML = `
        <div class="fade-in">
            <button class="btn btn-secondary mb-20" onclick="navigateTo('dashboard')">
                <i class="fa-solid fa-arrow-left"></i> Back to Dashboard
            </button>
            <section class="welcome-card">
                <div class="welcome-content">
                    <h1>🧠 Your Eco Learning Path</h1>
                    <p>Build stronger environmental knowledge. Your recommendations update as you complete quizzes.</p>
                </div>
                <div class="welcome-earth float"><div class="earth-glow"></div><div class="earth-orbit"></div><div class="earth"></div></div>
            </section>
            <div id="learningSummary" class="card">
                <div class="empty-state"><div class="empty-state-icon">🌱</div><h3>Building your learning path...</h3><p>Reviewing your quiz performance.</p></div>
            </div>
        </div>
    `;

    const token = localStorage.getItem("ecoquestToken");
    if (!token) {
        document.getElementById("learningSummary").innerHTML =
            '<p class="text-secondary">Please log in to view your learning path.</p>';
        return;
    }

    try {
        const response = await fetch("https://ecoquest-lyvg.onrender.com/api/learning/summary", {
            headers: { "Authorization": `Bearer ${token}` }
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Unable to load learning path.");

        const target = document.getElementById("learningSummary");
        if (!target) return;

        if (!result.attempts || result.attempts === 0) {
            target.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📘</div>
                    <h2>Let's discover your strengths!</h2>
                    <p>Complete the Eco Quiz first. We'll use your answers to identify topics you can improve.</p>
                    <button class="btn btn-primary mt-20" onclick="navigateTo('quiz');startQuiz();">Start Eco Quiz</button>
                </div>`;
            return;
        }

        const topicRows = result.topics || [];
        const weakTopics = topicRows.filter(t => Number(t.accuracy) < 70)
            .sort((a, b) => Number(a.accuracy) - Number(b.accuracy));
        const strongTopics = topicRows.filter(t => Number(t.accuracy) >= 70)
            .sort((a, b) => Number(b.accuracy) - Number(a.accuracy));
        const recommendations = weakTopics.length
            ? weakTopics.slice(0, 3)
            : topicRows.slice(0, 3);

        const learningTips = {
            "Climate Change": "Study greenhouse gases, climate impacts and practical mitigation actions.",
            "Waste Management": "Revise waste segregation, composting and the waste hierarchy.",
            "Water Conservation": "Explore water footprints, rainwater harvesting and efficient water use.",
            "Renewable Energy": "Compare solar, wind, hydro and fossil-fuel energy systems.",
            "Biodiversity": "Learn about ecosystems, species diversity and habitat conservation.",
            "Pollution": "Review air, water and soil pollution sources and prevention.",
            "Forests": "Explore deforestation, forest ecosystems and restoration.",
            "Recycling": "Practice material sorting and understand recycling symbols and processes.",
            "Energy": "Learn about energy efficiency and reducing standby power.",
            "Sustainability": "Review sustainable development and responsible resource use.",
            "Wildlife": "Study habitat loss, conservation and human-wildlife coexistence.",
            "Plastic Pollution": "Learn about single-use plastics, alternatives and plastic waste pathways."
        };

        target.innerHTML = `
            <div class="grid grid-3 mb-30">
                <div class="card stat-card"><div class="stat-value">${result.attempts}</div><div class="stat-label">Quiz Attempts</div></div>
                <div class="card stat-card"><div class="stat-value">${Number(result.overallAccuracy || 0).toFixed(0)}%</div><div class="stat-label">Overall Accuracy</div></div>
                <div class="card stat-card"><div class="stat-value">${topicRows.length}</div><div class="stat-label">Topics Practiced</div></div>
            </div>
            <div class="card mb-30">
                <div class="section-header"><div><h2>🎯 Recommended Focus Areas</h2><p>Topics where a little extra practice can help</p></div></div>
                ${recommendations.length ? recommendations.map(t => `
                    <div class="mb-20">
                        <div class="flex-between"><strong>${escapeHTML(t.topic)}</strong><span class="badge ${Number(t.accuracy) < 50 ? 'badge-red' : 'badge-blue'}">${Number(t.accuracy).toFixed(0)}% accuracy</span></div>
                        <div class="progress-container mt-10"><div class="progress-bar" style="width:${Math.max(2,Math.min(100,Number(t.accuracy)))}%"></div></div>
                        <p class="text-secondary mt-10">${escapeHTML(learningTips[t.topic] || `Review the core concepts of ${t.topic} and try another quiz.`)}</p>
                        <button class="btn btn-secondary mt-10" onclick="startPersonalizedPractice('${escapeHTML(t.topic)}')">Practice ${escapeHTML(t.topic)} <i class="fa-solid fa-arrow-right"></i></button>
                    </div>`).join("") : '<p class="text-secondary">No topic data yet. Complete another quiz to receive recommendations.</p>'}
            </div>
            <div class="card mt-20">
                <h2>🎯 Practice by Topic</h2>
                <p class="text-secondary mt-10">Each topic has its own separate set of 10 practice questions, different from the general Quiz Zone.</p>
                <div class="grid grid-3 mt-20">
                    ${[...new Set(personalizedQuestionBank.map(q => q.topic))].map(topic => `<button class="btn btn-secondary" onclick="startPersonalizedPractice('${escapeHTML(topic)}')">${escapeHTML(topic)} <i class="fa-solid fa-arrow-right"></i></button>`).join("")}
                </div>
            </div>
            <div class="grid grid-2">
                <div class="card">
                    <h2>📚 Your Learning Roadmap</h2>
                    <ol style="padding-left:20px;line-height:2.1;">
                        ${recommendations.map((t,i) => `<li><strong>Week ${i+1}: ${escapeHTML(t.topic)}</strong><br><span class="text-secondary">${escapeHTML(learningTips[t.topic] || "Review key concepts and examples.")}</span></li>`).join("")}
                        <li><strong>Final step: Retake the Eco Quiz</strong><br><span class="text-secondary">Check whether your understanding has improved.</span></li>
                    </ol>
                    <button class="btn btn-primary btn-full mt-20" onclick="navigateTo('quiz');startQuiz();">Practice Again</button>
                </div>
                <div class="card">
                    <h2>🌟 Topics You're Doing Well In</h2>
                    ${strongTopics.length ? strongTopics.map(t => `<div class="flex-between mb-20"><span>${escapeHTML(t.topic)}</span><strong class="text-green">${Number(t.accuracy).toFixed(0)}%</strong></div>`).join("") : '<p class="text-secondary mt-20">Keep practicing. Your strengths will appear here as your quiz history grows.</p>'}
                    <p class="text-secondary mt-20">Recommendations are based on your saved quiz answers, not just your latest score.</p>
                </div>
            </div>`;
    } catch (error) {
        console.error("Learning path error:", error);
        const target = document.getElementById("learningSummary");
        if (target) target.innerHTML = `<p class="text-secondary">${escapeHTML(error.message)} Please check that the backend is running.</p>`;
    }
}

// ============================================================
// ECO ACTION CHALLENGES
// Personal progress is saved in this browser using localStorage.
// This is not a shared college-wide campaign feed.
// ============================================================

const ecoChallengeCatalog = [
    { id: "water-week", title: "Water Wise Week", category: "Water Conservation", icon: "💧", description: "Build simple habits that reduce unnecessary water use.", target: 5, unit: "water-saving actions", actions: ["Turn off the tap while brushing", "Use a bucket instead of a long shower", "Check and report a leaking tap", "Reuse suitable water for plants", "Run the washing machine only with a full load"] },
    { id: "plastic-free", title: "Plastic-Lite Challenge", category: "Plastic Pollution", icon: "♻️", description: "Reduce single-use plastic in your everyday routine.", target: 5, unit: "plastic-free choices", actions: ["Carry a reusable water bottle", "Bring a cloth shopping bag", "Refuse a single-use straw", "Choose reusable food containers", "Avoid one unnecessary plastic package"] },
    { id: "green-commute", title: "Greener Commute", category: "Climate Change", icon: "🚲", description: "Choose lower-impact travel whenever it is practical and safe.", target: 3, unit: "greener journeys", actions: ["Walk for a short nearby trip", "Use public transport for one journey", "Share a ride where practical"] },
    { id: "energy-smart", title: "Switch It Off", category: "Energy", icon: "🔌", description: "Notice and reduce avoidable electricity use.", target: 5, unit: "energy-saving actions", actions: ["Switch off unused lights", "Unplug an idle charger", "Use daylight instead of lights", "Enable power-saving mode", "Turn off devices when not in use"] },
    { id: "biodiversity-care", title: "Biodiversity Buddy", category: "Biodiversity", icon: "🌿", description: "Take small steps that support local plants and wildlife.", target: 3, unit: "nature-friendly actions", actions: ["Plant a suitable native plant", "Observe birds without disturbing them", "Avoid littering in a green space"] },
    { id: "waste-sort", title: "Sort It Right", category: "Waste Management", icon: "🗑️", description: "Improve waste separation and responsible disposal.", target: 4, unit: "correct sorting actions", actions: ["Separate dry and wet waste", "Compost suitable food scraps", "Rinse and sort recyclable packaging", "Dispose of e-waste through an authorised collection point"] }
];

function getEcoChallengeProgress() {
    try {
        const saved = JSON.parse(localStorage.getItem("ecoquestChallengeProgress") || "{}");
        return saved && typeof saved === "object" ? saved : {};
    } catch (error) {
        console.warn("Could not read EcoQuest challenge progress:", error);
        return {};
    }
}

function saveEcoChallengeProgress(progress) {
    localStorage.setItem("ecoquestChallengeProgress", JSON.stringify(progress));
}

function renderEcoChallenges() {
    const progress = getEcoChallengeProgress();
    const joinedCount = ecoChallengeCatalog.filter(c => progress[c.id]?.joined).length;
    const completedCount = ecoChallengeCatalog.filter(c => (progress[c.id]?.done || 0) >= c.target).length;

    content.innerHTML = `
        <div class="fade-in">
            <button class="btn btn-secondary mb-20" onclick="navigateTo('dashboard')"><i class="fa-solid fa-arrow-left"></i> Back to Dashboard</button>
            <section class="welcome-card">
                <div class="welcome-content">
                    <h1>🌱 Eco Action Challenges</h1>
                    <p>Choose a practical environmental challenge, take small actions and track your progress.</p>
                </div>
                <div class="welcome-earth float"><div class="earth-glow"></div><div class="earth-orbit"></div><div class="earth"></div></div>
            </section>
            <div class="grid grid-3 mb-30">
                <div class="card stat-card"><div class="stat-value">${joinedCount}</div><div class="stat-label">Challenges Joined</div></div>
                <div class="card stat-card"><div class="stat-value">${completedCount}</div><div class="stat-label">Challenges Completed</div></div>
                <div class="card stat-card"><div class="stat-value">${ecoChallengeCatalog.length}</div><div class="stat-label">Available Challenges</div></div>
            </div>
            <div class="card mb-20"><h2>🌍 Make a small change today</h2><p class="text-secondary mt-10">Join a challenge and record each action as you complete it. Choose actions that are safe and practical for your situation.</p><p class="text-secondary mt-10" style="font-size:13px;">Your challenge progress is saved in this browser on this device. It is not yet synchronised across accounts or colleges.</p></div>
            <div class="grid grid-2">
                ${ecoChallengeCatalog.map(challenge => {
                    const item = progress[challenge.id] || { joined: false, done: 0, completedActions: [] };
                    const done = Math.min(challenge.target, Number(item.done) || 0);
                    const percent = Math.round(done / challenge.target * 100);
                    const joined = !!item.joined;
                    const complete = done >= challenge.target;
                    return `
                        <article class="card" style="border:1px solid rgba(34,197,94,.25);">
                            <div style="display:flex;align-items:flex-start;gap:14px;">
                                <div style="font-size:34px;">${challenge.icon}</div>
                                <div style="flex:1;min-width:0;">
                                    <span class="badge badge-green">${escapeHTML(challenge.category)}</span>
                                    <h3 style="margin:10px 0 6px;">${escapeHTML(challenge.title)}</h3>
                                    <p class="text-secondary">${escapeHTML(challenge.description)}</p>
                                </div>
                            </div>
                            <div class="flex-between mt-20"><strong>${done}/${challenge.target} ${escapeHTML(challenge.unit)}</strong><span class="text-green">${percent}%</span></div>
                            <div class="progress-container mt-10"><div class="progress-bar" style="width:${percent}%"></div></div>
                            ${joined ? `
                                <div class="mt-20"><strong>Action checklist</strong>
                                    ${challenge.actions.map((action, index) => {
                                        const checked = (item.completedActions || []).includes(index);
                                        return `<label style="display:flex;gap:10px;align-items:flex-start;margin-top:12px;cursor:pointer;"><input type="checkbox" ${checked ? "checked" : ""} ${complete ? "disabled" : ""} onchange="toggleEcoChallengeAction('${challenge.id}',${index},this.checked)" style="margin-top:4px;accent-color:#22c55e;"><span class="${checked ? "text-secondary" : ""}">${escapeHTML(action)}</span></label>`;
                                    }).join("")}
                                </div>
                                ${complete ? '<div class="badge badge-green mt-20">✓ Challenge completed — great work!</div>' : '<p class="text-secondary mt-15" style="font-size:13px;">Tick an action after you have completed it in real life.</p>'}
                            ` : `<button class="btn btn-primary btn-full mt-20" onclick="joinEcoChallenge('${challenge.id}')">Join Challenge <i class="fa-solid fa-arrow-right"></i></button>`}
                        </article>`;
                }).join("")}
            </div>
        </div>`;
}

function joinEcoChallenge(challengeId) {
    const challenge = ecoChallengeCatalog.find(item => item.id === challengeId);
    if (!challenge) return;
    const progress = getEcoChallengeProgress();
    progress[challengeId] = progress[challengeId] || { joined: true, done: 0, completedActions: [] };
    progress[challengeId].joined = true;
    saveEcoChallengeProgress(progress);
    renderEcoChallenges();
    showToast(`You joined ${challenge.title}!`);
}

function toggleEcoChallengeAction(challengeId, actionIndex, checked) {
    const challenge = ecoChallengeCatalog.find(item => item.id === challengeId);
    if (!challenge || !challenge.actions[actionIndex]) return;
    const progress = getEcoChallengeProgress();
    const item = progress[challengeId];
    if (!item || !item.joined) return;
    const actions = new Set(item.completedActions || []);
    if (checked) actions.add(actionIndex); else actions.delete(actionIndex);
    item.completedActions = [...actions];
    item.done = item.completedActions.length;
    saveEcoChallengeProgress(progress);
    renderEcoChallenges();
    if (item.done >= challenge.target) showToast(`Challenge completed: ${challenge.title}!`);
}


// ============================================================
// COMMUNITY ECO CAMPAIGNS
// Prototype storage: this version is local to the current browser.
// ============================================================
const defaultEcoCampaigns = [
    {id:"tree-campus",title:"Green Campus Tree Drive",category:"Tree Planting",description:"Help increase green cover around the campus by planting and caring for saplings.",goal:50,unit:"saplings",date:"Open campaign",organizer:"EcoQuest Community",participants:8},
    {id:"clean-campus",title:"Clean Campus Weekend",category:"Clean-up",description:"Work together to clean shared campus spaces and sort collected waste responsibly.",goal:30,unit:"volunteers",date:"Open campaign",organizer:"EcoQuest Community",participants:14},
    {id:"plastic-free",title:"Plastic-Free Campus Week",category:"Waste Reduction",description:"Encourage reusable bottles, lunch boxes and bags throughout the week.",goal:100,unit:"plastic-free actions",date:"Open campaign",organizer:"EcoQuest Community",participants:21}
];
function getCommunityCampaigns(){
    try { const saved=JSON.parse(localStorage.getItem("ecoquestCommunityCampaigns")||"null"); return Array.isArray(saved)&&saved.length?saved:defaultEcoCampaigns; }
    catch(e){ return defaultEcoCampaigns; }
}
function saveCommunityCampaigns(items){ localStorage.setItem("ecoquestCommunityCampaigns",JSON.stringify(items)); }
function getCampaignJoins(){ try{return JSON.parse(localStorage.getItem("ecoquestCampaignJoins")||"{}");}catch(e){return{};} }
function renderCommunityCampaigns(){
    const campaigns=getCommunityCampaigns(), joins=getCampaignJoins();
    const joined=campaigns.filter(c=>joins[c.id]?.joined).length;
    const canCreate=["teacher","staff","college_admin","super_admin","admin"].includes(String(state.currentUser.role||"").toLowerCase());
    content.innerHTML=`<div class="fade-in">
      <button class="btn btn-secondary mb-20" onclick="navigateTo('dashboard')"><i class="fa-solid fa-arrow-left"></i> Back to Dashboard</button>
      <section class="welcome-card"><div class="welcome-content"><h1>🤝 Community Eco Campaigns</h1><p>Small actions become bigger when our campus works together. Join a campaign and contribute to a greener community.</p></div><div class="welcome-earth float"><div class="earth-glow"></div><div class="earth-orbit"></div><div class="earth"></div></div></section>
      <div class="grid grid-3 mb-30"><div class="card stat-card"><div class="stat-value">${campaigns.length}</div><div class="stat-label">Campaigns</div></div><div class="card stat-card"><div class="stat-value">${joined}</div><div class="stat-label">Joined by you</div></div><div class="card stat-card"><div class="stat-value">${campaigns.reduce((n,c)=>n+(Number(c.participants)||0),0)}</div><div class="stat-label">Sample participants</div></div></div>
      ${canCreate?`<div class="card mb-20"><h2>＋ Create a campaign</h2><p class="text-secondary mt-10">Create a local campaign draft for demonstration.</p><div class="grid grid-2 mt-15"><input id="campaignTitle" class="form-control" placeholder="Campaign title"><input id="campaignCategory" class="form-control" placeholder="Category (e.g. Tree planting)"><input id="campaignGoal" class="form-control" type="number" min="1" placeholder="Target number"><input id="campaignUnit" class="form-control" placeholder="Target unit (e.g. trees)"></div><textarea id="campaignDescription" class="form-control mt-15" rows="3" placeholder="Describe the campaign"></textarea><button class="btn btn-primary mt-15" onclick="createCommunityCampaign()">Create Campaign</button></div>`:""}
      <div class="section-header"><div><h2>Active campaigns 🌱</h2><p>Choose a campaign and be part of the change.</p></div></div>
      <div class="grid grid-2">${campaigns.map(c=>{const j=joins[c.id]||{};return `<article class="card"><span class="badge badge-green">${escapeHTML(c.category||"Community")}</span><h3 class="mt-10">${escapeHTML(c.title)}</h3><p class="text-secondary mt-10">${escapeHTML(c.description||"")}</p><div class="flex-between mt-20"><span class="text-secondary">Organised by ${escapeHTML(c.organizer||"EcoQuest")}</span><strong>${Number(c.participants)||0} joined</strong></div><div class="flex-between mt-15"><span class="text-secondary">Community target</span><strong>${Number(c.goal)||0} ${escapeHTML(c.unit||"actions")}</strong></div>${j.joined?`<div class="badge badge-green mt-15">✓ You joined this campaign</div><button class="btn btn-secondary btn-full mt-15" onclick="leaveCommunityCampaign('${c.id}')">Leave Campaign</button>`:`<button class="btn btn-primary btn-full mt-15" onclick="joinCommunityCampaign('${c.id}')">Join Campaign <i class="fa-solid fa-arrow-right"></i></button>`}</article>`}).join("")}</div>
      <p class="text-secondary mt-20" style="font-size:13px;">Prototype note: campaign creation and participation are saved in this browser only. Participant counts are demonstration data, not live college-wide totals. Shared accounts, approvals and verified impact require backend/database integration.</p>
    </div>`;
}
function createCommunityCampaign(){
 const title=document.getElementById("campaignTitle")?.value.trim(),category=document.getElementById("campaignCategory")?.value.trim(),goal=Number(document.getElementById("campaignGoal")?.value),unit=document.getElementById("campaignUnit")?.value.trim(),description=document.getElementById("campaignDescription")?.value.trim();
 if(!title||!category||!goal||goal<1||!unit||!description){showToast("Please fill all campaign fields.");return;}
 const items=getCommunityCampaigns();items.unshift({id:"campaign-"+Date.now(),title,category,goal,unit,description,organizer:state.currentUser.name||"EcoQuest Staff",participants:0});saveCommunityCampaigns(items);renderCommunityCampaigns();showToast("Campaign created!");
}
function joinCommunityCampaign(id){const joins=getCampaignJoins();joins[id]={joined:true};localStorage.setItem("ecoquestCampaignJoins",JSON.stringify(joins));renderCommunityCampaigns();showToast("You joined the campaign!");}
function leaveCommunityCampaign(id){const joins=getCampaignJoins();delete joins[id];localStorage.setItem("ecoquestCampaignJoins",JSON.stringify(joins));renderCommunityCampaigns();showToast("You left the campaign.");}

// ============================================================
// PERSONAL ECO IMPACT REPORT
// Reports recorded EcoQuest activity; it does not claim verified CO2 savings.
// ============================================================
function renderEcoImpactReport() {
    const completedMissions = Array.isArray(state.completedMissions) ? state.completedMissions.length : Number(state.missionsCompleted || 0);
    const points = Number(state.points || 0);
    let challengeProgress = {};
    try { challengeProgress = getEcoChallengeProgress(); } catch (e) {}
    const challengeJoined = ecoChallengeCatalog.filter(c => challengeProgress[c.id]?.joined).length;
    const challengeCompleted = ecoChallengeCatalog.filter(c => (Number(challengeProgress[c.id]?.done) || 0) >= c.target).length;
    const joins = getCampaignJoins();
    const campaignsJoined = Object.values(joins).filter(x => x && x.joined).length;
    const actionCount = ecoChallengeCatalog.reduce((sum, c) => sum + Math.min(c.target, Number(challengeProgress[c.id]?.done) || 0), 0);
    const name = state.currentUser?.name || "EcoQuest Learner";
    content.innerHTML = `
      <div class="fade-in">
        <button class="btn btn-secondary mb-20" onclick="navigateTo('dashboard')"><i class="fa-solid fa-arrow-left"></i> Back to Dashboard</button>
        <section class="welcome-card"><div class="welcome-content"><span class="badge badge-green">PERSONAL PROGRESS</span><h1>📊 My Eco Impact Report</h1><p>Hey ${escapeHTML(name)}, here's a snapshot of the positive actions you've recorded in EcoQuest.</p></div><div class="welcome-earth float"><div class="earth-glow"></div><div class="earth-orbit"></div><div class="earth"></div></div></section>
        <div class="grid grid-2 mb-20">
          <div class="card stat-card"><div class="stat-value">${completedMissions}</div><div class="stat-label">Missions Completed</div></div>
          <div class="card stat-card"><div class="stat-value">${points}</div><div class="stat-label">Eco Points Earned</div></div>
          <div class="card stat-card"><div class="stat-value">${actionCount}</div><div class="stat-label">Challenge Actions Recorded</div></div>
          <div class="card stat-card"><div class="stat-value">${campaignsJoined}</div><div class="stat-label">Community Campaigns Joined</div></div>
        </div>
        <div class="card mb-20"><h2>🌱 Your action challenge progress</h2><p class="text-secondary mt-10">${challengeJoined} challenges joined · ${challengeCompleted} challenges completed</p><div class="progress-container mt-15"><div class="progress-bar" style="width:${challengeJoined ? Math.round(challengeCompleted / challengeJoined * 100) : 0}%"></div></div><p class="text-secondary mt-10" style="font-size:13px;">Progress is based on actions you have checked off in this browser.</p></div>
        <div class="card mb-20"><h2>🌍 Keep growing your impact</h2><p class="text-secondary mt-10">Complete another mission, practise a sustainability topic or join an action challenge to build your EcoQuest record.</p><div class="flex gap-10 mt-20" style="flex-wrap:wrap;"><button class="btn btn-primary" onclick="navigateTo('missions')">Explore Missions</button><button class="btn btn-secondary" onclick="navigateTo('challenges')">Continue Challenges</button><button class="btn btn-secondary" onclick="navigateTo('campaigns')">View Campaigns</button></div></div>
        <p class="text-secondary" style="font-size:12px;">Transparency note: These are activity records from your current EcoQuest account/browser. They are not independently verified environmental measurements. No CO₂ reduction or resource savings are calculated from these counts.</p>
      </div>`;
}

// ============================================================
// ECO ACHIEVEMENT CERTIFICATE
// Printable recognition based on the student's current EcoQuest progress.
// ============================================================

function renderCertificatePage() {
    const completed = Array.isArray(state.completedMissions) ? state.completedMissions.length : Number(state.missionsCompleted || 0);
    const points = Number(state.points || 0);
    const name = state.currentUser?.name || "EcoQuest Learner";
    const eligible = completed > 0 || points > 0;

    content.innerHTML = `
        <div class="fade-in">
            <button class="btn btn-secondary mb-20" onclick="navigateTo('dashboard')">
                <i class="fa-solid fa-arrow-left"></i> Back to Dashboard
            </button>
            <section class="welcome-card">
                <div class="welcome-content">
                    <h1>🏅 Eco Achievement Certificate</h1>
                    <p>Recognize your learning, participation and positive environmental actions.</p>
                </div>
                <div class="welcome-earth float"><div class="earth-glow"></div><div class="earth-orbit"></div><div class="earth"></div></div>
            </section>
            <div class="card mb-30">
                <div class="grid grid-3">
                    <div class="stat-card"><div class="stat-value">${completed}</div><div class="stat-label">Missions Completed</div></div>
                    <div class="stat-card"><div class="stat-value">${points}</div><div class="stat-label">Eco Points</div></div>
                    <div class="stat-card"><div class="stat-value">${escapeHTML(state.currentUser?.role || "Student")}</div><div class="stat-label">EcoQuest Role</div></div>
                </div>
            </div>
            <div class="card" style="padding:clamp(16px,3vw,32px);">
                <div style="border:5px double #269653;border-radius:18px;padding:clamp(18px,4vw,42px);text-align:center;background:linear-gradient(135deg,rgba(34,197,94,.10),rgba(255,255,255,.025));">
                    <div style="font-size:42px;">🌿</div>
                    <p style="letter-spacing:3px;color:#56c77b;font-weight:800;margin:8px 0;">ECOQUEST • CERTIFICATE OF ACHIEVEMENT</p>
                    <h1 style="font-size:clamp(28px,5vw,44px);margin:16px 0;color:var(--text-primary,#e8f5e9);">Certificate of Environmental Action</h1>
                    <p style="font-size:16px;color:var(--text-secondary,#b7d2bd);">This certificate is proudly presented to</p>
                    <h2 style="font-size:clamp(25px,4vw,36px);color:#55d77d;margin:12px 0;">${escapeHTML(name)}</h2>
                    <p style="max-width:650px;margin:0 auto;color:var(--text-secondary,#b7d2bd);line-height:1.8;">In recognition of participation in EcoQuest and commitment to environmental learning, awareness and positive action.</p>
                    <div style="display:flex;justify-content:center;gap:clamp(24px,7vw,70px);flex-wrap:wrap;margin:28px 0 18px;">
                        <div><strong style="display:block;font-size:28px;color:#55d77d;">${completed}</strong><span style="font-size:13px;color:var(--text-secondary,#b7d2bd);">Missions completed</span></div>
                        <div><strong style="display:block;font-size:28px;color:#55d77d;">${points}</strong><span style="font-size:13px;color:var(--text-secondary,#b7d2bd);">Eco points earned</span></div>
                    </div>
                    <p style="margin-top:28px;color:var(--text-secondary,#b7d2bd);">Keep learning. Keep acting. Keep the planet thriving.</p>
                    <strong style="display:block;margin-top:16px;color:#55d77d;letter-spacing:2px;">ECOQUEST</strong>
                </div>
                <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center;margin-top:22px;">
                    <button class="btn btn-primary" onclick="printEcoCertificate()" ${eligible ? "" : "disabled"}>
                        <i class="fa-solid fa-print"></i> Print / Save as PDF
                    </button>
                    <button class="btn btn-secondary" onclick="navigateTo('missions')">Explore More Missions</button>
                </div>
                ${eligible ? '<p class="text-secondary text-center mt-20">Use your browser print dialog and choose “Save as PDF” to keep a copy.</p>' : '<p class="text-secondary text-center mt-20">Complete at least one mission or earn Eco Points to unlock printing your certificate.</p>'}
            </div>
        </div>`;
}

function printEcoCertificate() {
    const completed = Array.isArray(state.completedMissions) ? state.completedMissions.length : Number(state.missionsCompleted || 0);
    const points = Number(state.points || 0);
    if (completed <= 0 && points <= 0) {
        showToast("Complete a mission or earn Eco Points to unlock your certificate.");
        return;
    }
    const name = escapeHTML(state.currentUser?.name || "EcoQuest Learner");
    const safeDate = new Date().toLocaleDateString();
    const printWindow = window.open("", "_blank", "width=1000,height=750");
    if (!printWindow) {
        showToast("Please allow pop-ups to print your certificate.");
        return;
    }
    printWindow.document.write(`<!DOCTYPE html><html><head><title>EcoQuest Certificate</title><meta charset="UTF-8"><style>
        *{box-sizing:border-box}body{margin:0;padding:35px;font-family:Georgia,serif;color:#173d27;background:#fff}.certificate{min-height:650px;border:12px double #25864a;padding:48px;text-align:center;display:flex;flex-direction:column;justify-content:center}.leaf{font-size:58px}.eyebrow{letter-spacing:5px;color:#25864a;font:700 14px Arial,sans-serif}.title{font-size:42px;margin:28px 0 16px}.name{font-size:38px;color:#25864a;border-bottom:2px solid #9ac9a7;padding:12px 30px;display:inline-block}.copy{font:17px/1.7 Arial,sans-serif;max-width:700px;margin:22px auto}.stats{display:flex;justify-content:center;gap:90px;margin:24px}.stats strong{display:block;font:700 30px Arial,sans-serif;color:#25864a}.footer{margin-top:38px;font:14px Arial,sans-serif;display:flex;justify-content:space-between}@page{size:landscape;margin:12mm}@media print{body{padding:0}.certificate{min-height:180mm}}
        </style></head><body><main class="certificate"><div class="leaf">🌿</div><div class="eyebrow">ECOQUEST • CERTIFICATE OF ACHIEVEMENT</div><h1 class="title">Certificate of Environmental Action</h1><p>This certificate is proudly presented to</p><div class="name">${name}</div><p class="copy">In recognition of participation in EcoQuest and commitment to environmental learning, awareness and positive action.</p><div class="stats"><div><strong>${completed}</strong>Missions completed</div><div><strong>${points}</strong>Eco points earned</div></div><p>Keep learning. Keep acting. Keep the planet thriving.</p><div class="footer"><span>Issued: ${safeDate}</span><strong>ECOQUEST</strong><span>Environmental Learning Platform</span></div></main><script>window.onload=()=>setTimeout(()=>window.print(),300);<\/script></body></html>`);
    printWindow.document.close();
}

// ============================================================
// LEADERBOARD
// ============================================================

function getStudentRank() {
    const sorted = [...studentsLeaderboard].sort((a, b) => b.points - a.points);
    const userIndex = sorted.findIndex(student => student.name === state.currentUser.name);
    return userIndex >= 0 ? userIndex + 1 : sorted.length + 1;
}

async function renderLeaderboard() {
    content.innerHTML = `<div class="fade-in"><div class="card"><p>Loading live EcoQuest rankings...</p></div></div>`;
    try {
        await loadLeaderboardData();

        const role = String(state.currentUser.role || "student").toLowerCase();
        const isStudent = role === "student";
        const isSuperAdmin = role === "super_admin";
        const isCollegeStaff = ["teacher", "college_admin", "staff", "admin"].includes(role);
        const currentUserId = String(state.currentUser.userId || "");
        const currentCollegeId = String(state.currentUser.collegeId || "");
        const normalizeCollegeName = value => String(value || "")
            .trim()
            .toLowerCase()
            .replace(/\\s+/g, " ");
        const currentCollegeName = normalizeCollegeName(state.currentUser.college);

        const sortedStudents = [...studentsLeaderboard].sort((a, b) => b.points - a.points);
        const sortedColleges = [...collegeLeaderboard].sort((a, b) => b.points - a.points);

        const studentRows = sortedStudents.map((student, index) => {
            const isCurrentStudent = isStudent && currentUserId &&
                String(student.id) === currentUserId;
            const isTopThree = isSuperAdmin && index < 3;
            const highlightClass = isCurrentStudent
                ? "current-user-highlight"
                : (isTopThree ? "top-three-highlight" : "");
            const highlightStyle = isCurrentStudent
                ? "border:2px solid #39df78;background:linear-gradient(110deg,rgba(34,197,94,.22),rgba(34,197,94,.06));box-shadow:0 0 18px rgba(34,197,94,.12);"
                : (isTopThree ? "border:1px solid rgba(250,204,21,.65);background:linear-gradient(110deg,rgba(250,204,21,.12),rgba(34,197,94,.04));" : "");
            const marker = isCurrentStudent
                ? '<span class="badge badge-green" style="margin-left:8px;">YOU</span>'
                : (isTopThree ? '<span class="badge" style="margin-left:8px;background:rgba(250,204,21,.16);color:#facc15;">TOP 3</span>' : "");

            return `
                <div class="leaderboard-item ${highlightClass}" style="${highlightStyle}">
                    <div class="rank ${index===0?'first':index===1?'second':index===2?'third':''}">${index+1}</div>
                    <div class="leaderboard-avatar">${escapeHTML(student.avatar)}</div>
                    <div class="leaderboard-info">
                        <strong>${escapeHTML(student.name)} ${marker}</strong>
                        <span>${escapeHTML(student.college)}</span>
                    </div>
                    <div class="leaderboard-score">${formatNumber(student.points)} pts</div>
                </div>`;
        }).join("");

        const collegeRows = sortedColleges.map((college, index) => {
            const isOwnCollege = !isSuperAdmin && (
                (currentCollegeId && String(college.id || "") === currentCollegeId) ||
                (!currentCollegeId && currentCollegeName &&
                    normalizeCollegeName(college.name) === currentCollegeName)
            );
            const isTopThree = isSuperAdmin && index < 3;
            const highlightStyle = isOwnCollege
                ? "border:2px solid #39df78;background:linear-gradient(110deg,rgba(34,197,94,.22),rgba(34,197,94,.06));box-shadow:0 0 18px rgba(34,197,94,.12);"
                : (isTopThree ? "border:1px solid rgba(250,204,21,.65);background:linear-gradient(110deg,rgba(250,204,21,.12),rgba(34,197,94,.04));" : "");
            const marker = isOwnCollege
                ? '<span class="badge badge-green" style="margin-left:8px;">YOUR COLLEGE</span>'
                : (isTopThree ? '<span class="badge" style="margin-left:8px;background:rgba(250,204,21,.16);color:#facc15;">TOP 3</span>' : "");

            return `
                <div class="leaderboard-item ${isOwnCollege ? "current-college-highlight" : (isTopThree ? "top-three-highlight" : "")}" style="${highlightStyle}">
                    <div class="rank ${index===0?'first':index===1?'second':index===2?'third':''}">${index+1}</div>
                    <div class="leaderboard-avatar">🏫</div>
                    <div class="leaderboard-info">
                        <strong>${escapeHTML(college.name || "College")} ${marker}</strong>
                        <span>${college.students} students</span>
                    </div>
                    <div class="leaderboard-score">${formatNumber(college.points)} pts</div>
                </div>`;
        }).join("");

        content.innerHTML = `
            <div class="fade-in leaderboard-page">
                <section class="leaderboard-hero">
                    <div>
                        <h1>Eco Champions 🏆</h1>
                        <p>Live rankings calculated from student accounts and points in the EcoQuest database.</p>
                        ${isStudent ? '<p class="mt-10" style="color:#39df78;font-size:.9rem;">Your name and college are highlighted so you can find your position easily.</p>' : ""}
                        ${isCollegeStaff ? '<p class="mt-10" style="color:#39df78;font-size:.9rem;">Your college is highlighted in the college rankings.</p>' : ""}
                        ${isSuperAdmin ? '<p class="mt-10" style="color:#facc15;font-size:.9rem;">The top three students and colleges are highlighted.</p>' : ""}
                    </div>
                </section>
                <div class="leaderboard-columns">
                    <section class="card leaderboard-section">
                        <div class="section-header">
                            <div><h2>Student Rankings</h2><p>${sortedStudents.length} registered students</p></div>
                            <i class="fa-solid fa-users text-green"></i>
                        </div>
                        <div class="leaderboard-list">${studentRows || '<p>No student accounts found.</p>'}</div>
                    </section>
                    <section class="card leaderboard-section">
                        <div class="section-header">
                            <div><h2>College Rankings</h2><p>Combined Eco Points from enrolled students</p></div>
                            <i class="fa-solid fa-school text-green"></i>
                        </div>
                        <div class="leaderboard-list">${collegeRows || '<p>No colleges found.</p>'}</div>
                    </section>
                </div>
                ${isStudent ? `
                    <section class="card your-ranking-card">
                        <div class="section-header"><div><h2>Your Ranking</h2><p>Keep completing missions to climb higher 🌱</p></div></div>
                        <div class="your-ranking-content">
                            <div class="profile-avatar">${getInitials(state.currentUser.name)}</div>
                            <div>
                                <h2>${escapeHTML(state.currentUser.name)}</h2>
                                <p class="text-secondary">${escapeHTML(state.currentUser.college)}</p>
                                <h2 class="text-green">${formatNumber(state.points)} Eco Points</h2>
                            </div>
                        </div>
                    </section>` : ""}
            </div>`;
    } catch (error) {
        content.innerHTML = `<div class="fade-in"><button class="btn btn-secondary mb-20" onclick="navigateTo('dashboard')">← Back to Dashboard</button><div class="card"><h3>Leaderboard unavailable</h3><p>${escapeHTML(error.message)}</p><button class="btn btn-primary mt-10" onclick="renderLeaderboard()">Try again</button></div></div>`;
    }
}

// ============================================================
// PROFILE
// ============================================================

function renderProfile() {
    content.innerHTML = `
        <div class="fade-in">

            <div class="card profile-header">

                <div class="profile-avatar">
                    ${getInitials(state.currentUser.name)}
                </div>

                <div class="profile-details">

                    <h2>
                        ${escapeHTML(state.currentUser.name)}
                    </h2>

                    <p>
                        ${escapeHTML(state.currentUser.email)}
                    </p>

                    <p class="mt-10">
                        ${escapeHTML(state.currentUser.college)}
                    </p>

                    <span class="badge badge-green mt-10">
                        ${state.currentUser.role}
                    </span>

                </div>

            </div>

            <div class="grid grid-3 mt-30">

                <div class="card stat-card">

                    <div class="stat-value">
                        ${state.points}
                    </div>

                    <div class="stat-label">
                        Green Points
                    </div>

                </div>

                <div class="card stat-card">

                    <div class="stat-value">
                        ${state.completedMissions.length}
                    </div>

                    <div class="stat-label">
                        Completed Missions
                    </div>

                </div>

                <div class="card stat-card">

                    <div class="stat-value">
                        ${state.level}
                    </div>

                    <div class="stat-label">
                        Current Level
                    </div>

                </div>

            </div>

            <div class="card mt-30">

                <div class="section-header">

                    <div>
                        <h2>Profile Information</h2>
                        <p>Manage your account information</p>
                    </div>

                </div>

                <div class="form-group">

                    <label>Full Name</label>

                    <input
                        id="profileName"
                        class="form-control"
                        value="${escapeHTML(state.currentUser.name)}"
                    >

                </div>

                <div class="form-group">

                    <label>Email</label>

                    <input
                        class="form-control"
                        value="${escapeHTML(state.currentUser.email)}"
                        disabled
                    >

                </div>

                <div class="form-group">

                    <label>College</label>

                    <input
                        id="profileCollege"
                        class="form-control"
                        value="${escapeHTML(state.currentUser.college)}"
                    >

                </div>

                <button class="btn btn-primary"
                    onclick="saveProfile()">

                    <i class="fa-solid fa-floppy-disk"></i>
                    Save Changes

                </button>

            </div>

        </div>
    `;
}

function saveProfile() {
    const name = document.getElementById("profileName");
    const college = document.getElementById("profileCollege");

    if (!name.value.trim()) {
        showToast("Name cannot be empty.", "fa-circle-exclamation");
        return;
    }

    state.currentUser.name = name.value.trim();
    state.currentUser.college = college.value.trim();

    showToast("Profile updated successfully!");

    renderProfile();
}

// ============================================================
// SETTINGS
// ============================================================

function renderSettings() {
    content.innerHTML = `
        <div class="fade-in">

            <div class="welcome-card">

                <div class="welcome-content">

                    <h1>
                        Settings
                        <span>⚙️</span>
                    </h1>

                    <p>
                        Customize your EcoQuest experience.
                    </p>

                </div>

            </div>

            <div class="card">

                <div class="section-header">

                    <div>
                        <h2>Account Settings</h2>
                        <p>Manage your account and preferences</p>
                    </div>

                </div>

                <div class="settings-item">

                    <div class="settings-info">

                        <h3>Notifications</h3>

                        <p>
                            Receive mission updates and announcements
                        </p>

                    </div>

                    <div class="toggle active"
                        onclick="this.classList.toggle('active')">

                    </div>

                </div>

                <div class="settings-item">

                    <div class="settings-info">

                        <h3>Daily Reminders</h3>

                        <p>
                            Remind me to complete eco missions
                        </p>

                    </div>

                    <div class="toggle"
                        onclick="this.classList.toggle('active')">

                    </div>

                </div>

                <div class="settings-item">

                    <div class="settings-info">

                        <h3>Environmental Tips</h3>

                        <p>
                            Show daily sustainability tips
                        </p>

                    </div>

                    <div class="toggle active"
                        onclick="this.classList.toggle('active')">

                    </div>

                </div>

            </div>

            ${
                ["college_admin", "super_admin"].includes(
                    String(state.currentUser.role || "").toLowerCase()
                )
                ? `
                    <div class="card mt-30">
                        <h2>Staff Access Requests</h2>
                        <p class="text-secondary mt-10">
                            Review staff and teacher account requests for your college.
                        </p>
                        <button class="btn btn-primary mt-20"
                            onclick="renderStaffRequests()">
                            Review Staff Requests
                        </button>
                    </div>
                `
                : ""
            }

            ${
                ["teacher", "college_admin", "super_admin"].includes(
                    String(state.currentUser.role || "").toLowerCase()
                )
                ? `
                    <div class="card mt-30">
                        <h2>Teacher Verification 👩‍🏫</h2>
                        <p class="text-secondary mt-10">
                            Review student mission submissions and award points.
                        </p>
                        <button class="btn btn-primary mt-20"
                            onclick="renderTeacherReviews()">
                            Review Student Submissions
                        </button>
                    </div>
                `
                : ""
            }
                        <p>Gamified environmental education platform</p>
                    </div>

                </div>

                <p class="text-secondary">
                    EcoQuest encourages students to participate in
                    environmental activities through missions,
                    games, quizzes, rewards and inter-college
                    competitions.
                </p>

                <div class="flex gap-10 mt-20">

                    <span class="badge badge-green">
                        EcoQuest v1.0
                    </span>

                    <span class="badge badge-blue">
                        Green Future 🌱
                    </span>

                </div>

            </div>

        </div>
    `;
}

function switchRole(role) {
    showToast("Role changes must be made by an authorized administrator.");
}

// ============================================================
// NOTIFICATIONS
// ============================================================

async function loadNotifications() {
    const token = localStorage.getItem("ecoquestToken");
    if (!token) return [];
    const response = await fetch("https://ecoquest-lyvg.onrender.com/api/notifications", {
        headers: { Authorization: `Bearer ${token}` }
    });
    if (!response.ok) throw new Error("Unable to load notifications.");
    const data = await response.json();
    state.notifications = Array.isArray(data.notifications) ? data.notifications : [];
    updateNotificationBadge();
    return state.notifications;
}

function updateNotificationBadge() {
    if (!notificationBtn) return;
    let badge = notificationBtn.querySelector(".eco-notification-count");
    const unread = state.notifications.filter(item => !Number(item.is_read)).length;
    if (unread > 0) {
        if (!badge) {
            badge = document.createElement("span");
            badge.className = "eco-notification-count";
            notificationBtn.appendChild(badge);
        }
        badge.textContent = unread > 99 ? "99+" : String(unread);
        badge.style.cssText = "position:absolute;top:-5px;right:-5px;min-width:17px;height:17px;padding:0 4px;border-radius:99px;background:#ef4444;color:white;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center;";
        notificationBtn.style.position = "relative";
    } else if (badge) badge.remove();
}

async function markNotificationRead(id) {
    const token = localStorage.getItem("ecoquestToken");
    try {
        const response = await fetch(`https://ecoquest-lyvg.onrender.com/api/notifications/${encodeURIComponent(id)}/read`, {
            method: "PATCH", headers: { Authorization: `Bearer ${token}` }
        });
        if (!response.ok) throw new Error("Unable to update notification.");
        await loadNotifications();
        renderNotifications();
    } catch (error) { showToast(error.message, "fa-circle-exclamation"); }
}

async function clearNotifications() {
    const token = localStorage.getItem("ecoquestToken");
    try {
        const response = await fetch("https://ecoquest-lyvg.onrender.com/api/notifications", {
            method: "DELETE", headers: { Authorization: `Bearer ${token}` }
        });
        if (!response.ok) throw new Error("Unable to clear notifications.");
        state.notifications = [];
        updateNotificationBadge();
        renderNotifications();
        showToast("Notifications cleared!");
    } catch (error) { showToast(error.message, "fa-circle-exclamation"); }
}

async function renderNotifications() {
    showModal(`<div class="modal-header"><h2><i class="fa-solid fa-bell text-green"></i> Notifications</h2><button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button></div><div class="empty-state"><p>Loading notifications...</p></div>`);
    try { await loadNotifications(); }
    catch (error) {
        modalContent.innerHTML = `<div class="modal-header"><h2>Notifications</h2><button class="modal-close" onclick="closeModal()">×</button></div><div class="empty-state"><p>${escapeHTML(error.message)}</p><button class="btn btn-secondary" onclick="renderNotifications()">Try again</button></div>`;
        return;
    }
    const items = state.notifications;
    modalContent.innerHTML = `
      <div class="modal-header"><h2><i class="fa-solid fa-bell text-green"></i> Notifications</h2><button class="modal-close" onclick="closeModal()"><i class="fa-solid fa-xmark"></i></button></div>
      <div class="eco-notification-list" style="max-height:55vh;overflow-y:auto;">
        ${items.length ? items.map(item => `
          <div class="leaderboard-item mb-10" style="align-items:flex-start;${Number(item.is_read) ? 'opacity:.72;' : 'border-left:3px solid #22c55e;'}">
            <div class="stat-icon green"><i class="fa-solid ${item.type === 'mission_review' ? 'fa-clipboard-check' : 'fa-bell'}"></i></div>
            <div class="leaderboard-info"><strong>${escapeHTML(item.title)}</strong><span>${escapeHTML(item.message)}</span><small>${escapeHTML(new Date(item.created_at).toLocaleString())}</small>
            ${Number(item.is_read) ? '<small>Read</small>' : `<button class="btn btn-secondary mt-10" onclick="markNotificationRead(${Number(item.notification_id)})">Mark as read</button>`}</div>
          </div>`).join('') : `<div class="empty-state"><div class="empty-state-icon">🔔</div><h3>No Notifications</h3><p>You're all caught up!</p></div>`}
      </div>
      ${items.length ? '<button class="btn btn-secondary btn-full mt-20" onclick="clearNotifications()">Clear Notifications</button>' : ''}`;
}


// ============================================================
// LOGOUT
// ============================================================
// ============================================================
// LOGOUT
// ============================================================

function logout() {

    // Remove authentication
    localStorage.removeItem("ecoquestToken");
    localStorage.removeItem("ecoquestUserName");
    localStorage.removeItem("ecoquestEmail");
    localStorage.removeItem("ecoquestUserId");
    localStorage.removeItem("ecoquestRole");
    localStorage.removeItem("ecoquestCollege");
    localStorage.removeItem("ecoquestCollegeId");

    // Reset application state
    state.currentUser = {
        name: "Guest",
        email: "",
        college: "",
        role: "Student",
        userId: "",
        avatar: "G"
    };

    state.points = 0;
    state.level = 1;
    state.completedMissions = [];
    state.submittedMissions = [];
    state.missionsCompleted = 0;
    state.missionsSubmitted = 0;
    state.streak = 0;

    closeModal();

    // Return to login page
    window.location.href = "login.html";
}

function confirmLogout() {
    logout();
}

// ============================================================
// EVENT LISTENERS
// ============================================================

// Sidebar navigation
document.addEventListener("click", event => {
    const navItem = event.target.closest("[data-page]");

    if (navItem) {
        navigateTo(navItem.dataset.page);
    }
});

// Mobile menu
if (menuBtn) {
    menuBtn.addEventListener("click", () => {
        if (sidebar) {
            sidebar.classList.toggle("open");
        }
    });
}

// Notifications
if (notificationBtn) {
    notificationBtn.addEventListener("click", renderNotifications);
}

// Logout
// Logout button
if (logoutBtn) {
    logoutBtn.onclick = logout;
}

// Modal close when clicking outside
if (modalOverlay) {
    modalOverlay.addEventListener("click", event => {
        if (event.target === modalOverlay) {
            closeModal();
        }
    });
}

// ESC key closes modal
document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeModal();
    }
});

// ============================================================
// INITIALIZATION
// ============================================================
// ============================================
// INITIALIZE ECOQUEST
// ============================================

// ============================================
// INITIALIZE APPLICATION
// ============================================

function applyEcoQuestTypography() {
    if (document.getElementById("ecoquestTypographyFix")) return;
    const style = document.createElement("style");
    style.id = "ecoquestTypographyFix";
    style.textContent = `
      /* Compact, consistent typography across the dashboard and feature pages */
      #content, #content *, #app, #app * { font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
      #content h1, #app h1 { font-size: 1.65rem !important; line-height: 1.25 !important; }
      #content h2, #app h2 { font-size: 1.3rem !important; line-height: 1.3 !important; }
      #content h3, #app h3 { font-size: 1.08rem !important; line-height: 1.35 !important; }
      #content h4, #content h5, #content h6, #app h4, #app h5, #app h6 { font-size: .98rem !important; line-height: 1.4 !important; }
      #content p, #content li, #content label, #content input, #content textarea, #content select,
      #app p, #app li, #app label, #app input, #app textarea, #app select { font-size: .92rem !important; line-height: 1.5 !important; }
      #content button, #content .btn, #app button, #app .btn { font-size: .88rem !important; line-height: 1.35 !important; }
      #content .text-secondary, #content small, #content .caption, #app .text-secondary, #app small, #app .caption { font-size: .8rem !important; }
      #content .badge, #app .badge { font-size: .72rem !important; }
      #content .card h1, #content .card h2, #content .card h3 { margin-top: 0; }
      @media (max-width: 640px) {
        #content h1, #app h1 { font-size: 1.42rem !important; }
        #content h2, #app h2 { font-size: 1.18rem !important; }
        #content h3, #app h3 { font-size: 1rem !important; }
        #content p, #content li, #content label, #app p, #app li, #app label { font-size: .88rem !important; }
      }
    `;
    document.head.appendChild(style);
}
async function initializeEcoQuest() {

    applyEcoQuestTypography();

    // Check authentication
    const token =
        localStorage.getItem("ecoquestToken");

    const name =
        localStorage.getItem("ecoquestUserName");

    if (!token || !name) {

        window.location.replace("login.html");

        return;

    }

    // Load user details
    state.currentUser.name = name;

    state.currentUser.email =
        localStorage.getItem("ecoquestEmail") || "";

    state.currentUser.userId =
        localStorage.getItem("ecoquestUserId") || "";

    state.currentUser.role =
        localStorage.getItem("ecoquestRole") || "student";

    state.currentUser.college =
        localStorage.getItem("ecoquestCollege") || "";

    state.currentUser.collegeId =
        localStorage.getItem("ecoquestCollegeId") || "";

    state.currentUser.avatar =
        getInitials(name);

    // Update sidebar immediately, then load the latest verified mission
    // statuses and points before rendering the dashboard.
    updateUserUI();

    if (String(state.currentUser.role || "").toLowerCase() === "student") {
        await syncStudentData();
    }

    // Start dashboard
    navigateTo("dashboard");
    loadNotifications().catch(error => console.warn("Notifications unavailable:", error));

    console.log("EcoQuest Dashboard Connected!");
    console.log("Logged-in User:", state.currentUser);

}

// ============================================
// SYNC STUDENT DATA FROM MYSQL
// ============================================

async function syncStudentData() {
    const token = localStorage.getItem("ecoquestToken");

    if (!token || String(state.currentUser.role || "").toLowerCase() !== "student") {
        return;
    }

    try {
        const [submissionsResponse, leaderboardResponse] =
            await Promise.all([
                fetch("https://ecoquest-lyvg.onrender.com/api/submissions/my", {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }),
                fetch("https://ecoquest-lyvg.onrender.com/api/leaderboard/students")
            ]);

        if (!submissionsResponse.ok) {
            throw new Error("Could not load your submissions.");
        }

        if (!leaderboardResponse.ok) {
            throw new Error("Could not load student points.");
        }

        const submissions = await submissionsResponse.json();
        const students = await leaderboardResponse.json();

        // Find the currently logged-in student
        const currentStudent = students.find(student =>
            String(student.user_id) ===
            String(localStorage.getItem("ecoquestUserId"))
        );

        // Load actual points and level from the database
        if (currentStudent) {
            state.points = Number(currentStudent.points) || 0;
            state.level = Number(currentStudent.level) || 1;
        }

       // Rebuild mission status using only the latest submission
state.submittedMissions = [];
state.completedMissions = [];
state.rejectedMissions = [];

const latestSubmissions = new Map();

// API returns submissions newest first
submissions.forEach(submission => {
    const missionId = Number(submission.mission_id);

    // Keep only the newest submission for each mission
    if (!latestSubmissions.has(missionId)) {
        latestSubmissions.set(missionId, submission);
    }
});

latestSubmissions.forEach((submission, missionId) => {

    const status = String(
        submission.status || "pending"
    ).toLowerCase();

    if (status === "approved") {

        state.completedMissions.push(missionId);

    } else if (status === "rejected") {

        state.rejectedMissions.push({
            missionId: missionId,
            title: submission.title || submission.mission_title || "Eco Mission",
            feedback: submission.teacher_feedback ||
                "Please improve your submission."
        });

    } else if (
        status === "pending" ||
        status === "submitted"
    ) {

        state.submittedMissions.push(missionId);

    }

});

state.missionsCompleted = state.completedMissions.length;
state.missionsSubmitted = state.submittedMissions.length;

        updateUserUI();

        console.log("EcoQuest student data synced:", {
            points: state.points,
            level: state.level,
            completed: state.completedMissions,
            submitted: state.submittedMissions,
            rejected: state.rejectedMissions
        });

    } catch (error) {
        console.error("Student data sync error:", error);
    }
}



// ============================================
// ECOQUEST BACKEND CONNECTION
// ============================================

async function loadBackendMissions() {
    try {
        const response = await fetch("https://ecoquest-lyvg.onrender.com/api/missions");

        if (!response.ok) {
            throw new Error("Failed to fetch missions");
        }

        const missions = await response.json();

        console.log("🌱 Missions loaded from MySQL:", missions);

        return missions;

    } catch (error) {
        console.error("❌ Backend connection error:", error);
        return [];
    }
}


// ============================================
// ECOQUEST AUTHENTICATION - FRONTEND
// ============================================

const AUTH_API = "https://ecoquest-lyvg.onrender.com/api/auth";


function showAuthModal() {
    showModal(`
        <div class="modal-header">
            <h2>🌱 Welcome to EcoQuest</h2>
        </div>

        <div class="form-group">
            <label>Login as</label>
            <select id="loginRole" class="form-control">
                <option value="student">🎓 Student</option>
                <option value="teacher">👩‍🏫 Staff / Teacher</option>
                <option value="college_admin">🏫 College Admin</option>
                <option value="super_admin">🛡️ Super Admin</option>
            </select>
        </div>

        <div class="form-group mt-20">
            <label>Email</label>
            <input id="loginEmail" type="email" class="form-control"
                placeholder="Enter your email" autocomplete="username">
        </div>

        <div class="form-group mt-20">
            <label>Password</label>
            <input id="loginPassword" type="password" class="form-control"
                placeholder="Enter password" autocomplete="current-password">
        </div>

        <button class="btn btn-primary mt-30" style="width:100%"
            onclick="backendLogin()">Login</button>

        <p class="text-center mt-20">
            Don't have an account?
            <button class="btn btn-secondary" onclick="showRegisterModal()">
                Register
            </button>
        </p>
    `);
}

// ============================================
// REGISTER SCREEN
// ============================================

async function showRegisterModal() {
    showModal(`
        <div class="modal-header">
            <h2>🌱 Create EcoQuest Account</h2>
            <button class="modal-close" onclick="showAuthModal()">✕</button>
        </div>

        <div class="form-group">
            <label>Full Name</label>
            <input id="registerName" class="form-control" placeholder="Your full name">
        </div>

        <div class="form-group mt-20">
            <label>Email</label>
            <input id="registerEmail" type="email" class="form-control"
                placeholder="Your email address">
        </div>

        <div class="form-group mt-20">
            <label>Password</label>
            <input id="registerPassword" type="password" class="form-control"
                placeholder="Create a password (minimum 6 characters)">
        </div>

        <div class="form-group mt-20">
            <label>Register As</label>
            <select id="registerRole" class="form-control">
                <option value="student">🎓 Student</option>
                <option value="teacher">👩‍🏫 Staff / Teacher (requires admin approval)</option>
            </select>
        </div>

        <div class="form-group mt-20">
            <label>College</label>
            <select id="registerCollege" class="form-control">
                <option value="">Loading colleges...</option>
            </select>
        </div>

        <button class="btn btn-primary mt-30" style="width:100%"
            onclick="backendRegister()">Create Account / Request Access</button>

        <p class="text-center mt-20">
            Already registered?
            <button class="btn btn-secondary" onclick="showAuthModal()">Login</button>
        </p>
    `);

    await loadCollegeOptions();
}

// ============================================
// LOAD COLLEGES FROM DATABASE
// ============================================

async function loadCollegeOptions() {
    const select = document.getElementById("registerCollege");

    if (!select) return;

    try {
        const response = await fetch(
            "https://ecoquest-lyvg.onrender.com/api/colleges"
        );

        const colleges = await response.json();

        select.innerHTML = `
            <option value="">Select your college</option>
            ${colleges.map(college => `
                <option value="${college.college_id}">
                    ${escapeHTML(college.college_name)}
                </option>
            `).join("")}
        `;

    } catch (error) {
        select.innerHTML = `
            <option value="">Unable to load colleges</option>
        `;

        console.error("College loading error:", error);
    }
}


// ============================================
// REGISTER
// ============================================

async function backendRegister() {
    const fullName = document.getElementById("registerName")?.value.trim();
    const email = document.getElementById("registerEmail")?.value.trim().toLowerCase();
    const password = document.getElementById("registerPassword")?.value;
    const role = document.getElementById("registerRole")?.value || "student";
    const collegeId = document.getElementById("registerCollege")?.value;

    if (!fullName || !email || !password || !collegeId) {
        showToast("Please complete all registration fields.", "fa-circle-exclamation");
        return;
    }

    if (password.length < 6) {
        showToast("Password must be at least 6 characters.");
        return;
    }

    if (!["student", "teacher"].includes(role)) {
        showToast("Choose Student or Staff / Teacher.");
        return;
    }

    try {
        const response = await fetch(`${AUTH_API}/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fullName, email, password, role, collegeId })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Registration failed.");
        }

        if (role === "teacher") {
            showToast(result.message || "Staff request sent for admin approval.");
            showAuthModal();
        } else {
            showToast(result.message || "Student account created successfully!");
            showAuthModal();
        }
    } catch (error) {
        console.error("Registration error:", error);
        showToast(error.message || "Registration failed.", "fa-circle-exclamation");
    }
}


// ============================================
// LOGIN
// ============================================

async function backendLogin() {
    const email = document.getElementById("loginEmail")?.value.trim().toLowerCase();
    const password = document.getElementById("loginPassword")?.value;
    const selectedRole = document.getElementById("loginRole")?.value;

    if (!email || !password || !selectedRole) {
        showToast("Enter your email, password and account role.");
        return;
    }

    try {
        const response = await fetch(`${AUTH_API}/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Login failed.");
        }

        const actualRole = String(result.user?.role || "").toLowerCase();

        if (actualRole !== selectedRole) {
            throw new Error("The selected role does not match this account.");
        }

        localStorage.setItem("ecoquestToken", result.token);
        localStorage.setItem("ecoquestUserName", result.user.full_name);
        localStorage.setItem("ecoquestEmail", result.user.email);
        localStorage.setItem("ecoquestUserId", result.user.user_id);
        localStorage.setItem("ecoquestRole", actualRole);
        localStorage.setItem("ecoquestCollege", result.user.college_name || "");
        localStorage.setItem("ecoquestCollegeId", result.user.college_id || "");

        state.currentUser.name = result.user.full_name;
        state.currentUser.email = result.user.email;
        state.currentUser.college = result.user.college_name || "";
        state.currentUser.collegeId = result.user.college_id || "";
        state.currentUser.role = actualRole;
        state.currentUser.userId = result.user.user_id;
        state.currentUser.avatar = getInitials(result.user.full_name);
        state.points = Number(result.user.points) || 0;
        state.level = Number(result.user.level) || 1;

        state.completedMissions = [];
        state.submittedMissions = [];
        state.rejectedMissions = [];
        state.missionsCompleted = 0;
        state.missionsSubmitted = 0;
        state.streak = 0;

        closeModal();
        await syncStudentData();
        showToast(`Welcome back, ${state.currentUser.name}! 🌱`);
        renderPage();

        console.log("EcoQuest logged in:", {
            userId: result.user.user_id,
            role: actualRole
        });
    } catch (error) {
        console.error("Login error:", error);
        showToast(error.message || "Login failed.", "fa-circle-exclamation");
    }
}

// ============================================
// UPDATE USER INFORMATION ON DASHBOARD
// ============================================

function updateUserUI() {

    const name =
        state.currentUser.name || "Guest";

    const initials =
        getInitials(name);

    const sidebarName =
        document.getElementById("sidebarName");

    const sidebarAvatar =
        document.getElementById("sidebarAvatar");

    const topAvatar =
        document.getElementById("topAvatar");

    const sidebarLevel =
        document.getElementById("sidebarLevel");

    if (sidebarName) {
        sidebarName.textContent = name;
    }

    if (sidebarAvatar) {
        sidebarAvatar.textContent = initials;
    }

    if (topAvatar) {
        topAvatar.textContent = initials;
    }

    if (sidebarLevel) {
        sidebarLevel.textContent =
            `${state.currentUser.role} · Level ${state.level}`;
    }

}


// ============================================
// ADMIN: REVIEW STAFF REGISTRATION REQUESTS
// ============================================

async function renderStaffRequests() {
    const token = localStorage.getItem("ecoquestToken");
    const role = String(state.currentUser.role || "").toLowerCase();

    if (!token || !["college_admin", "super_admin"].includes(role)) {
        showToast("Administrator access required.", "fa-circle-exclamation");
        return;
    }

    content.innerHTML = `<div class="card"><h2>Loading staff requests...</h2></div>`;

    try {
        const response = await fetch("https://ecoquest-lyvg.onrender.com/api/staff-requests/pending", {
            headers: { Authorization: `Bearer ${token}` }
        });
        const requests = await response.json();

        if (!response.ok) {
            throw new Error(requests.message || "Unable to load staff requests.");
        }

        content.innerHTML = `
            <div class="fade-in">
                <div class="welcome-card">
                    <div class="welcome-content">
                        <h1>Staff Registration Requests 👩‍🏫</h1>
                        <p>Approve or reject staff access requests.</p>
                    </div>
                </div>
                <div class="card mb-20">
                    <h2>${requests.length} Pending Request(s)</h2>
                </div>
                ${
                    requests.length
                    ? requests.map(item => `
                        <div class="card mb-20">
                            <h3>${escapeHTML(item.full_name)}</h3>
                            <p class="mt-10"><strong>Email:</strong> ${escapeHTML(item.email)}</p>
                            <p><strong>College:</strong> ${escapeHTML(item.college_name)}</p>
                            <p><strong>Requested:</strong> ${new Date(item.requested_at).toLocaleString()}</p>
                            <div class="grid grid-2 mt-20">
                                <button class="btn btn-primary"
                                    onclick="reviewStaffRequest(${Number(item.request_id)}, 'approve')">
                                    ✓ Approve as Teacher
                                </button>
                                <button class="btn btn-secondary"
                                    onclick="reviewStaffRequest(${Number(item.request_id)}, 'reject')">
                                    ✕ Reject
                                </button>
                            </div>
                        </div>
                    `).join("")
                    : `<div class="card text-center"><h2>🎉 No pending staff requests</h2></div>`
                }
            </div>
        `;
    } catch (error) {
        console.error("Staff request loading error:", error);
        content.innerHTML = `
            <div class="card">
                <h2>Unable to load staff requests</h2>
                <p>${escapeHTML(error.message)}</p>
                <button class="btn btn-primary mt-20" onclick="renderStaffRequests()">Retry</button>
            </div>
        `;
    }
}

async function reviewStaffRequest(requestId, action) {
    const token = localStorage.getItem("ecoquestToken");
    const feedback = action === "reject"
        ? prompt("Reason for rejecting this staff request:")
        : prompt("Optional approval note:") || "";

    if (feedback === null) return;
    if (action === "reject" && !feedback.trim()) {
        showToast("Please provide a reason for rejection.");
        return;
    }

    try {
        const response = await fetch(
            `https://ecoquest-lyvg.onrender.com/api/staff-requests/${requestId}/${action}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ feedback: feedback.trim() })
            }
        );
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Unable to review request.");

        showToast(result.message || "Staff request updated.");
        await renderStaffRequests();
    } catch (error) {
        console.error("Staff request review error:", error);
        showToast(error.message, "fa-circle-exclamation");
    }
}


// ============================================
// TEACHER: REVIEW STUDENT SUBMISSIONS
// ============================================

async function renderTeacherReviews() {
    const token = localStorage.getItem("ecoquestToken");

    const role = String(state.currentUser.role || "").toLowerCase();

    if (!token || !["teacher", "college_admin", "super_admin"].includes(role)) {
        showToast("Teacher access required.", "fa-circle-exclamation");
        return;
    }

    content.innerHTML = `
        <div class="card">
            <h2>⏳ Loading student submissions...</h2>
        </div>
    `;

    try {
        const response = await fetch(
            "https://ecoquest-lyvg.onrender.com/api/submissions/pending",
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const submissions = await response.json();

        if (!response.ok) {
            throw new Error(submissions.message || "Unable to load submissions.");
        }

        content.innerHTML = `
            <div class="fade-in">
                <div class="welcome-card">
                    <div class="welcome-content">
                        <h1>Teacher Verification 👩‍🏫</h1>
                        <p>Review evidence submitted by students.</p>
                    </div>
                </div>

                <div class="card mb-20">
                    <h2>${submissions.length} Pending Submission(s)</h2>
                </div>

                ${
                    submissions.length
                    ? submissions.map(item => `
                        <div class="card mb-20">
                            <h3>${escapeHTML(item.mission_title)}</h3>

                            <p class="mt-10">
                                <strong>Student:</strong>
                                ${escapeHTML(item.student_name)}
                            </p>

                            <p>
                                <strong>Email:</strong>
                                ${escapeHTML(item.student_email)}
                            </p>

                            <p>
                                <strong>Mission Points:</strong>
                                ${Number(item.mission_points) || 0}
                            </p>

                            <p class="mt-20">
                                <strong>Student Description:</strong>
                            </p>

                            <p>${escapeHTML(item.description || "No description provided.")}</p>

                            ${
                                item.proof_image
                                ? `<img
                                    src="${item.proof_image}"
                                    alt="Student evidence"
                                    style="width:100%;max-width:420px;border-radius:12px;margin-top:15px;"
                                >`
                                : `<p class="text-secondary mt-10">No image evidence uploaded.</p>`
                            }

                            <div class="grid grid-2 mt-20">
                                <button class="btn btn-primary"
                                    onclick="verifyStudentSubmission(${Number(item.submission_id)}, 'approved')">
                                    ✓ Approve
                                </button>

                                <button class="btn btn-secondary"
                                    onclick="verifyStudentSubmission(${Number(item.submission_id)}, 'rejected')">
                                    ✕ Reject
                                </button>
                            </div>
                        </div>
                    `).join("")
                    : `
                        <div class="card text-center">
                            <h2>🎉 All caught up!</h2>
                            <p class="text-secondary mt-10">
                                No pending student submissions.
                            </p>
                        </div>
                    `
                }
            </div>
        `;

    } catch (error) {
        console.error("Teacher review error:", error);

        content.innerHTML = `
            <div class="card">
                <h2>Unable to load submissions</h2>
                <p>${escapeHTML(error.message)}</p>
                <button class="btn btn-primary mt-20"
                    onclick="renderTeacherReviews()">
                    Retry
                </button>
            </div>
        `;
    }
}


// ============================================
// TEACHER: APPROVE OR REJECT
// ============================================

async function verifyStudentSubmission(id, status) {
    const token = localStorage.getItem("ecoquestToken");

    if (!token) {
        showToast("Please login again.");
        return;
    }

    const feedback = prompt(
        status === "approved"
            ? "Optional feedback for the student:"
            : "Reason for rejecting this submission:"
    );

    if (feedback === null) return;

    if (status === "rejected" && !feedback.trim()) {
        showToast("Please provide a rejection reason.");
        return;
    }

    try {
        const response = await fetch(
            `https://ecoquest-lyvg.onrender.com/api/submissions/${id}/verify`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    status,
                    feedback: feedback.trim()
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Verification failed.");
        }

        showToast(result.message || "Submission reviewed successfully.");

        await renderTeacherReviews();

    } catch (error) {
        console.error("Verification error:", error);
        showToast(error.message, "fa-circle-exclamation");
    }
}



// ============================================================
// ECOMAP - FIND ENVIRONMENTAL PLACES
// Uses Google Maps search/embed links; no API key required.
// Location is requested only after the student clicks the button.
// Suggestions are stored locally in this browser as a prototype.
// ============================================================
// ============================================================
// PERSONAL ECO STREAK (browser-local habit tracker)
// ============================================================
function getEcoStreakDates() {
    try {
        const value = JSON.parse(localStorage.getItem("ecoquestStreakDates") || "[]");
        return Array.isArray(value) ? [...new Set(value.filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)))].sort() : [];
    } catch (error) { return []; }
}
function localDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}
function calculateEcoStreak(dates) {
    const set = new Set(dates);
    const cursor = new Date();
    if (!set.has(localDateKey(cursor))) cursor.setDate(cursor.getDate() - 1);
    let count = 0;
    while (set.has(localDateKey(cursor))) { count++; cursor.setDate(cursor.getDate() - 1); }
    return count;
}
function renderEcoStreaks() {
    const dates = getEcoStreakDates();
    const today = localDateKey();
    const checkedIn = dates.includes(today);
    const streak = calculateEcoStreak(dates);
    const week = [];
    for (let i = 6; i >= 0; i--) {
        const day = new Date(); day.setDate(day.getDate() - i);
        const key = localDateKey(day);
        week.push({ key, label: day.toLocaleDateString(undefined, { weekday: "short" }), done: dates.includes(key), today: key === today });
    }
    content.innerHTML = `
      <div class="fade-in">
        <button class="btn btn-secondary mb-20" onclick="navigateTo('dashboard')"><i class="fa-solid fa-arrow-left"></i> Back to Dashboard</button>
        <section class="welcome-card"><div class="welcome-content"><span class="badge badge-green">SMALL ACTIONS, BIG HABITS</span><h1>🔥 My Eco Streak</h1><p>Do one small eco-friendly action each day and check in here. Consistency matters more than perfection.</p></div><div class="welcome-earth float"><div class="earth-glow"></div><div class="earth-orbit"></div><div class="earth"></div></div></section>
        <div class="grid grid-2 mb-20">
          <div class="card stat-card"><div class="stat-value">${streak} 🔥</div><div class="stat-label">Current streak (days)</div></div>
          <div class="card stat-card"><div class="stat-value">${dates.length}</div><div class="stat-label">Total check-in days</div></div>
        </div>
        <div class="card mb-20"><h2>This week</h2><p class="text-secondary mt-5">Your check-ins for the last seven days.</p><div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px;margin-top:18px;">${week.map(day=>`<div style="text-align:center;padding:12px 3px;border-radius:12px;border:1px solid ${day.today?'rgba(34,197,94,.8)':'var(--border-color,rgba(255,255,255,.1))'};background:${day.done?'rgba(34,197,94,.16)':'rgba(255,255,255,.025)'};"><div style="font-size:12px;color:var(--text-secondary);">${day.label}</div><div style="font-size:20px;margin-top:8px;">${day.done?'🌱':'○'}</div></div>`).join("")}</div>
          <button class="btn btn-primary btn-full mt-20" ${checkedIn?'disabled':''} onclick="recordEcoStreakCheckin()">${checkedIn?'✓ Today completed':'I did an eco-friendly action today'}</button>
          <p class="text-secondary mt-10" style="font-size:12px;">A check-in is a personal habit reminder, not verified evidence. Check in once per calendar day.</p>
        </div>
        <div class="card"><h2>Simple ideas for today</h2><ul class="mt-10" style="padding-left:20px;line-height:1.9;color:var(--text-secondary);"><li>Carry a reusable water bottle.</li><li>Switch off lights when leaving a room.</li><li>Separate recyclable waste.</li><li>Walk, cycle or use public transport when practical.</li><li>Save water while washing or cleaning.</li></ul></div>
      </div>`;
}
function recordEcoStreakCheckin() {
    const dates = getEcoStreakDates();
    const today = localDateKey();
    if (dates.includes(today)) { showToast("You've already checked in today."); return; }
    dates.push(today);
    localStorage.setItem("ecoquestStreakDates", JSON.stringify(dates));
    renderEcoStreaks();
    showToast("Daily eco check-in saved. Keep your green habit growing!");
}

const ecoMapCategories = [
    {id:"recycling",label:"Recycling centres",query:"recycling centres near me",icon:"fa-recycle"},
    {id:"ewaste",label:"E-waste collection",query:"e-waste collection centres near me",icon:"fa-laptop"},
    {id:"parks",label:"Parks & green spaces",query:"parks and green spaces near me",icon:"fa-tree"},
    {id:"refill",label:"Water refill points",query:"public drinking water refill points near me",icon:"fa-faucet-drip"}
];
let ecoMapLocation = null;
let ecoMapCategory = "recycling";

function renderEcoMap() {
    const category = ecoMapCategories.find(x => x.id === ecoMapCategory) || ecoMapCategories[0];
    const locationText = ecoMapLocation ? `${ecoMapLocation.lat},${ecoMapLocation.lng}` : "near me";
    const mapQuery = `${category.query.replace("near me", "")} ${locationText === "near me" ? "near me" : `near ${locationText}`}`;
    const embedUrl = `https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`;
    const searchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
    const suggestions = getEcoMapSuggestions();
    content.innerHTML = `
      <div class="fade-in">
        <button class="btn btn-secondary mb-20" onclick="navigateTo('dashboard')"><i class="fa-solid fa-arrow-left"></i> Back to Dashboard</button>
        <section class="welcome-card"><div class="welcome-content"><span class="badge badge-green">EXPLORE RESPONSIBLY</span><h1>🗺️ EcoMap</h1><p>Discover useful environmental places around you. Choose a category and open the map to find nearby locations.</p><button class="btn btn-primary mt-15" onclick="useMyEcoMapLocation()"><i class="fa-solid fa-location-crosshairs"></i> Use My Current Location</button><p class="text-secondary mt-10" style="font-size:12px;">Your browser will ask permission. Your location is used only to form the map search and is not saved by EcoQuest.</p></div><div class="welcome-earth float"><div class="earth-glow"></div><div class="earth-orbit"></div><div class="earth"></div></div></section>
        <div class="grid grid-2 mb-20">${ecoMapCategories.map(c=>`<button class="card" style="text-align:left;cursor:pointer;border:1px solid ${c.id===ecoMapCategory?'rgba(34,197,94,.8)':'var(--border-color,rgba(255,255,255,.1))'};background:${c.id===ecoMapCategory?'rgba(34,197,94,.12)':'var(--card-bg,rgba(255,255,255,.03))'};" onclick="selectEcoMapCategory('${c.id}')"><div style="font-size:25px;color:#55c878;"><i class="fa-solid ${c.icon}"></i></div><h3 class="mt-10">${c.label}</h3><p class="text-secondary mt-5" style="font-size:13px;">Explore ${c.label.toLowerCase()} in your area</p></button>`).join("")}</div>
        <div class="card mb-20"><div class="flex-between" style="gap:12px;flex-wrap:wrap;"><div><h2>📍 ${escapeHTML(category.label)}</h2><p class="text-secondary mt-5">${ecoMapLocation?'Searching around your current coordinates.':'Map search is set to your nearby area; enter a place or use your location for better results.'}</p></div><a class="btn btn-primary" href="${searchUrl}" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-map-location-dot"></i> Open in Google Maps</a></div><div style="width:100%;height:390px;overflow:hidden;border-radius:14px;margin-top:18px;background:#e8eee8;"><iframe title="EcoMap nearby environmental places" src="${embedUrl}" width="100%" height="100%" style="border:0;" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div></div>
        <div class="card mb-20"><h2>🔎 Search another area</h2><p class="text-secondary mt-5">Enter a city, neighbourhood or landmark to search there instead.</p><div class="flex gap-10 mt-15" style="flex-wrap:wrap;"><input id="ecoMapPlaceInput" class="form-control" style="flex:1;min-width:220px;" placeholder="e.g. Yelahanka, Bengaluru"/><button class="btn btn-primary" onclick="searchEcoMapPlace()">Search area</button></div></div>
        <div class="card mb-20"><h2>＋ Suggest an eco-friendly location</h2><p class="text-secondary mt-5">Know a useful recycling point, park or refill station? Add it to your personal suggestion list.</p><div class="grid grid-2 mt-15"><input id="ecoMapSuggestionName" class="form-control" placeholder="Place name"/><select id="ecoMapSuggestionType" class="form-control">${ecoMapCategories.map(c=>`<option value="${c.id}">${c.label}</option>`).join("")}</select></div><input id="ecoMapSuggestionAddress" class="form-control mt-10" placeholder="Address or area"/><textarea id="ecoMapSuggestionNote" class="form-control mt-10" rows="2" placeholder="Any helpful details (optional)"></textarea><button class="btn btn-primary mt-15" onclick="saveEcoMapSuggestion()">Save Suggestion</button></div>
        <div class="card"><h2>📌 Your saved suggestions (${suggestions.length})</h2>${suggestions.length?`<div class="mt-15">${suggestions.map((x,i)=>`<div style="padding:12px 0;border-bottom:1px solid var(--border-color,rgba(255,255,255,.1));"><strong>${escapeHTML(x.name)}</strong><div class="text-secondary" style="font-size:13px;">${escapeHTML((ecoMapCategories.find(c=>c.id===x.type)||{}).label||'Eco location')} · ${escapeHTML(x.address)}</div>${x.note?`<p class="text-secondary mt-5" style="font-size:13px;">${escapeHTML(x.note)}</p>`:''}<button class="btn btn-secondary btn-sm mt-10" onclick="deleteEcoMapSuggestion(${i})">Remove</button></div>`).join("")}</div>`:`<p class="text-secondary mt-10">No suggestions saved yet.</p>`}</div>
        <p class="text-secondary mt-15" style="font-size:12px;">Map results are provided by Google Maps and may change. EcoQuest does not verify whether a location is open, operational or officially designated as an environmental facility. Saved suggestions stay in this browser only; they are not shared with other students.</p>
      </div>`;
}
function selectEcoMapCategory(id){ if(!ecoMapCategories.some(x=>x.id===id)) return; ecoMapCategory=id; renderEcoMap(); }
function useMyEcoMapLocation(){
    if(!navigator.geolocation){showToast("Location is not supported by this browser.");return;}
    showToast("Requesting your location permission...");
    navigator.geolocation.getCurrentPosition(pos=>{ecoMapLocation={lat:pos.coords.latitude,lng:pos.coords.longitude};renderEcoMap();showToast("Map updated around your location.");},err=>{showToast(err.code===1?"Location permission was denied. You can search by area instead.":"Could not get your location. Try searching by area.");},{enableHighAccuracy:true,timeout:10000,maximumAge:60000});
}
function searchEcoMapPlace(){const input=document.getElementById("ecoMapPlaceInput");const place=input?.value.trim();if(!place){showToast("Enter a city, area or landmark first.");return;}ecoMapLocation=null;const c=ecoMapCategories.find(x=>x.id===ecoMapCategory)||ecoMapCategories[0];const q=`${c.query.replace("near me","")} ${place}`;const frame=document.querySelector('iframe[title="EcoMap nearby environmental places"]');if(frame)frame.src=`https://www.google.com/maps?q=${encodeURIComponent(q)}&output=embed`;const link=content.querySelector('a[href*="google.com/maps/search"]');if(link)link.href=`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;showToast(`Showing ${c.label.toLowerCase()} near ${place}.`);}
function getEcoMapSuggestions(){try{const a=JSON.parse(localStorage.getItem("ecoquestEcoMapSuggestions")||"[]");return Array.isArray(a)?a:[];}catch(e){return[];}}
function saveEcoMapSuggestion(){const name=document.getElementById("ecoMapSuggestionName")?.value.trim(),type=document.getElementById("ecoMapSuggestionType")?.value,address=document.getElementById("ecoMapSuggestionAddress")?.value.trim(),note=document.getElementById("ecoMapSuggestionNote")?.value.trim();if(!name||!address){showToast("Please enter the place name and address.");return;}const a=getEcoMapSuggestions();a.unshift({name,type,address,note,createdAt:new Date().toISOString()});localStorage.setItem("ecoquestEcoMapSuggestions",JSON.stringify(a));renderEcoMap();showToast("Your location suggestion has been saved in this browser.");}
function deleteEcoMapSuggestion(index){const a=getEcoMapSuggestions();if(index<0||index>=a.length)return;a.splice(index,1);localStorage.setItem("ecoquestEcoMapSuggestions",JSON.stringify(a));renderEcoMap();showToast("Suggestion removed.");}


document.addEventListener(
    "DOMContentLoaded",
    initializeEcoQuest
);

// ============================================================
// ECO TIPS LIBRARY
// ============================================================
const ecoTipsData = [
 {id:1,category:"Water",title:"Turn off the tap while brushing",body:"Wet your toothbrush, turn off the tap while brushing, then use only what you need to rinse.",action:"Try it tonight"},
 {id:2,category:"Water",title:"Fix small leaks early",body:"A dripping tap can waste water over time. Report leaks at home, school or college so they can be repaired.",action:"Check one tap"},
 {id:3,category:"Energy",title:"Switch off unused lights",body:"Turn off lights, fans and equipment when a room is empty, where it is safe and practical.",action:"Check your room"},
 {id:4,category:"Energy",title:"Use daylight when possible",body:"Open curtains or blinds during the day instead of switching on lights when natural light is enough.",action:"Try tomorrow"},
 {id:5,category:"Waste",title:"Carry a reusable bottle",body:"Keep a refillable bottle with you to reduce the need for single-use drink bottles.",action:"Pack your bottle"},
 {id:6,category:"Waste",title:"Separate waste correctly",body:"Keep recyclable, organic and residual waste separate according to your local collection rules.",action:"Set up labelled bins"},
 {id:7,category:"Waste",title:"Choose reusable bags",body:"Keep a foldable bag in your backpack so you are ready when shopping or carrying items.",action:"Keep one in your bag"},
 {id:8,category:"Nature",title:"Grow a suitable native plant",body:"Choose a native plant suited to your local climate and available space. Learn its watering and care needs first.",action:"Research a native plant"},
 {id:9,category:"Nature",title:"Protect local wildlife",body:"Do not disturb nests or wild animals. Keep outdoor spaces clean and observe wildlife from a respectful distance.",action:"Observe without disturbing"},
 {id:10,category:"Transport",title:"Combine nearby errands",body:"When practical, combine nearby trips or walk, cycle, carpool or use public transport to reduce separate journeys.",action:"Plan one combined trip"},
 {id:11,category:"Food",title:"Plan meals to reduce food waste",body:"Check what you already have, plan portions and store food properly to help prevent avoidable waste.",action:"Plan your next meal"},
 {id:12,category:"Food",title:"Try a seasonal local ingredient",body:"When available and affordable, choose seasonal produce from local sources and avoid buying more than you can use.",action:"Explore a seasonal option"}
];
function getEcoTipBookmarks(){try{const x=JSON.parse(localStorage.getItem("ecoquestTipBookmarks")||"[]");return Array.isArray(x)?x:[];}catch(e){return[];}}
function renderEcoTips(){
 const bookmarks=getEcoTipBookmarks();
 content.innerHTML=`<div class="fade-in">
  <button class="btn btn-secondary mb-20" onclick="navigateTo('dashboard')"><i class="fa-solid fa-arrow-left"></i> Back to Dashboard</button>
  <section class="welcome-card"><div class="welcome-content"><span class="badge badge-green">SMALL CHANGES ADD UP</span><h1>💡 Eco Tips Library</h1><p>Simple, practical ideas to make everyday habits more sustainable. Choose one action and give it a try.</p></div><div class="welcome-earth float"><div class="earth-glow"></div><div class="earth-orbit"></div><div class="earth"></div></div></section>
  <div class="card mb-20"><div class="grid grid-2"><input id="ecoTipSearch" class="form-control" placeholder="Search tips..." oninput="filterEcoTips()"><select id="ecoTipCategory" class="form-control" onchange="filterEcoTips()"><option value="all">All categories</option>${[...new Set(ecoTipsData.map(t=>t.category))].map(c=>`<option value="${c}">${c}</option>`).join("")}</select></div><p class="text-secondary mt-10" style="font-size:13px;">${bookmarks.length} saved tip${bookmarks.length===1?'':'s'} · Save ideas you want to revisit.</p></div>
  <div id="ecoTipsList" class="grid grid-2">${ecoTipsData.map(t=>ecoTipCard(t,bookmarks)).join("")}</div>
  <p class="text-secondary mt-15" style="font-size:12px;">These are general educational suggestions. Follow local waste, water, wildlife and safety guidance where you live. Bookmarks are stored in this browser only.</p>
 </div>`;
}
function ecoTipCard(t,bookmarks){const saved=bookmarks.includes(t.id);return `<article class="card" data-eco-tip="${t.id}" data-category="${t.category}" style="display:flex;flex-direction:column;gap:10px;"><div class="flex-between"><span class="badge badge-green">${t.category}</span><button class="btn btn-secondary btn-sm" aria-label="${saved?'Remove bookmark':'Bookmark tip'}" onclick="toggleEcoTipBookmark(${t.id})">${saved?'★ Saved':'☆ Save'}</button></div><h3>${t.title}</h3><p class="text-secondary" style="font-size:14px;line-height:1.6;">${t.body}</p><div style="margin-top:auto;padding-top:8px;"><span style="font-size:13px;color:var(--text-secondary);">Suggested action: <strong>${t.action}</strong></span></div></article>`;}
function filterEcoTips(){const q=(document.getElementById("ecoTipSearch")?.value||"").toLowerCase().trim(),cat=document.getElementById("ecoTipCategory")?.value||"all",bookmarks=getEcoTipBookmarks();const filtered=ecoTipsData.filter(t=>(cat==="all"||t.category===cat)&&`${t.title} ${t.body} ${t.category}`.toLowerCase().includes(q));const list=document.getElementById("ecoTipsList");if(list)list.innerHTML=filtered.length?filtered.map(t=>ecoTipCard(t,bookmarks)).join(""):`<div class="card"><p class="text-secondary">No tips match your search. Try another word or category.</p></div>`;}
function toggleEcoTipBookmark(id){const saved=getEcoTipBookmarks();const next=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];localStorage.setItem("ecoquestTipBookmarks",JSON.stringify(next));filterEcoTips();showToast(next.includes(id)?"Tip bookmarked.":"Bookmark removed.");}

