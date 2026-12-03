
const mongoose = require("mongoose");

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB Connected Successfully");
        console.log("Database Name:", mongoose.connection.name);
        console.log("Connection State:", mongoose.connection.readyState);

    } catch (error) {
        console.log("Database Error:", error.message);
    }
};

module.exports = connectDB;
