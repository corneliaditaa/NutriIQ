const fs = require("fs");
const path = require("path");
const pool = require("../db");

async function seedArticles() {
    try {
        const raw = fs.readFileSync(path.join(__dirname, "../data/articles.json"), "utf8");
        const data = JSON.parse(raw);

        for (const art of data.articles) {

            const result = await pool.query(
                `INSERT INTO articles (id, title, image, date)
                 VALUES ($1, $2, $3, $4)
                 RETURNING id`,
                [art.id, art.title, art.image, art.date]
            );

            const articleId = result.rows[0].id;

            for (const p of art.content) {
                await pool.query(
                    `INSERT INTO article_content (article_id, paragraph)
                     VALUES ($1, $2)`,
                    [articleId, p]
                );
            }

            for (const sec of art.sections) {
                await pool.query(
                    `INSERT INTO article_sections (article_id, subtitle, text)
                     VALUES ($1, $2, $3)`,
                    [articleId, sec.subtitle, sec.text]
                );
            }
        }

        console.log("Articles seeding success!");
        process.exit();

    } catch (err) {
        console.error("Seeder Error:", err);
        process.exit(1);
    }
}

seedArticles();
