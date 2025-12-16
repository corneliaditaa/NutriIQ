const pool = require("../db");

exports.getExperts = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT id, name, image 
            FROM experts
            ORDER BY id
        `);

        const experts = result.rows.map(ex => ({
            id: ex.id,
            name: ex.name,
            image: `http://localhost:3000/pictures/${ex.image}`
        }));

        res.json({ success: true, experts });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getExpertById = async (req, res) => {
    try {
        const id = Number(req.params.id);

        const expert = await pool.query(`
            SELECT id, name, image
            FROM experts
            WHERE id = $1
        `, [id]);

        if (expert.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Expert not found" });
        }

        const spec = await pool.query(`
            SELECT specialization
            FROM expert_specializations
            WHERE expert_id = $1
        `, [id]);

        const exp = await pool.query(`
            SELECT id, position, years
            FROM expert_experience
            WHERE expert_id = $1
        `, [id]);

        const edu = await pool.query(`
            SELECT education
            FROM expert_education
            WHERE expert_id = $1
        `, [id]);

        const schedule = await pool.query(`
            SELECT day_of_week, start_time, end_time
            FROM expert_schedules
            WHERE expert_id = $1
            ORDER BY 
                CASE 
                    WHEN day_of_week = 'Monday' THEN 1
                    WHEN day_of_week = 'Tuesday' THEN 2
                    WHEN day_of_week = 'Wednesday' THEN 3
                    WHEN day_of_week = 'Thursday' THEN 4
                    WHEN day_of_week = 'Friday' THEN 5
                    WHEN day_of_week = 'Saturday' THEN 6
                    WHEN day_of_week = 'Sunday' THEN 7
                END, day_of_week
        `, [id]);

        const work = [];

        for (let w of exp.rows) {
            const details = await pool.query(`
                SELECT detail
                FROM expert_experience_details
                WHERE experience_id = $1
            `, [w.id]);

            work.push({
                position: w.position,
                years: w.years,
                details: details.rows.map(d => d.detail)
            });
        }

        res.json({
            success: true,
            expert: {
                id,
                name: expert.rows[0].name,
                image: `http://localhost:3000/pictures/${expert.rows[0].image}`,
                specializations: spec.rows.map(s => s.specialization),
                workExperience: work,
                education: edu.rows.map(e => e.education),
                schedule: schedule.rows
            }
        });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};