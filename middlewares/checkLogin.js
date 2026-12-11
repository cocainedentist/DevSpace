const jwt = require("jsonwebtoken");
const jwtSecret = process.env.JWT_SECRET;

// 로그인 확인
const checkLogin = (req, res, next) => {
  // 캐시 사용 안 함
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");

  const token = req.cookies.token;
  if (!token) {
    return res.redirect("/");
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);
    req.userId = decoded.id;
    req.userName = decoded.name;
    next();
  } catch (error) {
    return res.redirect("/");
  }
};

module.exports = checkLogin;
