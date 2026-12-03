
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

const connectDB = require("./config/db");
const batchRoutes = require("./routes/batchRoutes");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Connect MongoDB
connectDB();

// Medicine Batch APIs
app.use("/api/batches", batchRoutes);

app.get("/", (req, res) => {
    res.send("Medicine Batch Server is Running!");
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
