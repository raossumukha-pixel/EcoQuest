const OpenAI = require("openai");
require("dotenv").config();
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});


const express = require("express");
const crypto = require("crypto");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("./db");

// Exact-image reuse screening. This blocks byte-identical evidence uploads;
// it does not identify AI-generated images or edited/cropped copies.
const ensureSubmissionImageHashes = db.execute(`
    CREATE TABLE IF NOT EXISTS mission_submission_image_hashes (
        hash_id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        submission_id INT NOT NULL,
        student_id INT NOT NULL,
        image_sha256 CHAR(64) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uq_mission_image_sha256 (image_sha256),
        UNIQUE KEY uq_submission_image (submission_id)
    )
`).catch(error => {
    console.error("Could not initialize submission image screening table:", error);
});

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET;


// ===============================
// TEST SERVER
// ===============================

app.get("/", (req, res) => {
    res.json({
        message: "EcoQuest Backend is running 🌱"
    });
});


// ===============================
// AUTHENTICATION
// ===============================

function authenticateToken(req, res, next) {
    const header = req.headers.authorization;

    if (!header) {
        return res.status(401).json({
            message: "Login required"
        });
    }

    const token = header.split(" ")[1];

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({
                message: "Invalid token"
            });
        }

        req.user = user;
        next();
    });
}


// Persistent in-app notifications for each authenticated account.
const ensureNotificationsTable = db.execute(`
    CREATE TABLE IF NOT EXISTS user_notifications (
        notification_id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        title VARCHAR(160) NOT NULL,
        message VARCHAR(500) NOT NULL,
        type VARCHAR(40) NOT NULL DEFAULT 'general',
        is_read TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_user_notifications_user_date (user_id, created_at),
        INDEX idx_user_notifications_unread (user_id, is_read)
    )
`).catch(error => console.error("Could not initialize notifications table:", error));


// ========================================
// STAFF REQUEST TABLE
// ========================================

const ensureStaffRequestsTable = db.execute(`
    CREATE TABLE IF NOT EXISTS staff_registration_requests (
        request_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        full_name VARCHAR(150) NOT NULL,
        email VARCHAR(190) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        college_id INT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending',
        feedback TEXT NULL,
        reviewed_by INT NULL,
        requested_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        reviewed_at TIMESTAMP NULL DEFAULT NULL
    )
`).catch(error => {
    console.error("Could not initialize staff request table:", error);
    throw error;
});


// ========================================
// REGISTER STUDENT OR REQUEST STAFF ACCESS
// ========================================

