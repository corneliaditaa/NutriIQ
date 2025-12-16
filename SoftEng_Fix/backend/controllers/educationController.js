const pool = require("../db");

exports.getArticles = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT id, title, image, date
            FROM articles
            ORDER BY id ASC
        `);

        res.json({ success: true, articles: result.rows });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getArticleDetail = async (req, res) => {
    try {
        const id = req.params.id;

        const meta = await pool.query(`
            SELECT * FROM articles WHERE id = $1
        `, [id]);

        if (meta.rows.length === 0)
            return res.json({ success: false, message: "Article not found" });

        const paragraphs = await pool.query(`
            SELECT paragraph FROM article_content
            WHERE article_id = $1
        `, [id]);

        const sections = await pool.query(`
            SELECT subtitle, text FROM article_sections
            WHERE article_id = $1
        `, [id]);

        res.json({
            success: true,
            article: {
                ...meta.rows[0],
                content: paragraphs.rows.map(p => p.paragraph),
                sections: sections.rows
            }
        });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};