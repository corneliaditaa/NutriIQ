const express = require("express");
const router = express.Router();
const pool = require("../db");

router.get("/list", async (req, res) => {
    try {
        const expertsResult = await pool.query(`
            SELECT id, name, image
            FROM experts
            ORDER BY id ASC;
        `);

        const experts = expertsResult.rows;

        for (const ex of experts) {

            const specRes = await pool.query(`
                SELECT specialization
                FROM expert_specializations
                WHERE expert_id = $1
            `, [ex.id]);

            ex.specializations = specRes.rows.map(s => s.specialization);

            const workRes = await pool.query(`
                SELECT id, position, years
                FROM expert_experience
                WHERE expert_id = $1
            `, [ex.id]);

            ex.workExperience = [];

            for (const job of workRes.rows) {
                const detRes = await pool.query(`
                    SELECT detail
                    FROM expert_experience_details
                    WHERE experience_id = $1
                `, [job.id]);

                ex.workExperience.push({
                    position: job.position,
                    years: job.years,
                    details: detRes.rows.map(d => d.detail)
                });
            }

            const eduRes = await pool.query(`
                SELECT education
                FROM expert_education
                WHERE expert_id = $1
            `, [ex.id]);

            ex.education = eduRes.rows.map(e => e.education);

            const schedRes = await pool.query(`
                SELECT day_of_week, start_time, end_time
                FROM expert_schedules
                WHERE expert_id = $1
                ORDER BY id ASC
            `, [ex.id]);

            ex.schedule = schedRes.rows;

            ex.image = `http://localhost:3000/pictures/${ex.image}`;
        }

        res.json({
            success: true,
            experts
        });

    } catch (err) {
        console.error("GET /experts/list ERROR:", err);
        res.json({ success: false, message: err.message });
    }
});

router.get("/get-expert/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        const expertRes = await pool.query(`
            SELECT id, name, image
            FROM experts
            WHERE id = $1
        `, [id]);

        if (expertRes.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Expert not found" });
        }

        const expert = expertRes.rows[0];

        const specRes = await pool.query(
            `SELECT specialization FROM expert_specializations WHERE expert_id = $1`,
            [id]
        );

        const expRes = await pool.query(
            `SELECT id, position, years FROM expert_experience WHERE expert_id = $1`,
            [id]
        );

        const workExperience = [];

        for (const job of expRes.rows) {
            const detRes = await pool.query(
                `SELECT detail FROM expert_experience_details WHERE experience_id = $1`,
                [job.id]
            );

            workExperience.push({
                position: job.position,
                years: job.years,
                details: detRes.rows.map(d => d.detail),
            });
        }

        const eduRes = await pool.query(
            `SELECT education FROM expert_education WHERE expert_id = $1`,
            [id]
        );

        const schedRes = await pool.query(
            `SELECT day_of_week, start_time, end_time FROM expert_schedules WHERE expert_id = $1 ORDER BY id ASC`,
            [id]
        );

        res.json({
            success: true,
            expert: {
                id,
                name: expert.name,
                image: `http://localhost:3000/pictures/${expert.image}`,
                specializations: specRes.rows.map(s => s.specialization),
                workExperience,
                education: eduRes.rows.map(e => e.education),
                schedule: schedRes.rows
            }
        });

    } catch (err) {
        console.error("GET /experts/get-expert/:id ERROR:", err);
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;