app.post("/api/auth/register", async (req, res) => {
    try {
        await ensureStaffRequestsTable;

        const {
            fullName,
            email,
            password,
            role = "student",
            collegeId,
            collegeName
        } = req.body;

        const cleanName = String(fullName || "").trim();
        const cleanEmail = String(email || "").trim().toLowerCase();
        const requestedRole = String(role || "student").trim().toLowerCase();

        if (!cleanName || !cleanEmail || !password || (!collegeId && !collegeName)) {
            return res.status(400).json({
                message: "Please fill all registration fields."
            });
        }

        if (String(password).length < 6) {
            return res.status(400).json({
                message: "Password must be at least 6 characters."
            });
        }

        if (!["student", "teacher"].includes(requestedRole)) {
            return res.status(403).json({
                message: "Public registration is available only for students and staff requests."
            });
        }

        const [colleges] = collegeId
            ? await db.execute(
                "SELECT college_id, college_name FROM colleges WHERE college_id = ?",
                [collegeId]
            )
            : await db.execute(
                "SELECT college_id, college_name FROM colleges WHERE college_name = ?",
                [String(collegeName).trim()]
            );

        if (!colleges.length) {
            return res.status(400).json({
                message: "Selected college was not found."
            });
        }

        const selectedCollege = colleges[0];

        const [existingUsers] = await db.execute(
            "SELECT user_id FROM users WHERE email = ?",
            [cleanEmail]
        );

        if (existingUsers.length) {
            return res.status(409).json({
                message: "An account with this email already exists."
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        if (requestedRole === "teacher") {
            const [existingRequests] = await db.execute(
                `SELECT request_id FROM staff_registration_requests
                 WHERE email = ? AND status = 'pending'`,
                [cleanEmail]
            );

            if (existingRequests.length) {
                return res.status(409).json({
                    message: "A staff access request for this email is already pending."
                });
            }

            await db.execute(
                `INSERT INTO staff_registration_requests
                 (full_name, email, password_hash, college_id, status)
                 VALUES (?, ?, ?, ?, 'pending')`,
                [cleanName, cleanEmail, passwordHash, selectedCollege.college_id]
            );

            return res.status(201).json({
                success: true,
                requestPending: true,
                message: "Staff request submitted. You can log in after a college administrator approves it."
            });
        }

        const [result] = await db.execute(
            `INSERT INTO users
             (full_name, email, password, role, college_id)
             VALUES (?, ?, ?, 'student', ?)`,
            [cleanName, cleanEmail, passwordHash, selectedCollege.college_id]
        );

        return res.status(201).json({
            success: true,
            message: "Student registration successful!",
            userId: result.insertId
        });

    } catch (error) {
        console.error("Registration error:", error);
        return res.status(500).json({
            message: "Registration failed. Please try again."
        });
    }
});



// ===============================
// LOGIN
// ===============================

app.post("/api/auth/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        const [users] = await db.execute(
        `SELECT users.*, colleges.college_name
        FROM users
        LEFT JOIN colleges
        ON users.college_id = colleges.college_id
        WHERE users.email = ?`,
        [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const user = users[0];

        const match = await bcrypt.compare(
            password,
            user.password
        );

        if (!match) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
        {
            userId: user.user_id,
            role: user.role,
            collegeId: user.college_id
        },
        JWT_SECRET,
        { expiresIn: "7d" }
        );

        delete user.password;

        res.json({
            message: "Login successful",
            token,
            user
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Login failed"
        });
    }
});


// ========================================
// ADMIN: LIST PENDING STAFF REQUESTS
// ========================================

app.get(
    "/api/staff-requests/pending",
    authenticateToken,
    async (req, res) => {
        try {
            await ensureStaffRequestsTable;

            const role = String(req.user.role || "").toLowerCase();
            if (!["college_admin", "super_admin"].includes(role)) {
                return res.status(403).json({
                    message: "Only college administrators can review staff requests."
                });
            }

            let query = `
                SELECT
                    sr.request_id,
                    sr.full_name,
                    sr.email,
                    sr.status,
                    sr.requested_at,
                    sr.college_id,
                    c.college_name
                FROM staff_registration_requests sr
                JOIN colleges c ON c.college_id = sr.college_id
                WHERE sr.status = 'pending'
            `;
            const params = [];

            if (role === "college_admin") {
                query += " AND sr.college_id = ?";
                params.push(req.user.collegeId);
            }

            query += " ORDER BY sr.requested_at ASC";

            const [requests] = await db.execute(query, params);
            res.json(requests);
        } catch (error) {
            console.error("Staff request list error:", error);
            res.status(500).json({
                message: "Unable to fetch staff requests."
            });
        }
    }
);


// ========================================
// ADMIN: APPROVE OR REJECT STAFF REQUEST
// ========================================

app.post(
    "/api/staff-requests/:id/:action",
    authenticateToken,
    async (req, res) => {
        let connection;

        try {
            await ensureStaffRequestsTable;

            const role = String(req.user.role || "").toLowerCase();
            if (!["college_admin", "super_admin"].includes(role)) {
                return res.status(403).json({
                    message: "Only college administrators can review staff requests."
                });
            }

            const requestId = Number(req.params.id);
            const action = String(req.params.action || "").toLowerCase();
            const feedback = String(req.body.feedback || "").trim();

            if (!Number.isInteger(requestId) || requestId <= 0 ||
                !["approve", "reject"].includes(action)) {
                return res.status(400).json({
                    message: "Invalid staff request action."
                });
            }

            if (action === "reject" && !feedback) {
                return res.status(400).json({
                    message: "A rejection reason is required."
                });
            }

            connection = await db.getConnection();
            await connection.beginTransaction();

            const [rows] = await connection.execute(
                `SELECT * FROM staff_registration_requests
                 WHERE request_id = ?
                 FOR UPDATE`,
                [requestId]
            );

            if (!rows.length || rows[0].status !== "pending") {
                await connection.rollback();
                return res.status(404).json({
                    message: "Pending staff request not found."
                });
            }

            const request = rows[0];

            if (role === "college_admin" &&
                Number(request.college_id) !== Number(req.user.collegeId)) {
                await connection.rollback();
                return res.status(403).json({
                    message: "You can only review requests from your own college."
                });
            }

            if (action === "approve") {
                const [existing] = await connection.execute(
                    "SELECT user_id FROM users WHERE email = ?",
                    [request.email]
                );

                if (existing.length) {
                    await connection.rollback();
                    return res.status(409).json({
                        message: "An account with this email already exists."
                    });
                }

                await connection.execute(
                    `INSERT INTO users
                     (full_name, email, password, role, college_id)
                     VALUES (?, ?, ?, 'teacher', ?)`,
                    [
                        request.full_name,
                        request.email,
                        request.password_hash,
                        request.college_id
                    ]
                );
            }

            await connection.execute(
                `UPDATE staff_registration_requests
                 SET status = ?, feedback = ?, reviewed_by = ?, reviewed_at = NOW()
                 WHERE request_id = ?`,
                [
                    action === "approve" ? "approved" : "rejected",
                    feedback,
                    req.user.userId,
                    requestId
                ]
            );

            await connection.commit();

            res.json({
                success: true,
                message: action === "approve"
                    ? "Staff request approved. The user can now log in as a teacher."
                    : "Staff request rejected."
            });
        } catch (error) {
            if (connection) await connection.rollback();
            console.error("Staff request review error:", error);
            res.status(500).json({
                message: "Unable to review staff request."
            });
        } finally {
            if (connection) connection.release();
        }
    }
);


// ===============================
// GET COLLEGES
// ===============================

app.get("/api/colleges", async (req, res) => {
    try {
        const [colleges] = await db.execute(
            "SELECT * FROM colleges"
        );

        res.json(colleges);

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch colleges"
        });
    }
});


// ===============================
// GET MISSIONS
// ===============================

