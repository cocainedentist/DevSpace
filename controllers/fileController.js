/*
  파일 업로드
*/

const asyncHandler = require("express-async-handler");
const path = require("node:path");
const fs = require("node:fs/promises");
const File = require("../models/File");
const Project = require("../models/Project");
const { loadProjectPage } = require("./projectController");

// 담당: 최서진

// 이전에 올린 로컬 파일을 계속 내려받을 수 있도록 유지한다.
const uploadDir = path.join(__dirname, "..", "uploads");
const isId = (id) => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id);
const showError = (req, res, status, message) =>
  res.status(status).render("error", { title: "파일", message, userName: req.userName });

const findProject = (projectId, userId) => {
  if (!isId(projectId)) return null;
  return Project.findOne({ _id: projectId, members: userId });
};

// 원본 파일명은 화면과 다운로드 이름에만 쓰고 저장 경로에는 쓰지 않는다.
const getDiskPath = (file) => {
  const name = /^uploads\/([a-f0-9-]{36})$/.exec(file.filePath);
  return name ? path.join(uploadDir, name[1]) : null;
};

// @route GET /files, GET /files/project/:projectId
const getAllFiles = asyncHandler(async (req, res) => {
  const page = await loadProjectPage(req, req.params.projectId);
  if (page.notFound) return showError(req, res, 404, "프로젝트를 찾을 수 없습니다.");
  if (!page.project) return res.redirect("/projects");

  const files = await File.find({ projectId: String(page.project._id) }).sort({ createdAt: "desc" });
  res.render("files/index", {
    myProjects: page.myProjects,
    sharedProjects: page.sharedProjects,
    project: page.project,
    isOwner: page.isOwner,
    members: page.members,
    status: page.status,
    summary: page.summary,
    createdDate: page.createdDate,
    updatedDate: page.updatedDate,
    title: `파일 · ${page.project.name}`,
    userName: req.userName,
    activeMenu: "files",
    activeTab: "files",
    message: null,
    files,
    userId: req.userId,
  });
});

// @route POST /files
const uploadFile = asyncHandler(async (req, res) => {
  const { projectId, description } = req.body || {};
  const project = await findProject(projectId, req.userId);
  if (!project) return showError(req, res, 404, "프로젝트를 찾을 수 없습니다.");
  if (!req.file) return showError(req, res, 400, "올릴 파일을 선택하세요.");

  const originalName = req.file.originalname;
  let decodedName = originalName;

  // 한글 파일명이 UTF-8이 아닌 방식으로 읽혔을 때 복원한다.
  if (/^[\u0000-\u00ff]+$/.test(originalName)) {
    const utf8Name = Buffer.from(originalName, "latin1").toString("utf8");
    if (!utf8Name.includes("\uFFFD")) {
      decodedName = utf8Name;
    }
  }

  const fileName = (decodedName.split(/[\\/]/).pop() || "")
    .replace(/[\x00-\x1f\x7f]/g, "")
    .trim() || "download";

  // 파일 본체와 정보를 함께 저장한다. 라우터의 10MB 제한은 그대로 둔다.
  await File.create({
    projectId: String(project._id), userId: req.userId, fileName,
    filePath: "mongodb", data: req.file.buffer, size: req.file.size,
    description: typeof description === "string" ? description.trim() : "",
  });
  res.redirect(`/files/project/${project._id}`);
});

// @route GET /files/:fileId
const getFile = asyncHandler(async (req, res, next) => {
  const file = isId(req.params.fileId) ? await File.findById(req.params.fileId) : null;
  if (!file || !(await findProject(file.projectId, req.userId))) {
    return showError(req, res, 404, "파일을 찾을 수 없습니다.");
  }
  // 멤버 확인이 끝난 뒤에만 파일 본체를 DB에서 읽는다.
  if (file.filePath === "mongodb") {
    const stored = await File.findById(file._id).select("+data");
    if (!stored || !Buffer.isBuffer(stored.data)) {
      return showError(req, res, 404, "저장된 파일을 찾을 수 없습니다.");
    }
    res.attachment(file.fileName);
    res.set("Content-Type", "application/octet-stream");
    res.set("X-Content-Type-Options", "nosniff");
    return res.send(stored.data);
  }

  const diskPath = getDiskPath(file);
  if (!diskPath) return showError(req, res, 404, "저장된 파일을 찾을 수 없습니다.");
  res.download(diskPath, file.fileName, {
    headers: { "Content-Type": "application/octet-stream", "X-Content-Type-Options": "nosniff" },
  }, (err) => {
    if (!err) return;
    if (!res.headersSent && err.code === "ENOENT") return showError(req, res, 404, "저장된 파일을 찾을 수 없습니다.");
    next(err);
  });
});

// @route DELETE /files/:fileId (올린 사람 또는 프로젝트 소유자)
const deleteFile = asyncHandler(async (req, res) => {
  const file = isId(req.params.fileId) ? await File.findById(req.params.fileId) : null;
  const project = file && await findProject(file.projectId, req.userId);
  if (!project) return showError(req, res, 404, "파일을 찾을 수 없습니다.");
  if (file.userId !== req.userId && project.userId !== req.userId) {
    return showError(req, res, 403, "파일을 삭제할 권한이 없습니다.");
  }
  const diskPath = getDiskPath(file);
  if (diskPath) {
    await fs.unlink(diskPath).catch((err) => { if (err.code !== "ENOENT") throw err; });
  }
  await File.deleteOne({ _id: file._id });
  res.redirect(`/files/project/${project._id}`);
});

module.exports = { getAllFiles, uploadFile, getFile, deleteFile };
