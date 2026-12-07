const asyncHandler = require("express-async-handler");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const jwtSecret = process.env.JWT_SECRET;
const hoverLayout = "layouts/hoverLayout"; // 단색 배경 위에 창을 띄우는 레이아웃 (사이드바 없음)

// 이미 로그인한 사용자인지 확인 (토큰이 있고 유효하면 true)
const isLoggedIn = (req) => {
  const token = req.cookies.token;
  if (!token) return false;
  try {
    jwt.verify(token, jwtSecret);
    return true;
  } catch (error) {
    return false;
  }
};

// @desc  첫 화면 (로고 + 소개 + 로그인 버튼)
// @route GET /
const getHome = (req, res) => {
  if (isLoggedIn(req)) return res.redirect("/projects");
  res.render("auth/home", { title: "개발자 협업 공간", layout: hoverLayout, modalOpen: false });
};

// @desc  로그인 화면 (첫 화면 위에 로그인 창)
// @route GET /login
const getLogin = (req, res) => {
  if (isLoggedIn(req)) return res.redirect("/projects");
  res.render("auth/login", { title: "로그인", error: null, layout: hoverLayout });
};

// @desc  로그인 처리
// @route POST /login
const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // DB 연결 문제 등으로 조회에 실패하면 오류 페이지 대신 로그인 화면에 문구만 표시
  let user;
  try {
    user = await User.findOne({ email: email.toLowerCase() });
  } catch (err) {
    console.log(err.message);
    return res.status(500).render("auth/login", { title: "로그인", error: "서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.", layout: hoverLayout });
  }

  if (!user) {
    return res.status(401).render("auth/login", { title: "로그인", error: "일치하는 사용자가 없습니다.", layout: hoverLayout });
  }
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(401).render("auth/login", { title: "로그인", error: "비밀번호가 일치하지 않습니다.", layout: hoverLayout });
  }
  // 토큰을 만들어 쿠키에 저장 (ch13, ch15)
  const token = jwt.sign({ id: user._id, name: user.name }, jwtSecret, { expiresIn: "1d" });
  res.cookie("token", token, { httpOnly: true });
  res.redirect("/projects");
});

// @desc  회원가입 화면 (첫 화면 위에 회원가입 창)
// @route GET /register
const getRegister = (req, res) => {
  if (isLoggedIn(req)) return res.redirect("/projects");
  res.render("auth/register", { title: "회원가입", error: null, layout: hoverLayout });
};

// @desc  회원가입 처리
// @route POST /register
const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, password2 } = req.body;
  if (!name || !email || !password) {
    return res.status(400).render("auth/register", { title: "회원가입", error: "모든 항목을 입력하세요.", layout: hoverLayout });
  }
  if (password !== password2) {
    return res.status(400).render("auth/register", { title: "회원가입", error: "비밀번호가 일치하지 않습니다.", layout: hoverLayout });
  }
  // DB 연결 문제 등으로 실패하면 오류 페이지 대신 회원가입 화면에 문구만 표시
  try {
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(400).render("auth/register", { title: "회원가입", error: "이미 가입된 이메일입니다.", layout: hoverLayout });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({ name, email: email.toLowerCase(), password: hashedPassword }); // 이메일은 소문자로 저장
  } catch (err) {
    console.log(err.message);
    return res.status(500).render("auth/register", { title: "회원가입", error: "서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.", layout: hoverLayout });
  }
  res.redirect("/login");
});

// @desc  로그아웃 (토큰 삭제)
// @route GET /logout
const logout = (req, res) => {
  res.clearCookie("token");
  res.redirect("/");
};

// @desc  내 정보 화면 (어두운 배경 위에 수정 창)
// @route GET /profile
const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) {
    res.clearCookie("token");
    return res.redirect("/");
  }
  res.render("auth/profile", { title: "내 정보", user, layout: hoverLayout, closeHref: "/projects" });
});

// @desc  내 정보 수정 (이름, 한 줄 소개만 / 이메일은 수정 불가)
// @route PUT /profile
const updateProfile = asyncHandler(async (req, res) => {
  const { name, bio } = req.body;
  if (!name) {
    return res.redirect("/profile");
  }
  await User.findByIdAndUpdate(req.userId, { name, bio });

  // 토큰 안의 이름도 바뀐 이름으로 다시 만들어 저장 (화면 인사말에 바로 반영)
  const token = jwt.sign({ id: req.userId, name }, jwtSecret, { expiresIn: "1d" });
  res.cookie("token", token, { httpOnly: true });
  res.redirect("/projects");
});

module.exports = { getHome, getLogin, loginUser, getRegister, registerUser, logout, getProfile, updateProfile };