app.get("/api/missions", async (req, res) => {
    try {
        const [missions] = await db.execute(
            "SELECT * FROM missions"
        );

        res.json(missions);

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch missions"
        });
    }
});
// ========================================
// SAVE AI-GENERATED MISSION
// ========================================

app.post("/api/missions/ai-save", async (req, res) => {
    try {
        const {
            title,
            description,
            category,
            points,
            difficulty
        } = req.body;

        // Validate required fields
        if (!title || !description) {
            return res.status(400).json({
                success: false,
                message: "Mission title and description are required."
            });
        }

        // Validate points
        const missionPoints = Number(points) || 20;

        if (missionPoints < 10 || missionPoints > 100) {
            return res.status(400).json({
                success: false,
                message: "Mission points must be between 10 and 100."
            });
        }

        // Validate difficulty
        const validDifficulties = ["Easy", "Medium", "Hard"];

        const missionDifficulty =
            validDifficulties.includes(difficulty)
                ? difficulty
                : "Easy";

        // Save mission in database
        const [result] = await db.query(
            `INSERT INTO missions
            (
                title,
                description,
                category,
                points,
                difficulty,
                is_ai_generated,
                approval_status
            )
            VALUES (?, ?, ?, ?, ?, 1, 'Pending')`,
            [
                title.trim(),
                description.trim(),
                category || "Environment",
                missionPoints,
                missionDifficulty
            ]
        );

        res.status(201).json({
            success: true,
            message: "AI mission saved successfully and sent for approval!",
            missionId: result.insertId
        });

    } catch (error) {

        console.error("AI mission save error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to save AI mission."
        });
    }
});


// ===============================
// SUBMIT MISSION
// ===============================

app.post("/api/submissions", authenticateToken, async (req, res) => {
    try {
        const role = String(req.user.role || "").toLowerCase();

        if (role !== "student") {
            return res.status(403).json({
                message: "Only student accounts can submit missions."
            });
        }

        const missionId = Number(req.body.missionId);
        const description = String(req.body.description || "").trim();
        const proofImage = req.body.proofImage || null;

        if (!Number.isInteger(missionId) || missionId <= 0) {
            return res.status(400).json({
                message: "A valid mission must be selected."
            });
        }

        if (!description) {
            return res.status(400).json({
                message: "Please describe the activity you completed."
            });
        }

        if (typeof proofImage !== "string" ||
            !/^data:image\/(png|jpe?g|webp);base64,/i.test(proofImage)) {
            return res.status(400).json({
                message: "Please upload valid image evidence (PNG, JPG or WEBP)."
            });
        }

        await ensureSubmissionImageHashes;
        const imageBase64 = proofImage.substring(proofImage.indexOf(",") + 1);
        const imageBuffer = Buffer.from(imageBase64, "base64");

        // Simple provenance check: reject files that explicitly contain common
        // AI-generator metadata markers. This is NOT visual AI detection and
        // cannot identify generated images whose metadata has been stripped.
        const metadataText = imageBuffer.toString("latin1");
        const aiMetadataMarkers = /(?:Midjourney|Stable Diffusion|ComfyUI|DALL[- ]?E|Adobe Firefly|Generative Fill|NovelAI)/i;
        if (aiMetadataMarkers.test(metadataText)) {
            return res.status(422).json({
                code: "AI_GENERATOR_METADATA_DETECTED",
                message: "This image contains metadata identifying an AI image generator. Please upload an original photo taken for this mission."
            });
        }

        const imageHash = crypto
            .createHash("sha256")
            .update(imageBuffer)
            .digest("hex");

        const [duplicateImages] = await db.execute(
            `SELECT submission_id FROM mission_submission_image_hashes
             WHERE image_sha256 = ? LIMIT 1`,
            [imageHash]
        );

        if (duplicateImages.length) {
            return res.status(409).json({
                code: "DUPLICATE_EVIDENCE_IMAGE",
                message: "This exact image has already been submitted as mission evidence. Please upload your own original photo."
            });
        }

        const [missionRows] = await db.execute(
            "SELECT mission_id FROM missions WHERE mission_id = ?",
            [missionId]
        );

        if (!missionRows.length) {
            return res.status(404).json({
                message: "The selected mission was not found."
            });
        }

        // A student may submit again only after the latest attempt was rejected.
        const [previousRows] = await db.execute(
            `SELECT status
             FROM mission_submissions
             WHERE student_id = ? AND mission_id = ?
             ORDER BY submitted_at DESC, submission_id DESC
             LIMIT 1`,
            [req.user.userId, missionId]
        );

        if (previousRows.length) {
            const previousStatus = String(previousRows[0].status || "").toLowerCase();

            if (previousStatus === "pending" || previousStatus === "submitted") {
                return res.status(409).json({
                    message: "This mission is already awaiting teacher verification."
                });
            }

            if (previousStatus === "approved") {
                return res.status(409).json({
                    message: "This mission has already been approved and completed."
                });
            }

            if (previousStatus !== "rejected") {
                return res.status(409).json({
                    message: "This mission cannot be submitted again in its current status."
                });
            }
        }

        const [result] = await db.execute(
            `INSERT INTO mission_submissions
             (student_id, mission_id, description, proof_image, status)
             VALUES (?, ?, ?, ?, 'pending')`,
            [req.user.userId, missionId, description, proofImage]
        );

        try {
            await db.execute(
                `INSERT INTO mission_submission_image_hashes
                 (submission_id, student_id, image_sha256)
                 VALUES (?, ?, ?)`,
                [result.insertId, req.user.userId, imageHash]
            );
        } catch (hashError) {
            if (hashError && hashError.code === "ER_DUP_ENTRY") {
                await db.execute("DELETE FROM mission_submissions WHERE submission_id = ?", [result.insertId]);
                return res.status(409).json({
                    code: "DUPLICATE_EVIDENCE_IMAGE",
                    message: "This exact image has already been submitted as mission evidence. Please upload your own original photo."
                });
            }
            throw hashError;
        }

        return res.status(201).json({
            success: true,
            message: previousRows.length
                ? "Corrected mission resubmitted for verification!"
                : "Mission submitted for verification!",
            submissionId: result.insertId
        });

    } catch (error) {
        console.error("Mission submission error:", error);

        return res.status(500).json({
            message: "Submission failed. Please try again."
        });
    }
});

