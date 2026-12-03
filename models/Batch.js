
const mongoose = require("mongoose");

const batchSchema = new mongoose.Schema({
    medicineName: {
        type: String,
        required: true
    },

    batchId: {
        type: String,
        required: true,
        unique: true
    },

    manufacturer: String,

    quantity: {
        type: Number,
        required: true
    },

    manufactureDate: Date,

    expiryDate: Date
});

module.exports = mongoose.model("Batch", batchSchema);
