const jwt = require("jsonwebtoken");
const jwtSecret = process.env.JWT_SECRET;

// 로그인 확인 미들웨어 (ch13, ch15)
// 쿠키에 토큰이 없거나 잘못된 토큰이면 첫 화면으로 보낸다
const checkLogin = (req, res, next) => {
  // 로그아웃 후 뒤로가기로 이전 화면이 보이지 않도록 캐시 사용 안 함
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");

  const token = req.cookies.token;
  if (!token) {
    return res.redirect("/");
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);
    req.userId = decoded.id; // 로그인한 사용자 id (컨트롤러에서 사용)
    req.userName = decoded.name; // 화면에 보여줄 이름 (컨트롤러가 render 할 때 넘김)
    next();
  } catch (error) {
    return res.redirect("/");
  }
};

module.exports = checkLogin;