// ===============================
// MY SUBMISSIONS
// ===============================

app.get("/api/submissions/my", authenticateToken, async (req, res) => {
    try {
        const [submissions] = await db.execute(
        `SELECT
            mission_submissions.*,
            missions.title,
            missions.points
        FROM mission_submissions
        JOIN missions
        ON mission_submissions.mission_id = missions.mission_id
        WHERE student_id = ?
        ORDER BY submitted_at DESC`,
        [req.user.userId]
        );

        res.json(submissions);

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch submissions"
        });
    }
});


// ===============================
// STUDENT LEADERBOARD
// ===============================


app.get("/api/leaderboard/students", async (req, res) => {
    try {
        const [students] = await db.execute(
            `SELECT
                users.user_id,
                users.full_name,
                users.points,
                users.level,
                users.college_id,
                colleges.college_name
            FROM users
            LEFT JOIN colleges
                ON users.college_id = colleges.college_id
            WHERE users.role = 'student'
            ORDER BY users.points DESC`
        );

        res.json(students);

    } catch (error) {
        console.error("Student leaderboard error:", error);

        res.status(500).json({
            message: "Unable to fetch leaderboard"
        });
    }
});



// ===============================
// COLLEGE LEADERBOARD
// ===============================

app.get("/api/leaderboard/colleges", async (req, res) => {
    try {
        const [colleges] = await db.execute(
        `SELECT
            c.college_id,
            c.college_name,
            COUNT(u.user_id) AS student_count,
            COALESCE(SUM(u.points), 0) AS total_points
        FROM colleges c
        LEFT JOIN users u
            ON u.college_id = c.college_id
            AND u.role = 'student'
        GROUP BY c.college_id, c.college_name
        ORDER BY total_points DESC, c.college_name ASC`
        );

        res.json(colleges);

    } catch (error) {
        res.status(500).json({
            message: "Unable to fetch college leaderboard"
        });
    }
});

// ========================================
// ECOGUIDE AI CHATBOT
// ========================================

app.post("/api/ecoguide/chat", async (req, res) => {
    try {
        const { message, history = [] } = req.body;

        // Validate message
        if (!message || typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please enter a message."
            });
        }

        // Prevent excessively long requests
        if (message.length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Your message is too long. Please keep it under 2000 characters."
            });
        }

        // Generate AI response
        const response = await openai.responses.create({
           model: "gpt-6-luna",

            instructions: `
You are EcoGuide, the AI environmental assistant inside EcoQuest,
a gamified environmental education platform for students.

Your responsibilities:

1. Explain environmental topics in simple language.
2. Help students understand sustainability.
3. Suggest practical environmental activities.
4. Help students understand EcoQuest missions.
5. Encourage responsible environmental behavior.
6. Explain waste management, recycling, pollution,
   climate change, biodiversity, water conservation,
   renewable energy and carbon footprints.
7. Be friendly, encouraging and student-friendly.
8. Use emojis occasionally, but don't overuse them.
9. Give practical answers that students can actually follow.
10. Keep answers clear and reasonably concise.

If a student asks for an environmental mission idea,
give actionable steps and suggest how they could document
their activity for EcoQuest verification.

Do not claim that you verified or awarded points for a mission.
Mission verification and points are handled by EcoQuest.

If the question is unrelated to environmental education,
you may answer briefly, but gently guide the conversation
back toward EcoQuest or environmental learning.


MISSION ASSISTANT MODE:

When a student asks for an environmental activity or mission:

1. Give the mission a short, attractive title.
2. Explain the objective.
3. Provide 3-5 practical steps.
4. Explain what evidence the student should submit
   (photo, video, description, etc.).
5. Suggest an estimated difficulty level:
   Easy, Medium, or Hard.
6. Suggest an estimated duration.
7. Suggest a reasonable point reward between 10 and 100.
8. Explain the environmental impact.
9. Make missions realistic for college students.
10. Never claim that a mission has been officially created,
    approved, verified, or awarded points.

Use this format when suggesting a mission:

🌱 Mission Title

🎯 Objective:
...

📝 Steps:
1. ...
2. ...
3. ...

📸 Proof Required:
...

⏱️ Duration:
...

⭐ Suggested Points:
...

🌍 Impact:
...
`,

            input: [
    ...history.slice(-10),
    {
        role: "user",
        content: message.trim()
    }
]
        });

        res.json({
            success: true,
            reply: response.output_text
        });

    } catch (error) {

        console.error("EcoGuide AI error:", error);

        res.status(500).json({
            success: false,
            message: "EcoGuide is temporarily unavailable. Please try again."
        });
    }
});





