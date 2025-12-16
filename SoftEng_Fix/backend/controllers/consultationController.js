const pool = require("../db");

exports.createConsultation = async (req, res) => {
    try {
        const { user_id, expert_id, complaints, medical_history, medications, daily_activities } = req.body;

        if (!user_id || !expert_id) {
            return res.status(400).json({ success: false, message: "Missing required fields" });
        }

        await pool.query(
            `INSERT INTO consultations
            (user_id, expert_id, complaints, medical_history, medications, daily_activities)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [user_id, expert_id, complaints, medical_history, medications, daily_activities]
        );

        res.json({ success: true, message: "Consultation submitted successfully!" });
    } catch (err) {
        console.error("CREATE CONSULTATION ERROR:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};