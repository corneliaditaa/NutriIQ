const express = require("express");
const router = express.Router();
const pool = require("../db");

router.get("/list", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT id, title, image 
            FROM articles 
            ORDER BY id ASC;
        `);

        const articles = result.rows.map(a => ({
            ...a,
            image: `http://localhost:3000/pictures/${a.image}`
        }));

        res.json({ success: true, articles });
    } catch (err) {
        console.error("ARTICLES LIST ERROR:", err);
        res.json({ success: false, message: err.message });
    }
});

router.get("/detail/:id", async (req, res) => {
    try {
        const id = req.params.id;

        const articleRes = await pool.query(`
            SELECT id, title, image, date
            FROM articles
            WHERE id = $1
        `, [id]);

        if (articleRes.rows.length === 0)
            return res.json({ success: false, message: "Not found" });

        const contentRes = await pool.query(`
            SELECT paragraph
            FROM article_content
            WHERE article_id = $1
            ORDER BY id ASC
        `, [id]);

        const sectionsRes = await pool.query(`
            SELECT subtitle, text
            FROM article_sections
            WHERE article_id = $1
            ORDER BY id ASC
        `, [id]);

        res.json({
            success: true,
            article: {
                ...articleRes.rows[0],
                image: `http://localhost:3000/pictures/${articleRes.rows[0].image}`,
                content: contentRes.rows.map(c => c.paragraph),
                sections: sectionsRes.rows
            }
        });

    } catch (err) {
        console.error(err);
        res.json({ success: false, message: err.message });
    }
});

module.exports = router;