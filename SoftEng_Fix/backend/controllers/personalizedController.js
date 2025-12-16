const pool = require("../db");

exports.getTarget = async (req, res) => {
    try {
        const user_id = req.user.id;

        const result = await pool.query(
            `SELECT target_calories, target_fat, target_carbs, target_protein
             FROM user_goals WHERE user_id = $1`,
            [user_id]
        );

        if (result.rows.length === 0) {
            return res.json({ success: true, nutrition: null });
        }

        res.json({ success: true, nutrition: result.rows[0] });

    } catch (err) {
        console.error("GET TARGET ERROR:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};

exports.saveTarget = async (req, res) => {
    try {
        const user_id = req.user.id;
        var { target_calories, target_fat, target_carbs, target_protein } = req.body;

        target_calories = Number(target_calories);
        target_fat = Number(target_fat);
        target_carbs = Number(target_carbs);
        target_protein = Number(target_protein);

        await pool.query(
            `INSERT INTO user_goals (user_id, target_calories, target_fat, target_carbs, target_protein)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (user_id)
             DO UPDATE SET
                target_calories = EXCLUDED.target_calories,
                target_fat = EXCLUDED.target_fat,
                target_carbs = EXCLUDED.target_carbs,
                target_protein = EXCLUDED.target_protein,
                updated_at = NOW()`,
            [user_id, target_calories, target_fat, target_carbs, target_protein]
        );

        res.json({ success: true, message: "Target updated!" });

    } catch (err) {
        console.error("SAVE TARGET ERROR:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};
