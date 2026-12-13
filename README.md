# DevSpace
" version: 1.0.0

개발 팀이 작업, 코드, 메모, 링크, 파일을 프로젝트별로 모아 관리하는 협업 웹 서비스입니다.

2026-2 고급웹프로그래밍 기말 프로젝트 · 팀 화스트 페이스 (202121035 이동현, 202221040 최서진)

## 주요 기능

| 기능 | 설명 |
|---|---|
| 로그인 | 회원가입, 로그인/로그아웃, 내 정보 수정 |
| 프로젝트 | 생성, 수정, 삭제, 이메일로 팀원 초대, 진행률과 내 할 일을 보여주는 대시보드 |
| 작업 | To do → In Progress → Need Review → Done 4단계 관리, 담당자 · 기한 · 우선순위 지정 |
| 코드 | 코드 저장, 수정, 삭제, 언어에 맞는 확장자로 다운로드 |
| 메모 | 프로젝트 메모 작성, 수정, 삭제 (수정 · 삭제는 작성자만) |
| 링크 | 참고 링크 공유, 삭제 |
| 파일 | 파일 업로드(10MB 이하), 다운로드, 삭제 |
| 검색 | 내가 속한 프로젝트의 모든 자료를 제목으로 검색 |

프로젝트 자료는 로그인한 프로젝트 멤버만 볼 수 있습니다.

## 기술 스택

- **서버:** Node.js, Express
- **화면:** EJS, express-ejs-layouts, CSS
- **DB:** MongoDB Atlas, Mongoose
- **인증:** bcrypt, JSON Web Token, cookie-parser
- **파일 업로드:** multer

## 실행 방법

- 추가예정

## 폴더 구조

```
DevSpace
├── app.js          서버 시작, 미들웨어와 라우트 등록
├── config/         DB 연결
├── routes/         주소와 컨트롤러 연결
├── middlewares/    로그인 확인
├── controllers/    기능별 처리
├── models/         DB 스키마
├── views/          EJS 화면
├── public/         CSS, 이미지
└── uploads/        업로드된 파일 (Git에는 올라가지 않음)
```

요청은 `routes → controllers → models → views` 순서로 처리됩니다.

## 주요 경로

| 경로 | 기능 |
|---|---|
| `/` | 첫 화면 |
| `/login`, `/register`, `/logout`, `/profile` | 로그인, 회원가입, 로그아웃, 내 정보 |
| `/projects` | 프로젝트 대시보드 |
| `/tasks` | 작업 |
| `/snippets` | 코드 |
| `/notes` | 메모 |
| `/links` | 링크 |
| `/files` | 파일 |
| `/search?keyword=검색어` | 검색 |

## 팀원

| 이름 | 담당 |
|---|---|
| 이동현 | 로그인, 코드, 링크, 검색, DB 및 백엔드 개발 |
| 최서진 | 프로젝트, 메모, 작업, 파일, DB 및 백엔드 개발 |