// ========================================
// TEACHER: GET PENDING SUBMISSIONS
// ========================================

app.get(
    "/api/submissions/pending",
    authenticateToken,
    async (req, res) => {
        try {
            const role = String(req.user.role || "").toLowerCase();
            const allowedRoles = ["teacher", "college_admin", "super_admin"];

            if (!allowedRoles.includes(role)) {
                return res.status(403).json({
                    message: "Only teachers and administrators can review submissions."
                });
            }

            let query = `
                SELECT
                    ms.submission_id,
                    ms.student_id,
                    ms.mission_id,
                    ms.description,
                    ms.proof_image,
                    ms.status,
                    ms.submitted_at,
                    u.full_name AS student_name,
                    u.email AS student_email,
                    u.college_id,
                    c.college_name,
                    m.title AS mission_title,
                    m.points AS mission_points
                FROM mission_submissions ms
                JOIN users u ON ms.student_id = u.user_id
                LEFT JOIN colleges c ON u.college_id = c.college_id
                JOIN missions m ON ms.mission_id = m.mission_id
                WHERE LOWER(ms.status) = 'pending'
            `;
            const params = [];

            // Teachers and college admins are restricted to their own college.
            // Only super_admin can review submissions across all colleges.
            if (role !== "super_admin") {
                if (!req.user.collegeId) {
                    return res.status(403).json({
                        message: "Your account is not linked to a college."
                    });
                }
                query += " AND u.college_id = ?";
                params.push(req.user.collegeId);
            }

            query += " ORDER BY ms.submitted_at ASC, ms.submission_id ASC";

            const [submissions] = await db.execute(query, params);
            return res.json(submissions);

        } catch (error) {
            console.error("Pending submissions error:", error);

            return res.status(500).json({
                message: "Unable to fetch pending submissions."
            });
        }
    }
);

// ========================================
// TEACHER: VERIFY MISSION SUBMISSION
// ========================================

app.post(
    "/api/submissions/:id/verify",
    authenticateToken,
    async (req, res) => {
        const role = String(req.user.role || "").toLowerCase();
        const allowedRoles = ["teacher", "college_admin", "super_admin"];

        if (!allowedRoles.includes(role)) {
            return res.status(403).json({
                message: "Teacher verification access is required."
            });
        }

        const submissionId = Number(req.params.id);
        const status = String(req.body.status || "").toLowerCase();
        const feedback = String(req.body.feedback || "").trim();

        if (!Number.isInteger(submissionId) || submissionId <= 0) {
            return res.status(400).json({
                message: "Invalid submission ID."
            });
        }

        if (!["approved", "rejected"].includes(status)) {
            return res.status(400).json({
                message: "Status must be approved or rejected."
            });
        }

        if (status === "rejected" && !feedback) {
            return res.status(400).json({
                message: "Please provide a reason for rejecting this submission."
            });
        }

        let connection;

        try {
            connection = await db.getConnection();
            await connection.beginTransaction();

            const [rows] = await connection.execute(
                `SELECT
                    ms.submission_id,
                    ms.student_id,
                    ms.mission_id,
                    ms.status,
                    m.points,
                    u.college_id
                 FROM mission_submissions ms
                 JOIN missions m ON ms.mission_id = m.mission_id
                 JOIN users u ON ms.student_id = u.user_id
                 WHERE ms.submission_id = ?
                 FOR UPDATE`,
                [submissionId]
            );

            if (!rows.length) {
                await connection.rollback();
                return res.status(404).json({
                    message: "Submission not found."
                });
            }

            const submission = rows[0];

            if (String(submission.status || "").toLowerCase() !== "pending") {
                await connection.rollback();
                return res.status(409).json({
                    message: "This submission has already been reviewed."
                });
            }

            // College-scoped reviewers cannot review another college's student.
            if (role !== "super_admin" &&
                Number(submission.college_id) !== Number(req.user.collegeId)) {
                await connection.rollback();
                return res.status(403).json({
                    message: "You can only review submissions from your own college."
                });
            }

            await connection.execute(
                `UPDATE mission_submissions
                 SET status = ?,
                     teacher_feedback = ?,
                     verified_by = ?,
                     verified_at = NOW()
                 WHERE submission_id = ?`,
                [status, feedback, req.user.userId, submissionId]
            );

            await connection.execute(
                `INSERT INTO user_notifications (user_id, title, message, type)
                 VALUES (?, ?, ?, 'mission_review')`,
                [
                    submission.student_id,
                    status === "approved" ? "Mission approved!" : "Mission submission needs changes",
                    status === "approved"
                        ? `Your mission was approved. ${Number(submission.points) || 0} Eco Points have been awarded.`
                        : (feedback || "Your teacher has requested changes to your submission.")
                ]
            );

            // Points are awarded once, and only after an approved review.
            if (status === "approved") {
                const points = Math.max(0, Number(submission.points) || 0);

                if (points > 0) {
                    await connection.execute(
                        `UPDATE users
                         SET points = COALESCE(points, 0) + ?
                         WHERE user_id = ? AND role = 'student'`,
                        [points, submission.student_id]
                    );

                    if (submission.college_id) {
                        await connection.execute(
                            `UPDATE colleges
                             SET total_points = COALESCE(total_points, 0) + ?
                             WHERE college_id = ?`,
                            [points, submission.college_id]
                        );
                    }
                }
            }

            await connection.commit();

            return res.json({
                success: true,
                message: status === "approved"
                    ? `Mission approved! ${Number(submission.points) || 0} points awarded 🌱`
                    : "Mission rejected. The student can review your feedback and resubmit.",
                status
            });

        } catch (error) {
            if (connection) {
                try { await connection.rollback(); } catch (_) {}
            }

            console.error("Verification error:", error);

            return res.status(500).json({
                message: "Unable to verify submission."
            });

        } finally {
            if (connection) connection.release();
        }
    }
);



