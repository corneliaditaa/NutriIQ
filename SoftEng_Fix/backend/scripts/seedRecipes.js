const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");

const pool = new Pool({
    user: "postgres",
    host: "localhost",
    database: "nutrition_app",
    password: "softeng",
    port: 4000
});

async function seedRecipes() {
    try {
        const filePath = path.join(__dirname, "../data/recipes.json");
        const raw = fs.readFileSync(filePath, "utf8");
        const recipes = JSON.parse(raw).recipes;

        for (const r of recipes) {
            const insertRecipe = await pool.query(
                `INSERT INTO recipes (id, title, image, calories, protein_g, carbs_g, fat_g)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)
                 RETURNING id`,
                [r.id, r.title, r.image, r.calories, r.protein_g, r.carbs_g, r.fat_g]
            );

            const recipeId = insertRecipe.rows[0].id;

            for (const ing of r.ingredients) {
                await pool.query(
                    `INSERT INTO recipe_ingredients (recipe_id, ingredient)
                     VALUES ($1, $2)`,
                    [recipeId, ing]
                );
            }

            r.steps.forEach(async (step, index) => {
                await pool.query(
                    `INSERT INTO recipe_steps (recipe_id, step_number, instruction)
                     VALUES ($1, $2, $3)`,
                    [recipeId, index + 1, step]
                );
            });

            console.log(`Inserted recipe: ${r.title}`);
        }

        console.log("Recipes seeding completed successfully!");
        pool.end();

    } catch (err) {
        console.error("Seeder Error:", err);
        pool.end();
    }
}

seedRecipes();
