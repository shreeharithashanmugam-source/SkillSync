
const express = require("express");
const path = require("path");
require("dotenv").config();

const OpenAI = require("openai");

const app = express();

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.post("/api/analyze", async (req, res) => {
    try {
        const { resumeText, jobRole } = req.body;

        if (
            typeof resumeText !== "string" ||
            !resumeText.trim() ||
            typeof jobRole !== "string" ||
            !jobRole.trim()
        ) {
            return res.status(400).json({
                error: "Please provide resume text and job role."
            });
        }

        if (!process.env.OPENAI_API_KEY) {
            return res.status(500).json({
                error: "API key is missing. Check your .env file."
            });
        }

        const response = await client.responses.create({
            model: "gpt-6.3-astra",
            instructions: `
                You are an AI career assistant.
                Analyze the resume for the selected job role.

                Give the result in these sections:
                1. Resume Match Score (estimate)
                2. Skills Found
                3. Missing Skills
                4. Resume Strengths
                5. Areas to Improve
                6. Learning Roadmap

                Be clear, helpful and beginner-friendly.
                Do not invent qualifications or experience.
            `,
            input: `Job Role: ${jobRole}\n\nResume:\n${resumeText}`
        });

        res.json({
            analysis: response.output_text
        });

    } catch (error) {
        console.error("AI Analysis Error:", error.message);

        res.status(500).json({
            error: "AI analysis failed. Please check your API setup."
        });
    }
});
// SKILL GAP ANALYSIS API
app.post("/api/skill-gap", async (req, res) => {
    try {
        const { currentSkills, targetRole } = req.body;

        if (
            typeof currentSkills !== "string" ||
            !currentSkills.trim() ||
            typeof targetRole !== "string" ||
            !targetRole.trim()
        ) {
            return res.status(400).json({
                error: "Please enter your skills and target role."
            });
        }

        const response = await client.responses.create({
            model: "gpt-6.3-astra",
            instructions: `
                You are a helpful AI career assistant.
                Compare the user's current skills with the target job role.

                Give the result in these sections:
                1. Existing Skills
                2. Important Missing Skills
                3. Skills to Improve
                4. Recommended Learning Order
                5. Beginner-Friendly Suggestions

                Be clear and beginner-friendly.
                Do not assume skills the user has not mentioned.
            `,
            input: `Current Skills: ${currentSkills}
Target Role: ${targetRole}`
        });

        res.json({
            analysis: response.output_text
        });

    } catch (error) {
        console.error("Skill Gap Error:", error.message);

        res.status(500).json({
            error: "Skill Gap analysis failed. Please try again."
        });
    }
});
const PORT = 3000;

app.listen(PORT, () => {
    console.log(`SkillSync running at http://localhost:${PORT}`);
});
