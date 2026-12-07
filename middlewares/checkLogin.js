const jwt = require("jsonwebtoken");
const User = require("../models/User");
const jwtSecret = process.env.JWT_SECRET;

// 로그인 확인 미들웨어 (ch13, ch15)
// 쿠키에 토큰이 없거나 잘못된 토큰이면 첫 화면으로 보낸다
const checkLogin = async (req, res, next) => {
  // 로그아웃 후 뒤로가기로 이전 화면이 보이지 않도록 캐시 사용 안 함
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");

  const token = req.cookies.token;
  if (!token) {
    return res.redirect("/");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, jwtSecret);
  } catch (error) {
    return res.redirect("/");
  }

  // 내 정보(이름, 이메일, 한 줄 소개)를 DB에서 읽어 모든 화면에서 쓸 수 있게 한다
  // (이름을 수정하면 토큰을 다시 만들지 않아도 바로 반영된다)
  try {
    const me = await User.findById(decoded.id).select("name email bio");
    if (!me) {
      res.clearCookie("token");
      return res.redirect("/");
    }
    req.userId = decoded.id;
    req.userName = me.name;
    res.locals.userName = me.name; // 레이아웃·상단 바에서 사용자 이름 표시용
    res.locals.me = me; // 내 정보 수정 창에서 사용
    res.locals.currentPath = req.originalUrl; // 내 정보 저장 후 돌아올 주소
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = checkLogin;
