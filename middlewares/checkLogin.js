const jwt = require("jsonwebtoken");
const jwtSecret = process.env.JWT_SECRET;

// 로그인 확인 미들웨어 (ch13, ch15)
// 쿠키에 토큰이 없거나 잘못된 토큰이면 로그인 화면으로 보낸다
const checkLogin = (req, res, next) => {
  // 로그아웃 후 뒤로가기로 이전 화면이 보이지 않도록 캐시 사용 안 함
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");

  const token = req.cookies.token;
  if (!token) {
    return res.redirect("/");
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);
    req.userId = decoded.id;
    req.userName = decoded.name;
    res.locals.userName = decoded.name; // 레이아웃·상단 바에서 사용자 이름 표시용
    return next();
  } catch (error) {
    return res.redirect("/");
  }
};

module.exports = checkLogin;
