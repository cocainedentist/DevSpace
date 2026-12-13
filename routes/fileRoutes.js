/*
  파일 관리 라우트
*/

const express = require("express");
const multer = require("multer");
const router = express.Router();
const { getAllFiles, uploadFile, getFile, deleteFile } = require("../controllers/fileController");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 2, fieldSize: 4096 },
}).single("file");

// 업로드 폼에서 파일 한 개와 프로젝트 ID, 설명을 받는다.
const readFile = (req, res, next) => {
  upload(req, res, (err) => {
    if (!err) return next();
    return res.status(err.code === "LIMIT_FILE_SIZE" ? 413 : 400).render("error", {
      title: "파일 업로드",
      message: err.code === "LIMIT_FILE_SIZE" ? "파일은 10MB 이하만 올릴 수 있습니다." : "업로드 양식을 확인하세요.",
      userName: req.userName,
    });
  });
};

router.get("/project/:projectId", getAllFiles);
router.route("/").get(getAllFiles).post(readFile, uploadFile);
router.route("/:fileId").get(getFile).delete(deleteFile);

module.exports = router;
