<p align="center">
  <img src="public/images/logo.svg" alt="DevSpace" height="60">
</p>

<p align="center">
  흩어진 코드, 메모, 링크, 작업을 한곳에 모아 팀과 함께 관리하는 개발자 협업 공간
</p>

---

2026-2 고급웹프로그래밍 기말 프로젝트 · 팀 **화스트 페이스**

## 주요 기능

| 기능 | 주소 | 상태 |
|---|---|---|
| 로그인 · 회원가입 · 내 정보 수정 | `/login`, `/register`, `/profile` | ✅ |
| 프로젝트 관리 + 대시보드 + 팀원 초대 | `/projects` | ✅ |
| 작업 보드 | `/tasks` | 🔶 보기만 완료 |
| 코드 스니펫 | `/snippets` | ⏳ |
| 메모 | `/notes` | ⏳ |
| 링크 | `/links` | ⏳ |
| 파일 | `/files` | ⏳ |
| 통합 검색 | `/search` | ⏳ |
| AI 분류 · 요약 | `/ai/classify`, `/ai/summary` | ⏳ |

## 기술 스택

- **Backend**: Node.js, Express 5
- **View**: EJS, express-ejs-layouts
- **DB**: MongoDB Atlas, Mongoose
- **인증**: bcrypt, JWT (jsonwebtoken), cookie-parser
- **기타**: dotenv, method-override, express-async-handler, Font Awesome

## 실행 방법

```bash
git clone https://github.com/cocainedentist/DevSpace.git
cd DevSpace
npm install
```

루트에 `.env` 파일을 만들고 아래 값을 채웁니다.

```
DB_CONNECT=mongodb+srv://<아이디>:<비밀번호>@<클러스터 주소>/devspace
JWT_SECRET=<아무 긴 문자열>
PORT=3000
```

```bash
npm run dev   # 개발 (저장하면 자동 재시작)
npm start     # 일반 실행
```

브라우저에서 http://localhost:3000 접속

## 폴더 구조

```
DevSpace/
├─ app.js           서버 시작점 (미들웨어, 라우터 연결)
├─ config/          DB 연결
├─ middlewares/     로그인 확인 (checkLogin)
├─ models/          DB 스키마 (User, Project, Task, Snippet, Note, Link, File)
├─ routes/          주소 → 컨트롤러 연결
├─ controllers/     기능별 처리 로직
├─ views/           EJS 화면 (layouts, partials, 기능별 폴더)
├─ public/          CSS, 이미지
└─ uploads/         업로드 파일 저장 폴더
```

## 팀원

| 이름 | 역할 |
|---|---|
| 이동현 | 백엔드, DB, 발표 · 로그인, 코드, 링크, 검색, AI |
| 최서진 | 프론트엔드, 백엔드, 문서 · 프로젝트, 메모, 작업, 파일, AI |
