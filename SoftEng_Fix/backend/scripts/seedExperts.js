const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");

async function seed() {
    const pool = new Pool({
        host: "localhost",
        user: "postgres",
        password: "softeng",
        database: "nutrition_app",
        port: 4000
    });

    const client = await pool.connect();

    try {
        const filePath = path.join(__dirname, "../data/experts.json");
        const raw = fs.readFileSync(filePath, "utf8");
        const experts = JSON.parse(raw).experts;

        for (const ex of experts) {

            await client.query(
                `INSERT INTO experts (id, name, image)
                 VALUES ($1, $2, $3)
                 ON CONFLICT (id) DO NOTHING`,
                [ex.id, ex.name, ex.image]
            );

            for (const s of ex.specializations) {
                await client.query(
                    `INSERT INTO expert_specializations (expert_id, specialization)
                     VALUES ($1, $2)`,
                    [ex.id, s]
                );
            }

            for (const exp of ex.workExperience) {
                const result = await client.query(
                    `INSERT INTO expert_experience (expert_id, position, years)
                     VALUES ($1, $2, $3)
                     RETURNING id`,
                    [ex.id, exp.position, exp.years]
                );

                const experienceId = result.rows[0].id;

                for (const detail of exp.details) {
                    await client.query(
                        `INSERT INTO expert_experience_details (experience_id, detail)
                         VALUES ($1, $2)`,
                        [experienceId, detail]
                    );
                }
            }

            for (const edu of ex.education) {
                await client.query(
                    `INSERT INTO expert_education (expert_id, education)
                     VALUES ($1, $2)`,
                    [ex.id, edu]
                );
            }

            for (const sc of ex.schedule) {
                await client.query(
                    `INSERT INTO expert_schedules (expert_id, day_of_week, start_time, end_time)
                     VALUES ($1, $2, $3, $4)`,
                    [ex.id, sc.day, sc.start, sc.end]
                );
            }
        }

        console.log("Experts + schedules inserted successfully!");

    } catch (err) {
        console.error("Error seeding experts:", err);
    } finally {
        client.release();
        pool.end();
    }
}

seed();