// ========================================
// CARBON FOOTPRINT ANALYZER
// Stores monthly educational estimates per logged-in student.
// ========================================

const ensureCarbonFootprintsTable = db.execute(`
    CREATE TABLE IF NOT EXISTS carbon_footprint_records (
        record_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        transport_mode VARCHAR(30) NOT NULL,
        daily_km DECIMAL(10,2) NOT NULL DEFAULT 0,
        monthly_electricity_kwh DECIMAL(10,2) NOT NULL DEFAULT 0,
        diet_type VARCHAR(30) NOT NULL,
        travel_kg DECIMAL(10,2) NOT NULL DEFAULT 0,
        electricity_kg DECIMAL(10,2) NOT NULL DEFAULT 0,
        food_kg DECIMAL(10,2) NOT NULL DEFAULT 0,
        total_kg DECIMAL(10,2) NOT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_carbon_user_date (user_id, created_at)
    )
`).catch(error => {
    console.error("Could not initialize carbon footprint table:", error);
    throw error;
});

function calculateCarbonValues({ transport, dailyKm, electricityKwh, diet }) {
    const travelFactors = {
        walk: 0,
        bus: 0.10,
        train: 0.04,
        motorcycle: 0.08,
        car: 0.21
    };
    const foodFactors = {
        plant: 100,
        mixed: 180,
        meat: 250
    };
    const travelKg = dailyKm * 30 * travelFactors[transport];
    const electricityKg = electricityKwh * 0.82;
    const foodKg = foodFactors[diet];
    const round = value => Math.round(value * 100) / 100;
    return {
        travelKg: round(travelKg),
        electricityKg: round(electricityKg),
        foodKg: round(foodKg),
        totalKg: round(travelKg + electricityKg + foodKg)
    };
}

