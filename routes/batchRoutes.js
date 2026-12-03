
const express = require("express");
const Batch = require("../models/Batch");
const { body, validationResult } = require("express-validator");

const router = express.Router();

// 1. POST - Register medicine

router.post(
    "/register",
    [
        body("medicineName")
            .trim()
            .notEmpty()
            .withMessage("Medicine name is required"),

        body("batchId")
            .trim()
            .notEmpty()
            .withMessage("Batch ID is required"),

        body("quantity")
            .isInt({ min: 1 })
            .withMessage("Quantity must be greater than 0"),

        body("manufactureDate")
            .optional({ values: "falsy" })
            .isISO8601()
            .withMessage("Invalid manufacture date"),

        body("expiryDate")
            .optional({ values: "falsy" })
            .isISO8601()
            .withMessage("Invalid expiry date")
    ],

    async (req, res) => {
        try {
            const errors = validationResult(req);

            if (!errors.isEmpty()) {
                return res.status(400).json({
                    message: "Validation failed",
                    errors: errors.array()
                });
            }

            const batch = new Batch(req.body);

            await batch.save();

            res.status(201).json({
                message: "Medicine batch registered successfully",
                data: batch
            });

        } catch (error) {
            if (error.code === 11000) {
                return res.status(409).json({
                    message: "Batch ID already exists"
                });
            }

            res.status(500).json({
                message: error.message
            });
        }
    }
);

// 2. GET - Expiry alerts
router.get("/expiry-alerts", async (req, res) => {
    try {
        const today = new Date();

        const next30Days = new Date();
        next30Days.setDate(today.getDate() + 30);

        const expired = await Batch.find({
            expiryDate: { $lt: today }
        });

        const expiringSoon = await Batch.find({
            expiryDate: {
                $gte: today,
                $lte: next30Days
            }
        });

        res.json({
            expiredMedicines: expired,
            expiringSoonMedicines: expiringSoon
        });
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// 3. GET - Low stock alert
router.get("/low-stock", async (req, res) => {
    try {
        const lowStock = await Batch.find({
            quantity: { $lt: 20 }
        });

        res.json({
            message: "Low stock medicines retrieved successfully",
            lowStockMedicines: lowStock
        });
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// GET API - View all medicine batches
router.get("/all", async (req, res) => {
    try {
        const batches = await Batch.find();

        res.json({
            message: "All medicine batches retrieved successfully",
            totalBatches: batches.length,
            data: batches
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});
// GET API - Search medicine by name
router.get("/search/:medicineName", async (req, res) => {
    try {
        const medicine = await Batch.find({
            medicineName: {
                $regex: req.params.medicineName,
                $options: "i"
            }
        });

        res.json({
            message: "Medicine search completed successfully",
            totalResults: medicine.length,
            data: medicine
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});
// GET API - Dashboard Statistics
router.get("/dashboard-stats", async (req, res) => {
    try {
        const today = new Date();

        const next30Days = new Date();
        next30Days.setDate(today.getDate() + 30);

        // Total medicine batches
        const totalBatches = await Batch.countDocuments();

        // Total medicine quantity
        const totalQuantity = await Batch.aggregate([
            {
                $group: {
                    _id: null,
                    total: { $sum: "$quantity" }
                }
            }
        ]);

        // Expired medicines
        const expiredMedicines = await Batch.countDocuments({
            expiryDate: { $lt: today }
        });

        // Medicines expiring soon
        const expiringSoon = await Batch.countDocuments({
            expiryDate: {
                $gte: today,
                $lte: next30Days
            }
        });

        // Low stock medicines
        const lowStock = await Batch.countDocuments({
            quantity: { $lt: 20 }
        });

        res.json({
            totalBatches: totalBatches,
            totalQuantity: totalQuantity.length > 0
                ? totalQuantity[0].total
                : 0,
            expiredMedicines: expiredMedicines,
            expiringSoon: expiringSoon,
            lowStockMedicines: lowStock
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});
// 4. GET - Retrieve medicine by Batch ID
router.get("/:batchId", async (req, res) => {
    try {
        const batch = await Batch.findOne({
            batchId: req.params.batchId
        });

        if (!batch) {
            return res.status(404).json({
                message: "Medicine batch not found"
            });
        }

        res.status(200).json(batch);
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// 5. PUT - Update medicine with validation
router.put(
    "/:batchId",
    [
        body("medicineName")
            .optional()
            .trim()
            .notEmpty()
            .withMessage("Medicine name cannot be empty"),

        body("quantity")
            .optional()
            .isInt({ min: 1 })
            .withMessage("Quantity must be greater than 0"),

        body("manufactureDate")
            .optional({ values: "falsy" })
            .isISO8601()
            .withMessage("Invalid manufacture date"),

        body("expiryDate")
            .optional({ values: "falsy" })
            .isISO8601()
            .withMessage("Invalid expiry date")
    ],
    async (req, res) => {
        try {
            const errors = validationResult(req);

            if (!errors.isEmpty()) {
                return res.status(400).json({
                    message: "Validation failed",
                    errors: errors.array()
                });
            }

            const updatedBatch = await Batch.findOneAndUpdate(
                { batchId: req.params.batchId },
                req.body,
                { new: true, runValidators: true }
            );

            if (!updatedBatch) {
                return res.status(404).json({
                    message: "Batch not found"
                });
            }

            res.status(200).json({
                message: "Medicine batch updated successfully",
                data: updatedBatch
            });

        } catch (error) {
            res.status(500).json({
                message: error.message
            });
        }
    }
);

// 6. DELETE - Delete medicine
router.delete("/:batchId", async (req, res) => {
    try {
        const deletedBatch = await Batch.findOneAndDelete({
            batchId: req.params.batchId
        });

        if (!deletedBatch) {
            return res.status(404).json({
                message: "Batch not found"
            });
        }

        res.json({
            message: "Medicine batch deleted successfully",
            data: deletedBatch
        });
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});


module.exports = router;
