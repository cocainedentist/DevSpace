/*
  로그인 및 회원가입 라우트
*/

const express = require("express");
const router = express.Router();
const checkLogin = require("../middlewares/checkLogin");
const { getHome, getLogin, loginUser, getRegister, registerUser, logout, getProfile, updateProfile } = require("../controllers/authController");

router.get("/", getHome);
router.route("/login").get(getLogin).post(loginUser);
router.route("/register").get(getRegister).post(registerUser);
router.get("/logout", logout);
router.route("/profile").get(checkLogin, getProfile).put(checkLogin, updateProfile); // 내 정보

module.exports = router;
