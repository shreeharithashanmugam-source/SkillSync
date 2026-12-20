
// ==========================================
// SKILLSYNC - FREE CAREER ANALYSIS SYSTEM
// No API required
// ==========================================

// Resume Analyzer elements
const resumeInput = document.getElementById("resume");
const jobRoleInput = document.getElementById("jobRole");
const analyzeBtn = document.getElementById("analyzeBtn");
const statusText = document.getElementById("status");
const resultDiv = document.getElementById("result");

// Skill Gap elements
const currentSkillsInput = document.getElementById("currentSkills");
const targetSkillRole = document.getElementById("targetSkillRole");
const skillGapBtn = document.getElementById("skillGapBtn");
const skillGapStatus = document.getElementById("skillGapStatus");
const skillGapResult = document.getElementById("skillGapResult");

// Roadmap elements
const roadmapRole = document.getElementById("roadmapRole");
const roadmapBtn = document.getElementById("roadmapBtn");
const roadmapResult = document.getElementById("roadmapResult");

// Reports
const reportsList = document.getElementById("reportsList");

// PDF.js setup
if (window.pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

// ==========================================
// JOB ROLE SKILL DATABASE
// ==========================================

const roleSkills = {
    "java developer": [
        "Java", "OOP", "SQL", "DBMS", "Spring Boot",
        "HTML", "CSS", "JavaScript", "Git", "Problem Solving"
    ],

    "web developer": [
        "HTML", "CSS", "JavaScript", "React",
        "Node.js", "SQL", "Git", "Responsive Design"
    ],

    "software engineer": [
        "Java", "Python", "DSA", "OOP", "DBMS",
        "SQL", "Git", "Problem Solving", "Algorithms"
    ],

    "data analyst": [
        "Python", "SQL", "Excel", "Statistics",
        "Power BI", "Data Visualization", "Pandas"
    ],

    "electrical engineer": [
        "Electrical Machines", "Power Systems",
        "Power Electronics", "Circuit Analysis",
        "MATLAB", "PLC", "Embedded Systems",
        "Control Systems", "Electrical Measurements"
    ]
};

// ==========================================
// LEARNING ROADMAP DATABASE
// ==========================================

const learningPlans = {
    "java developer": [
        "Revise Java fundamentals and syntax",
        "Learn Object Oriented Programming",
        "Practice Arrays and Strings",
        "Learn DSA and problem solving",
        "Study SQL and DBMS",
        "Learn Spring Boot basics",
        "Understand Git and GitHub",
        "Build a Java mini project"
    ],

    "web developer": [
        "Learn HTML fundamentals",
        "Practice CSS and responsive design",
        "Learn JavaScript basics",
        "Understand DOM manipulation",
        "Learn React fundamentals",
        "Study Node.js and APIs",
        "Learn Git and GitHub",
        "Build a responsive website"
    ],

    "software engineer": [
        "Learn programming fundamentals",
        "Practice OOP concepts",
        "Study Arrays, Strings and Linked Lists",
        "Learn Sorting and Searching",
        "Practice DSA problems",
        "Study DBMS and SQL",
        "Understand Git and GitHub",
        "Build a software project"
    ],

    "data analyst": [
        "Learn Excel fundamentals",
        "Study Statistics basics",
        "Learn Python programming",
        "Practice Pandas and NumPy",
        "Learn SQL queries",
        "Study Power BI",
        "Practice data visualization",
        "Create a data analysis project"
    ],

    "electrical engineer": [
        "Revise Basic Electrical Engineering",
        "Study Electrical Machines",
        "Learn Power Systems",
        "Study Power Electronics",
        "Practice Circuit Analysis",
        "Learn MATLAB basics",
        "Study Control Systems",
        "Build an electrical mini project"
    ]
};

// ==========================================
// COMMON FUNCTIONS
// ==========================================

function normalizeRole(role) {
    const value = (role || "").toLowerCase();

    return Object.keys(roleSkills).find(key =>
        value.includes(key) || key.includes(value)
    ) || "software engineer";
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function findSkills(text, skills) {
    const lowerText = text.toLowerCase();

    return skills.filter(skill => {
        const pattern = skill.toLowerCase();
        const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        return new RegExp(
            `(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`,
            "i"
        ).test(lowerText);
    });
}

function saveReport(title, content) {
    const reports = JSON.parse(
        localStorage.getItem("skillSyncReports") || "[]"
    );

    reports.unshift({
        title,
        content,
        date: new Date().toLocaleString()
    });

    localStorage.setItem(
        "skillSyncReports",
        JSON.stringify(reports.slice(0, 20))
    );

    loadReports();
}

function loadReports() {
    if (!reportsList) return;

    const reports = JSON.parse(
        localStorage.getItem("skillSyncReports") || "[]"
    );

    if (reports.length === 0) {
        reportsList.innerHTML =
            "<p>No reports yet. Complete an analysis to see your reports here.</p>";
        return;
    }

    reportsList.innerHTML = reports.map(report => `
        <div class="analyzer-card">
            <h3>${escapeHTML(report.title)}</h3>
            <p>${escapeHTML(report.date)}</p>
            <p>${escapeHTML(report.content)}</p>
        </div>
    `).join("");
}

// ==========================================
// PDF TEXT EXTRACTION
// ==========================================

async function extractPDFText(file) {
    if (!window.pdfjsLib) {
        throw new Error("PDF reader not loaded. Refresh the page.");
    }

    const buffer = await file.arrayBuffer();

    const pdf = await pdfjsLib.getDocument({
        data: new Uint8Array(buffer)
    }).promise;

    let text = "";

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();

        text += content.items.map(item => item.str).join(" ") + "\n";
    }

    return text;
}

// ==========================================
// RESUME ANALYZER
// ==========================================

if (analyzeBtn) {
    analyzeBtn.addEventListener("click", async () => {
        const file = resumeInput.files[0];
        const role = normalizeRole(jobRoleInput.value);

        if (!file) {
            statusText.textContent = "Please upload your resume!";
            return;
        }

        try {
            analyzeBtn.disabled = true;
            statusText.textContent = "Reading your resume...";
            resultDiv.innerHTML = "";

            const name = file.name.toLowerCase();
            let resumeText = "";

            if (name.endsWith(".txt")) {
                resumeText = await file.text();
            } else if (name.endsWith(".pdf")) {
                resumeText = await extractPDFText(file);
            } else {
                throw new Error("Please upload a TXT or PDF file.");
            }

            if (!resumeText.trim()) {
                throw new Error("No readable text found in this file.");
            }

            const requiredSkills = roleSkills[role];
            const foundSkills = findSkills(resumeText, requiredSkills);
            const missingSkills = requiredSkills.filter(
                skill => !foundSkills.includes(skill)
            );

            const score = Math.round(
                (foundSkills.length / requiredSkills.length) * 100
            );

            const strengths = foundSkills.length
                ? foundSkills.join(", ")
                : "Add relevant technical skills to your resume.";

            const improvements = missingSkills.length
                ? missingSkills.join(", ")
                : "Keep improving your skills with projects and practice.";


const foundSkillsHTML = foundSkills.length
    ? foundSkills.map(skill => `
        <span class="skill-chip found-chip">
            <span>✓</span> ${escapeHTML(skill)}
        </span>
    `).join("")
    : `<p class="empty-message">No matching skills found.</p>`;

const missingSkillsHTML = missingSkills.length
    ? missingSkills.map(skill => `
        <span class="skill-chip missing-chip">
            <span>＋</span> ${escapeHTML(skill)}
        </span>
    `).join("")
    : `<p class="empty-message">Great! All listed skills found.</p>`;

const result = `
    <div class="analysis-dashboard">

        <div class="analysis-heading">
            <span class="analysis-label">RESUME INSIGHTS</span>
            <h2>Your Resume Analysis</h2>
            <p>Here is your career readiness overview.</p>
        </div>

        <div class="score-card">
            <div class="score-circle" style="--score: ${score}%">
                <div class="score-inner">
                    <strong>${score}%</strong>
                    <span>Match Score</span>
                </div>
            </div>
            <div class="score-description">
                <h3>Role Compatibility</h3>
                <p>Your resume matches ${score}% of the predefined skills for ${escapeHTML(role)}.</p>
            </div>
        </div>

        <div class="analysis-grid">

            <div class="analysis-box">
                <div class="box-heading">
                    <span class="box-icon">✓</span>
                    <h3>Skills Found</h3>
                </div>
                <div class="skill-list">
                    ${foundSkillsHTML}
                </div>
                <p class="box-footer">${foundSkills.length} skills identified</p>
            </div>

            <div class="analysis-box">
                <div class="box-heading">
                    <span class="box-icon missing-icon">＋</span>
                    <h3>Missing Skills</h3>
                </div>
                <div class="skill-list">
                    ${missingSkillsHTML}
                </div>
                <p class="box-footer">${missingSkills.length} skills to learn</p>
            </div>

        </div>

        <div class="insight-card strength-card">
            <div class="insight-heading">
                <span>✦</span>
                <h3>Resume Strengths</h3>
            </div>
            <p>
                ${foundSkills.length
                    ? `Your resume includes ${escapeHTML(foundSkills.join(", "))}. These are relevant skills for your selected role.`
                    : "Start adding relevant technical skills and project experience to your resume."}
            </p>
        </div>

        <div class="insight-card improvement-card">
            <div class="insight-heading">
                <span>↗</span>
                <h3>Areas to Improve</h3>
            </div>
            <p>
                ${missingSkills.length
                    ? `Focus on developing ${escapeHTML(missingSkills.join(", "))}. Adding practical projects using these skills can strengthen your resume.`
                    : "Continue improving your technical knowledge and build practical projects."}
            </p>
        </div>

        <div class="important-note">
            <span class="note-icon">ⓘ</span>
            <div>
                <h3>Important Note</h3>
                <p>This score is based on predefined keyword matching. It is an estimated skill match, not an AI evaluation or a guarantee of job selection. Skills not explicitly mentioned in your resume may not be detected.</p>
            </div>
        </div>

    </div>
`;
            resultDiv.innerHTML = result;
            statusText.textContent = "Resume analysis completed!";

            saveReport(
                "Resume Analysis - " + role,
                "Match Score: " + score + "%"
            );

        } catch (error) {
            statusText.textContent = "Something went wrong!";
            resultDiv.textContent = error.message;

        } finally {
            analyzeBtn.disabled = false;
        }
    });
}

// ==========================================
// SKILL GAP ANALYZER
// ==========================================

if (skillGapBtn) {
    skillGapBtn.addEventListener("click", () => {
        const currentText = currentSkillsInput.value.trim();
        const role = normalizeRole(targetSkillRole.value);

        if (!currentText) {
            skillGapStatus.textContent = "Please enter your current skills!";
            return;
        }

        const requiredSkills = roleSkills[role];
        const found = findSkills(currentText, requiredSkills);

        const missing = requiredSkills.filter(
            skill => !found.includes(skill)
        );

        const score = Math.round(
            (found.length / requiredSkills.length) * 100
        );

        
skillGapResult.innerHTML = `
    <div class="skill-gap-dashboard">

        <div class="gap-heading">
            <span class="gap-label">CAREER SKILL INSIGHTS</span>
            <h2>Your Skill Gap Report</h2>
            <p>Here is your current skill compatibility overview.</p>
        </div>

        <div class="gap-score-card">
            <div class="gap-score-circle"
                 style="--gap-score: ${score}%">
                <div class="gap-score-inner">
                    <strong>${score}%</strong>
                    <span>Skill Match</span>
                </div>
            </div>

            <div class="gap-score-info">
                <h3>Career Compatibility</h3>
                <p>
                    You currently match ${score}% of the predefined
                    skills required for ${escapeHTML(role)}.
                </p>
                <div class="gap-progress">
                    <div style="width:${score}%"></div>
                </div>
            </div>
        </div>

        <div class="gap-result-grid">

            <div class="gap-result-box have-box">
                <div class="gap-box-heading">
                    <span>✓</span>
                    <h3>Skills You Have</h3>
                </div>

                <div class="gap-chips">
                    ${found.length
                        ? found.map(skill => `
                            <span class="gap-chip have-chip">
                                ✓ ${escapeHTML(skill)}
                            </span>
                        `).join("")
                        : `<p>No matching skills found.</p>`
                    }
                </div>

                <p class="gap-count">
                    ${found.length} skills identified
                </p>
            </div>

            <div class="gap-result-box need-box">
                <div class="gap-box-heading">
                    <span>＋</span>
                    <h3>Skills You Need to Learn</h3>
                </div>

                <div class="gap-chips">
                    ${missing.length
                        ? missing.map(skill => `
                            <span class="gap-chip need-chip">
                                ${escapeHTML(skill)}
                            </span>
                        `).join("")
                        : `<p>You have all listed skills!</p>`
                    }
                </div>

                <p class="gap-count">
                    ${missing.length} skills to learn
                </p>
            </div>

        </div>

        <div class="gap-tip">
            <h3>✦ Recommended Next Step</h3>
            <p>
                ${missing.length
                    ? `Start learning ${escapeHTML(missing[0])} and gradually work through your remaining skill gaps.`
                    : "Great progress! Continue practising and build projects to strengthen your skills."
                }
            </p>
        </div>

        <div class="gap-note">
            <strong>ⓘ Important Note</strong>
            <p>This result uses predefined keyword matching. It is an estimated skill match, not an AI evaluation or a guarantee of job selection.</p>
        </div>

    </div>
`;

        skillGapStatus.textContent = "Skill gap analysis completed!";

        saveReport(
            "Skill Gap - " + role,
            "Skill Match: " + score + "%"
        );
    });
}

// ==========================================
// LEARNING ROADMAP
// ==========================================

if (roadmapBtn) {
    roadmapBtn.addEventListener("click", () => {
        const role = normalizeRole(roadmapRole.value);
        const plan = learningPlans[role];

        roadmapResult.innerHTML = `
            <h3>Your Learning Roadmap</h3>
            <p>Target Role: ${escapeHTML(role)}</p>

            <ol>
                ${plan.map((item, index) => `
                    <li>
                        <strong>Step ${index + 1}:</strong>
                        ${escapeHTML(item)}
                    </li>
                `).join("")}
            </ol>
        `;

        saveReport(
            "Learning Roadmap - " + role,
            plan.length + " learning steps generated."
        );
    });
}

// ==========================================
// LOAD SAVED REPORTS
// ==========================================

loadReports();

/* SIDEBAR PAGE NAVIGATION */

const pageSections = document.querySelectorAll(
    ".main-content > section"
);

function showPage(pageId) {
    pageSections.forEach(section => {
        section.style.display =
            section.id === pageId ? "block" : "none";
    });

    document.querySelectorAll(".sidebar .nav-link").forEach(link => {
        link.classList.toggle(
            "active",
            link.getAttribute("href") === "#" + pageId
        );
    });

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

document.querySelectorAll(
    ".sidebar .nav-link, .primary-link"
).forEach(link => {
    link.addEventListener("click", event => {
        const pageId = link.getAttribute("href").substring(1);

        if (document.getElementById(pageId)) {
            event.preventDefault();
            showPage(pageId);
        }
    });
});

showPage("welcome");

/* SETTINGS FUNCTIONALITY */

// Profile Settings
const profileName = document.getElementById("profileName");
const saveProfileBtn = document.getElementById("saveProfileBtn");

profileName.value = localStorage.getItem("skillSyncName") || "";

saveProfileBtn.addEventListener("click", () => {
    const name = profileName.value.trim();

    if (name === "") {
        alert("Please enter your display name.");
        return;
    }

    localStorage.setItem("skillSyncName", name);

    const profile = document.querySelector(".profile");
    if (profile) {
        profile.textContent = name.charAt(0).toUpperCase();
    }

    alert("Profile saved successfully!");
});


// Career Preferences
const preferredRole = document.getElementById("preferredRole");
const savePreferenceBtn = document.getElementById("savePreferenceBtn");

preferredRole.value = localStorage.getItem("skillSyncPreferredRole") || "";

savePreferenceBtn.addEventListener("click", () => {
    const role = preferredRole.value;

    if (role === "") {
        alert("Please select your preferred job role.");
        return;
    }

    localStorage.setItem("skillSyncPreferredRole", role);

    alert("Career preference saved successfully!");
});



// Appearance Settings
const themeSelect = document.getElementById("themeSelect");
const saveThemeBtn = document.getElementById("saveThemeBtn");

themeSelect.value = localStorage.getItem("skillSyncTheme") || "light";

function applyTheme(theme) {
    document.body.classList.remove("dark-theme");

    if (theme === "dark") {
        document.body.classList.add("dark-theme");
    }
}

applyTheme(themeSelect.value);

saveThemeBtn.addEventListener("click", () => {
    const theme = themeSelect.value;

    localStorage.setItem("skillSyncTheme", theme);
    applyTheme(theme);

    alert("Theme applied successfully!");
});

// Data Management
const clearReportsBtn = document.getElementById("clearReportsBtn");

clearReportsBtn.addEventListener("click", () => {
    const confirmClear = confirm(
        "Are you sure you want to delete all saved reports?"
    );

    if (confirmClear) {
        localStorage.removeItem("skillSyncReports");

        if (typeof loadReports === "function") {
            loadReports();
        }

        alert("All reports cleared successfully!");
    }
});
