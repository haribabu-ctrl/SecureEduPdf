const express = require("express");
const authController = require("../controllers/authController");
const {
  registerAdmin,
  registerUser,
  login
} = authController;

const router = express.Router();

router.post("/admin/register", registerAdmin);
router.post("/user/register", registerUser);
router.post("/login", login);

module.exports = router;