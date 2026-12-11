/*
  로그인 및 회원가입
*/

const asyncHandler = require("express-async-handler");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const jwtSecret = process.env.JWT_SECRET;
const hoverLayout = "layouts/hoverLayout";

// @desc  로그인 여부 확인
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

// @desc  init 화면
// @route GET /
const getHome = (req, res) => {
  if (isLoggedIn(req)) return res.redirect("/projects");
  res.render("auth/home", {
    title: "개발자 협업 공간",
    layout: hoverLayout,
    modalOpen: false,
  });
};

// @desc  로그인 화면
// @route GET /login
const getLogin = (req, res) => {
  if (isLoggedIn(req)) return res.redirect("/projects");
  res.render("auth/login", {
    title: "로그인",
    error: null,
    layout: hoverLayout,
  });
};

// @desc  로그인 처리
// @route POST /login
const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  let user;
  try {
    // error
    user = await User.findOne({ email: email.toLowerCase() });
  } catch (err) {
    console.log(err.message);
    return res.status(500).render("auth/login", {
      title: "로그인",
      error: "서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.",
      layout: hoverLayout,
    });
  }

  // 사용자 존재 여부 확인
  if (!user) {
    return res.status(401).render("auth/login", {
      title: "로그인",
      error: "일치하는 사용자가 없습니다.",
      layout: hoverLayout,
    });
  }
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return res.status(401).render("auth/login", {
      title: "로그인",
      error: "비밀번호가 일치하지 않습니다.",
      layout: hoverLayout,
    });
  }
  // 토큰 발급
  const token = jwt.sign({ id: user._id, name: user.name }, jwtSecret, {
    expiresIn: "1d",
  });
  res.cookie("token", token, { httpOnly: true });
  res.redirect("/projects");
});

// @desc  회원가입 화면
// @route GET /register
const getRegister = (req, res) => {
  if (isLoggedIn(req)) return res.redirect("/projects");
  res.render("auth/register", {
    title: "회원가입",
    error: null,
    layout: hoverLayout,
  });
};

// @desc  회원가입 처리
// @route POST /register
const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, password2 } = req.body;
  // error
  if (!name || !email || !password) {
    return res.status(400).render("auth/register", {
      title: "회원가입",
      error: "모든 항목을 입력하세요.",
      layout: hoverLayout,
    });
  }
  if (password !== password2) {
    return res.status(400).render("auth/register", {
      title: "회원가입",
      error: "비밀번호가 일치하지 않습니다.",
      layout: hoverLayout,
    });
  }
  try {
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(400).render("auth/register", {
        title: "회원가입",
        error: "이미 가입된 이메일입니다.",
        layout: hoverLayout,
      });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
    });
  } catch (err) {
    console.log(err.message);
    return res.status(500).render("auth/register", {
      title: "회원가입",
      error: "서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.",
      layout: hoverLayout,
    });
  }
  res.redirect("/login");
});

// @desc  로그아웃
// @route GET /logout
const logout = (req, res) => {
  res.clearCookie("token");
  res.redirect("/");
};

// @desc  내 정보 화면
// @route GET /profile
const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) {
    res.clearCookie("token");
    return res.redirect("/");
  }
  res.render("auth/profile", {
    title: "내 정보",
    user,
    layout: hoverLayout,
    closeHref: "/projects",
  });
});

// @desc  내 정보 수정
// @route PUT /profile
const updateProfile = asyncHandler(async (req, res) => {
  const { name, bio } = req.body;
  if (!name) {
    return res.redirect("/profile");
  }
  await User.findByIdAndUpdate(req.userId, { name, bio });

  // 바뀐 이름으로 토큰 재발급
  const token = jwt.sign({ id: req.userId, name }, jwtSecret, {
    expiresIn: "1d",
  });
  res.cookie("token", token, { httpOnly: true });
  res.redirect("/projects");
});

module.exports = {
  getHome,
  getLogin,
  loginUser,
  getRegister,
  registerUser,
  logout,
  getProfile,
  updateProfile,
};
