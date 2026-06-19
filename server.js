require("dotenv").config();
const express = require("express");
const cors = require("cors");
const db = require("./config/db");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// endpoint health
app.get("/health", (req, res) => {
  res.json({
    status: "success",
    message: "API berjalan dengan baik",
  });
});

// endpoint schema
app.get("/schema", (req, res) => {
  res.json({
    student: {
      name: "Naufal Arif",
      nim: "2411523009",
    },
    resource: {
      name: "games",
      label: "Data Game",
      description: "Aplikasi untuk mengelola data game",
    },
    fields: [
      {
        name: "title",
        label: "Judul Game",
        type: "text",
        required: true,
        showInTable: true,
      },
      {
        name: "genre",
        label: "Genre",
        type: "select",
        options: ["RPG", "FPS", "MOBA", "Sports", "Adventure", "Simulation"],
        required: true,
        showInTable: true,
      },
      {
        name: "platform",
        label: "Platform",
        type: "select",
        options: ["PC", "PS5", "Xbox", "Android", "iOS"],
        required: true,
        showInTable: true,
      },
      {
        name: "release_year",
        label: "Tahun Rilis",
        type: "number",
        required: true,
        showInTable: true,
      },
      {
        name: "rating",
        label: "Rating",
        type: "number",
        required: true,
        showInTable: true,
      },
    ],
    endpoints: {
      list: "/games",
      detail: "/games/{id}",
      create: "/games",
      update: "/games/{id}",
      delete: "/games/{id}",
    },
  });
});

app.get("/", (req, res) => {
  res.json({
    status: "success",
    message: "Backend API TB Komputasi Awan berjalan",
    endpoints: ["/health", "/schema", "/games"],
  });
});

app.get("/games", (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const offset = (page - 1) * limit;
  const listSql = `
    SELECT *
    FROM games
    LIMIT ? OFFSET ?
  `;

  const countSql = `SELECT COUNT(*) as total FROM games`;

  db.query(countSql, (countErr, countRows) => {
    if (countErr) {
      return res.status(500).json({ message: countErr.message });
    }

    const total = countRows && countRows[0] ? countRows[0].total : 0;

    db.query(listSql, [limit, offset], (err, results) => {
      if (err) {
        return res.status(500).json({ message: err.message });
      }

      res.json({
        data: results,
        total,
        page,
        limit,
        hasMore: offset + results.length < total,
      });
    });
  });
});

// get detail game
app.get("/games/:id", (req, res) => {
  const id = req.params.id;
  const sql = `SELECT * FROM games WHERE id = ? LIMIT 1`;
  db.query(sql, [id], (err, results) => {
    if (err) return res.status(500).json({ message: err.message });
    if (!results || results.length === 0)
      return res.status(404).json({ message: "Game tidak ditemukan" });
    res.json({ data: results[0] });
  });
});

// create new game
app.post("/games", (req, res) => {
  const { title, genre, platform, release_year, rating } = req.body;
  if (!title || !genre || !platform) {
    return res
      .status(400)
      .json({ message: "Field title, genre, dan platform wajib diisi" });
  }

  const sql = `INSERT INTO games (title, genre, platform, release_year, rating) VALUES (?, ?, ?, ?, ?)`;
  db.query(
    sql,
    [title, genre, platform, release_year || null, rating || null],
    (err, result) => {
      if (err) return res.status(500).json({ message: err.message });
      const insertedId = result.insertId;
      const selectSql = `SELECT * FROM games WHERE id = ? LIMIT 1`;
      db.query(selectSql, [insertedId], (sErr, rows) => {
        if (sErr) return res.status(500).json({ message: sErr.message });
        res.status(201).json({ data: rows[0] });
      });
    },
  );
});

// update game
app.put("/games/:id", (req, res) => {
  const id = req.params.id;
  const { title, genre, platform, release_year, rating } = req.body;

  const sql = `UPDATE games SET title = ?, genre = ?, platform = ?, release_year = ?, rating = ? WHERE id = ?`;
  db.query(
    sql,
    [title, genre, platform, release_year || null, rating || null, id],
    (err, result) => {
      if (err) return res.status(500).json({ message: err.message });
      if (result.affectedRows === 0)
        return res.status(404).json({ message: "Game tidak ditemukan" });
      const selectSql = `SELECT * FROM games WHERE id = ? LIMIT 1`;
      db.query(selectSql, [id], (sErr, rows) => {
        if (sErr) return res.status(500).json({ message: sErr.message });
        res.json({ data: rows[0] });
      });
    },
  );
});

// delete game
app.delete("/games/:id", (req, res) => {
  const id = req.params.id;
  const sql = `DELETE FROM games WHERE id = ?`;
  db.query(sql, [id], (err, result) => {
    if (err) return res.status(500).json({ message: err.message });
    if (result.affectedRows === 0)
      return res.status(404).json({ message: "Game tidak ditemukan" });
    res.json({ message: "Game berhasil dihapus" });
  });
});

app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
