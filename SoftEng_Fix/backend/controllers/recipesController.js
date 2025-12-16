const pool = require("../db");

exports.getAllRecipes = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT id, title, image, calories, protein_g, carbs_g, fat_g
            FROM recipes
            ORDER BY id ASC
        `);

        res.json({
            success: true,
            recipes: result.rows
        });

    } catch (err) {
        console.error("GET ALL RECIPES ERROR:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};

exports.getRecipeById = async (req, res) => {
    try {
        const id = Number(req.params.id);

        const recipeRes = await pool.query(`
            SELECT id, title, image, calories, protein_g, carbs_g, fat_g
            FROM recipes
            WHERE id = $1
        `, [id]);

        if (recipeRes.rows.length === 0) {
            return res.status(404).json({ success: false, message: "Recipe not found" });
        }

        const recipe = recipeRes.rows[0];

        const ingredientsRes = await pool.query(`
            SELECT ingredient
            FROM recipe_ingredients
            WHERE recipe_id = $1
        `, [id]);

        const stepsRes = await pool.query(`
            SELECT step_number, instruction
            FROM recipe_steps
            WHERE recipe_id = $1
            ORDER BY step_number ASC
        `, [id]);

        res.json({
            success: true,
            recipe: {
                ...recipe,
                ingredients: ingredientsRes.rows.map(r => r.ingredient),
                steps: stepsRes.rows.map(s => s.instruction)
            }
        });

    } catch (err) {
        console.error("GET RECIPE ERROR:", err);
        res.status(500).json({ success: false, message: err.message });
    }
};