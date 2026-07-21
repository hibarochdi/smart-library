require("dotenv").config();
const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/auth.routes");
const booksRoutes = require("./routes/books.routes");
const loansRoutes = require("./routes/loans.routes");
const reservationsRoutes = require("./routes/reservations.routes");
const reviewsRoutes = require("./routes/reviews.routes");
const recommendationsRoutes = require("./routes/recommendations.routes");
const chatbotRoutes = require("./routes/chatbot.routes");
const adminRoutes = require("./routes/admin.routes");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/livres", booksRoutes);
app.use("/api/emprunts", loansRoutes);
app.use("/api/reservations", reservationsRoutes);
app.use("/api/avis", reviewsRoutes);
app.use("/api/recommandations", recommendationsRoutes);
app.use("/api/chatbot", chatbotRoutes);
app.use("/api/admin", adminRoutes);

app.get("/api/health", (req, res) => res.json({ status: "ok", service: "smart-library-api" }));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Smart Library API démarrée sur http://localhost:${PORT}`));