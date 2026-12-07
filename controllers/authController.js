const asyncHandler = require("express-async-handler");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const jwtSecret = process.env.JWT_SECRET;
const authLayout = "layouts/authLayout"; // 로그인 전 레이아웃 (사이드바, 로그아웃 없음)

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
  res.render("auth/home", { title: "개발자 협업 공간", layout: authLayout, modalOpen: false });
};

// @desc  로그인 화면 (첫 화면 위에 로그인 창)
// @route GET /login
const getLogin = (req, res) => {
  if (isLoggedIn(req)) return res.redirect("/projects");
  res.render("auth/login", { title: "로그인", error: null, layout: authLayout });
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
    return res.status(500).render("auth/login", { title: "로그인", error: "서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.", layout: authLayout });
  }

  if (!user) {
    return res.status(401).render("auth/login", { title: "로그인", error: "일치하는 사용자가 없습니다.", layout: authLayout });
  }
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(401).render("auth/login", { title: "로그인", error: "비밀번호가 일치하지 않습니다.", layout: authLayout });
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
  res.render("auth/register", { title: "회원가입", error: null, layout: authLayout });
};

// @desc  회원가입 처리
// @route POST /register
const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, password2 } = req.body;
  if (!name || !email || !password) {
    return res.status(400).render("auth/register", { title: "회원가입", error: "모든 항목을 입력하세요.", layout: authLayout });
  }
  if (password !== password2) {
    return res.status(400).render("auth/register", { title: "회원가입", error: "비밀번호가 일치하지 않습니다.", layout: authLayout });
  }
  // DB 연결 문제 등으로 실패하면 오류 페이지 대신 회원가입 화면에 문구만 표시
  try {
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(400).render("auth/register", { title: "회원가입", error: "이미 가입된 이메일입니다.", layout: authLayout });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({ name, email, password: hashedPassword });
  } catch (err) {
    console.log(err.message);
    return res.status(500).render("auth/register", { title: "회원가입", error: "서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.", layout: authLayout });
  }
  res.redirect("/login");
});

// @desc  로그아웃 (토큰 삭제)
// @route GET /logout
const logout = (req, res) => {
  res.clearCookie("token");
  res.redirect("/");
};

// @desc  내 정보 수정 (이름, 한 줄 소개만 / 이메일은 수정 불가)
// @route PUT /profile
const updateProfile = asyncHandler(async (req, res) => {
  const name = (req.body.name || "").trim();
  const bio = (req.body.bio || "").trim();
  if (name) {
    await User.updateOne({ _id: req.userId }, { name, bio });
  }
  // 수정 창을 열었던 화면으로 돌아가기 (우리 사이트 안의 주소만 허용)
  const returnTo = req.body.returnTo || "";
  const back = returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : "/projects";
  res.redirect(back);
});

module.exports = { getHome, getLogin, loginUser, getRegister, registerUser, logout, updateProfile };
