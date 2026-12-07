require("dotenv").config({ quiet: true });
const express = require("express");
const expressLayouts = require("express-ejs-layouts");
const cookieParser = require("cookie-parser");
const methodOverride = require("method-override");
const dbConnect = require("./config/dbConnect");
const checkLogin = require("./middlewares/checkLogin");

const app = express();
const port = process.env.PORT || 3000;

dbConnect();

// 뷰 엔진 + 레이아웃 (기본 레이아웃: views/layouts/mainLayout.ejs)
app.use(expressLayouts);
app.set("layout", "layouts/mainLayout");
app.set("view engine", "ejs");
app.set("views", "./views");

// 정적 파일 폴더(public) 등록
app.use(express.static("./public"));

// 바디파서, method-override(PUT, DELETE), 쿠키 파서
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.use(cookieParser());

// 로그인 없이 접근 가능: 로그인, 회원가입, 로그아웃
app.use("/", require("./routes/authRoutes"));

// 여기부터는 로그인 필요 (checkLogin 미들웨어)
app.use("/projects", checkLogin, require("./routes/projectRoutes"));
app.use("/snippets", checkLogin, require("./routes/snippetRoutes"));
app.use("/notes", checkLogin, require("./routes/noteRoutes"));
app.use("/links", checkLogin, require("./routes/linkRoutes"));
app.use("/tasks", checkLogin, require("./routes/taskRoutes"));
app.use("/files", checkLogin, require("./routes/fileRoutes"));
app.use("/search", checkLogin, require("./routes/searchRoutes"));
app.use("/ai", checkLogin, require("./routes/aiRoutes"));

// 404
app.use((req, res) => {
  res.status(404).render("error", { title: "404", message: "페이지를 찾을 수 없습니다." });
});

// 에러 처리 미들웨어
app.use((err, req, res, next) => {
  if (err.name === "CastError") err.status = 404; // 잘못된 형식의 id
  if (!err.status || err.status >= 500) console.error(err);
  res.status(err.status || 500).render("error", { title: "오류", message: err.message });
});

app.listen(port, () => {
  console.log(`${port}번 포트에서 서버 실행 중`);
});
