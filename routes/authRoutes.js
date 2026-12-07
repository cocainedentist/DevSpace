const express = require("express");
const router = express.Router();
const { getHome, getLogin, loginUser, getRegister, registerUser, logout } = require("../controllers/authController");

router.get("/", getHome);
router.route("/login").get(getLogin).post(loginUser);
router.route("/register").get(getRegister).post(registerUser);
router.get("/logout", logout);

module.exports = router;