app.post("/api/carbon-footprint", authenticateToken, async (req, res) => {
    try {
        await ensureCarbonFootprintsTable;
        if (String(req.user.role || "").toLowerCase() !== "student") {
            return res.status(403).json({ message: "Only student accounts can save a personal carbon footprint." });
        }

        const transport = String(req.body.transport || "").toLowerCase();
        const diet = String(req.body.diet || "").toLowerCase();
        const dailyKm = Number(req.body.dailyKm);
        const electricityKwh = Number(req.body.electricityKwh);

        if (!["walk", "bus", "train", "motorcycle", "car"].includes(transport) ||
            !["plant", "mixed", "meat"].includes(diet) ||
            !Number.isFinite(dailyKm) || dailyKm < 0 || dailyKm > 500 ||
            !Number.isFinite(electricityKwh) || electricityKwh < 0 || electricityKwh > 100000) {
            return res.status(400).json({ message: "Please provide valid travel, electricity and food details." });
        }

        const calculation = calculateCarbonValues({ transport, dailyKm, electricityKwh, diet });
        const [saved] = await db.execute(
            `INSERT INTO carbon_footprint_records
             (user_id, transport_mode, daily_km, monthly_electricity_kwh, diet_type,
              travel_kg, electricity_kg, food_kg, total_kg)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [req.user.userId, transport, dailyKm, electricityKwh, diet,
             calculation.travelKg, calculation.electricityKg, calculation.foodKg, calculation.totalKg]
        );

        return res.status(201).json({
            success: true,
            message: "Carbon footprint calculated and saved.",
            calculation: { ...calculation, recordId: saved.insertId }
        });
    } catch (error) {
        console.error("Carbon footprint save error:", error);
        return res.status(500).json({ message: "Unable to save carbon footprint calculation." });
    }
});

app.get("/api/carbon-footprint", authenticateToken, async (req, res) => {
    try {
        await ensureCarbonFootprintsTable;
        const [rows] = await db.execute(
            `SELECT record_id, transport_mode, daily_km, monthly_electricity_kwh,
                    diet_type, travel_kg, electricity_kg, food_kg, total_kg, created_at
             FROM carbon_footprint_records
             WHERE user_id = ?
             ORDER BY created_at DESC, record_id DESC
             LIMIT 10`,
            [req.user.userId]
        );
        return res.json(rows);
    } catch (error) {
        console.error("Carbon footprint history error:", error);
        return res.status(500).json({ message: "Unable to fetch carbon footprint history." });
    }
});


// ========================================
// PERSONALIZED LEARNING: QUIZ HISTORY
// ========================================

const ensureQuizAttemptsTable = db.execute(`
    CREATE TABLE IF NOT EXISTS quiz_attempts (
        attempt_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        score INT NOT NULL DEFAULT 0,
        max_score INT NOT NULL DEFAULT 0,
        total_questions INT NOT NULL DEFAULT 0,
        topic_results JSON NOT NULL,
        attempted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_quiz_user_date (user_id, attempted_at)
    )
`).catch(error => {
    console.error("Could not initialize quiz attempts table:", error);
    throw error;
});

app.post("/api/learning/quiz-attempts", authenticateToken, async (req, res) => {
    try {
        await ensureQuizAttemptsTable;
        if (String(req.user.role || "").toLowerCase() !== "student") {
            return res.status(403).json({ message: "Only students can save quiz attempts." });
        }

        const score = Number(req.body.score);
        const maxScore = Number(req.body.maxScore);
        const totalQuestions = Number(req.body.totalQuestions);
        const topicResults = req.body.topicResults;

        if (!Number.isInteger(score) || !Number.isInteger(maxScore) ||
            !Number.isInteger(totalQuestions) || totalQuestions < 1 ||
            totalQuestions > 100 || score < 0 || maxScore < 1 ||
            score > maxScore || !topicResults || typeof topicResults !== "object" ||
            Array.isArray(topicResults)) {
            return res.status(400).json({ message: "Invalid quiz result data." });
        }

        const safeTopics = {};
        for (const [topic, result] of Object.entries(topicResults)) {
            const correct = Number(result?.correct);
            const total = Number(result?.total);
            if (!topic || topic.length > 100 || !Number.isInteger(correct) ||
                !Number.isInteger(total) || total < 1 || correct < 0 || correct > total) {
                return res.status(400).json({ message: "Invalid topic result data." });
            }
            safeTopics[topic] = { correct, total };
        }

        const [saved] = await db.execute(
            `INSERT INTO quiz_attempts
             (user_id, score, max_score, total_questions, topic_results)
             VALUES (?, ?, ?, ?, ?)`,
            [req.user.userId, score, maxScore, totalQuestions, JSON.stringify(safeTopics)]
        );

        return res.status(201).json({
            success: true,
            attemptId: saved.insertId,
            message: "Quiz result saved for your learning path."
        });
    } catch (error) {
        console.error("Quiz attempt save error:", error);
        return res.status(500).json({ message: "Unable to save quiz result." });
    }
});

app.get("/api/learning/summary", authenticateToken, async (req, res) => {
    try {
        await ensureQuizAttemptsTable;
        if (String(req.user.role || "").toLowerCase() !== "student") {
            return res.status(403).json({ message: "Personalized learning is available for student accounts." });
        }

        const [attempts] = await db.execute(
            `SELECT score, max_score, total_questions, topic_results, attempted_at
             FROM quiz_attempts
             WHERE user_id = ?
             ORDER BY attempted_at DESC, attempt_id DESC`,
            [req.user.userId]
        );

        const topicTotals = {};
        let totalScore = 0;
        let totalPossible = 0;

        for (const attempt of attempts) {
            totalScore += Number(attempt.score) || 0;
            totalPossible += Number(attempt.max_score) || 0;
            let parsed = attempt.topic_results;
            if (typeof parsed === "string") {
                try { parsed = JSON.parse(parsed); } catch (_) { parsed = {}; }
            }
            if (!parsed || typeof parsed !== "object") continue;
            for (const [topic, result] of Object.entries(parsed)) {
                const correct = Number(result?.correct) || 0;
                const total = Number(result?.total) || 0;
                if (!topicTotals[topic]) topicTotals[topic] = { correct: 0, total: 0 };
                topicTotals[topic].correct += correct;
                topicTotals[topic].total += total;
            }
        }

        const topics = Object.entries(topicTotals).map(([topic, values]) => ({
            topic,
            correct: values.correct,
            total: values.total,
            accuracy: values.total ? Math.round(values.correct / values.total * 100) : 0
        })).sort((a, b) => a.accuracy - b.accuracy);

        return res.json({
            attempts: attempts.length,
            overallAccuracy: totalPossible ? Math.round(totalScore / totalPossible * 100) : 0,
            topics,
            latestAttemptAt: attempts[0]?.attempted_at || null
        });
    } catch (error) {
        console.error("Learning summary error:", error);
        return res.status(500).json({ message: "Unable to load personalized learning summary." });
    }
});


// ========================================
// ROLE-SCOPED PERFORMANCE & ANALYTICS
// ========================================
app.get("/api/analytics", authenticateToken, async (req, res) => {
    try {
        const role = String(req.user.role || "").toLowerCase();
        const userId = Number(req.user.userId);
        const collegeId = Number(req.user.collegeId) || 0;
        const isStudent = role === "student";
        const isGlobal = role === "super_admin";
        if (!isStudent && !["teacher", "staff", "college_admin", "super_admin", "admin"].includes(role)) {
            return res.status(403).json({ message: "Analytics access is not available for this account." });
        }
        if (!isStudent && !isGlobal && !collegeId) {
            return res.status(403).json({ message: "Your account is not linked to a college." });
        }

        const scope = isStudent ? " AND u.user_id = ?" : (isGlobal ? "" : " AND u.college_id = ?");
        const scopeParams = isStudent ? [userId] : (isGlobal ? [] : [collegeId]);
        const [studentRows] = await db.execute(
            `SELECT COUNT(*) AS student_count, COALESCE(SUM(u.points),0) AS total_points
             FROM users u WHERE LOWER(u.role) = 'student'${scope}`,
            scopeParams
        );
        const [submissionRows] = await db.execute(
            `SELECT COUNT(*) AS total_submissions,
                    SUM(CASE WHEN LOWER(ms.status)='pending' THEN 1 ELSE 0 END) AS pending,
                    SUM(CASE WHEN LOWER(ms.status)='approved' THEN 1 ELSE 0 END) AS approved,
                    SUM(CASE WHEN LOWER(ms.status)='rejected' THEN 1 ELSE 0 END) AS rejected
             FROM mission_submissions ms JOIN users u ON u.user_id=ms.student_id
             WHERE 1=1${scope}`,
            scopeParams
        );
        const [quizRows] = await db.execute(
            `SELECT COUNT(*) AS quiz_attempts,
                    COALESCE(ROUND(100 * SUM(qa.score) / NULLIF(SUM(qa.max_score),0)),0) AS quiz_accuracy
             FROM quiz_attempts qa JOIN users u ON u.user_id=qa.user_id
             WHERE 1=1${scope}`,
            scopeParams
        );
        const [monthly] = await db.execute(
            `SELECT DATE_FORMAT(ms.submitted_at, '%b %Y') AS month,
                    COUNT(*) AS submissions,
                    SUM(CASE WHEN LOWER(ms.status)='approved' THEN 1 ELSE 0 END) AS approved
             FROM mission_submissions ms JOIN users u ON u.user_id=ms.student_id
             WHERE ms.submitted_at >= DATE_SUB(CURDATE(), INTERVAL 5 MONTH)${scope}
             GROUP BY YEAR(ms.submitted_at), MONTH(ms.submitted_at)
             ORDER BY YEAR(ms.submitted_at), MONTH(ms.submitted_at)`,
            scopeParams
        );
        let topStudents = [];
        if (!isStudent) {
            const [leaders] = await db.execute(
                `SELECT u.full_name, u.points, c.college_name,
                        COUNT(CASE WHEN LOWER(ms.status)='approved' THEN 1 END) AS missions_completed
                 FROM users u LEFT JOIN colleges c ON c.college_id=u.college_id
                 LEFT JOIN mission_submissions ms ON ms.student_id=u.user_id
                 WHERE LOWER(u.role)='student'${scope}
                 GROUP BY u.user_id, u.full_name, u.points, c.college_name
                 ORDER BY u.points DESC LIMIT 10`, scopeParams
            );
            topStudents = leaders;
        }
        return res.json({
            scope: isStudent ? "personal" : (isGlobal ? "all_colleges" : "college"),
            summary: { ...studentRows[0], ...submissionRows[0], ...quizRows[0] },
            monthly, topStudents
        });
    } catch (error) {
        console.error("Analytics error:", error);
        return res.status(500).json({ message: "Unable to load analytics. Check that the learning and mission tables are available." });
    }
});

// ===============================
// USER NOTIFICATIONS
// ===============================
app.get("/api/notifications", authenticateToken, async (req, res) => {
    try {
        await ensureNotificationsTable;
        const [rows] = await db.execute(
            `SELECT notification_id, title, message, type, is_read, created_at
             FROM user_notifications WHERE user_id = ?
             ORDER BY created_at DESC, notification_id DESC LIMIT 100`,
            [req.user.userId]
        );
        return res.json({ notifications: rows });
    } catch (error) {
        console.error("Notification fetch error:", error);
        return res.status(500).json({ message: "Unable to load notifications." });
    }
});

app.patch("/api/notifications/:id/read", authenticateToken, async (req, res) => {
    try {
        await ensureNotificationsTable;
        const [result] = await db.execute(
            `UPDATE user_notifications SET is_read = 1
             WHERE notification_id = ? AND user_id = ?`,
            [Number(req.params.id), req.user.userId]
        );
        if (!result.affectedRows) return res.status(404).json({ message: "Notification not found." });
        return res.json({ success: true });
    } catch (error) {
        console.error("Notification update error:", error);
        return res.status(500).json({ message: "Unable to update notification." });
    }
});

app.delete("/api/notifications", authenticateToken, async (req, res) => {
    try {
        await ensureNotificationsTable;
        await db.execute(`DELETE FROM user_notifications WHERE user_id = ?`, [req.user.userId]);
        return res.json({ success: true });
    } catch (error) {
        console.error("Notification clear error:", error);
        return res.status(500).json({ message: "Unable to clear notifications." });
    }
});

// ===============================
// START SERVER (after all routes)
// ===============================

app.listen(PORT, () => {
    console.log(`🌱 EcoQuest server running at http://localhost:${PORT}`);
});
