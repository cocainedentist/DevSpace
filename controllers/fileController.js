/*
  파일 관리
*/

const asyncHandler = require("express-async-handler");
const File = require("../models/File");
const Project = require("../models/Project");
const { loadProjectPage } = require("./projectController");

// id 형식 확인 (형식이 틀리면 findById에서 에러남)
const isId = (id) => /^[a-f0-9]{24}$/i.test(id);

// 에러 화면
const showError = (req, res, status, message) => {
  res.status(status).render("error", {
    title: String(status),
    message,
    userName: req.userName,
  });
};

// 내가 멤버인 프로젝트 찾기
const findMyProject = async (projectId, userId) => {
  if (!isId(projectId)) return null;
  return await Project.findOne({ _id: projectId, members: userId });
};

// 내가 멤버인 프로젝트의 파일 찾기
const findMyFile = async (req) => {
  if (!isId(req.params.fileId)) return null;
  const file = await File.findById(req.params.fileId);
  if (!file) return null;
  const project = await findMyProject(file.projectId, req.userId);
  if (!project) return null;
  return { file, project };
};

// 한글 파일명 복원 (multer가 latin1로 읽음)
const decodeFileName = (name) => {
  const utf8Name = Buffer.from(name, "latin1").toString("utf8");
  return utf8Name.includes("�") ? name : utf8Name;
};

// @desc  파일 목록
// @route GET /files/project/:projectId
const getAllFiles = asyncHandler(async (req, res) => {
  const page = await loadProjectPage(req, req.params.projectId);
  if (page.notFound) {
    return showError(req, res, 404, "프로젝트를 찾을 수 없습니다.");
  }
  if (!page.project) return res.redirect("/projects");

  const files = await File.find({ projectId: String(page.project._id) }).sort({
    createdAt: "desc",
  });

  res.render("files/index", {
    title: `파일 · ${page.project.name}`,
    userName: req.userName,
    userId: req.userId,
    activeMenu: "files",
    activeTab: "files",
    myProjects: page.myProjects,
    sharedProjects: page.sharedProjects,
    project: page.project,
    isOwner: page.isOwner,
    members: page.members,
    status: page.status,
    summary: page.summary,
    createdDate: page.createdDate,
    updatedDate: page.updatedDate,
    message: null,
    files,
  });
});

// @desc  파일 업로드 (DB에 저장)
// @route POST /files
const uploadFile = asyncHandler(async (req, res) => {
  const project = await findMyProject(req.body.projectId, req.userId);
  if (!project) return showError(req, res, 404, "프로젝트를 찾을 수 없습니다.");
  if (!req.file) return showError(req, res, 400, "올릴 파일을 선택하세요.");

  const { description } = req.body;
  await File.create({
    projectId: String(project._id),
    userId: req.userId,
    fileName: decodeFileName(req.file.originalname),
    data: req.file.buffer,
    size: req.file.size,
    description: typeof description === "string" ? description.trim() : "",
  });
  res.redirect(`/files/project/${project._id}`);
});

// @desc  파일 다운로드
// @route GET /files/:fileId
const getFile = asyncHandler(async (req, res) => {
  const found = await findMyFile(req);
  if (!found) return showError(req, res, 404, "파일을 찾을 수 없습니다.");

  // 파일 내용은 기본 조회에서 빠져 있어서 따로 가져옴
  const stored = await File.findById(found.file._id).select("+data");
  if (!stored || !stored.data) {
    return showError(req, res, 404, "저장된 파일을 찾을 수 없습니다.");
  }
  res.attachment(stored.fileName);
  res.send(stored.data);
});

// @desc  파일 삭제 (올린 사람 또는 관리자)
// @route DELETE /files/:fileId
const deleteFile = asyncHandler(async (req, res) => {
  const found = await findMyFile(req);
  if (!found) return showError(req, res, 404, "파일을 찾을 수 없습니다.");
  const { file, project } = found;
  if (file.userId !== req.userId && project.userId !== req.userId) {
    return showError(req, res, 403, "파일을 삭제할 권한이 없습니다.");
  }
  await File.deleteOne({ _id: file._id });
  res.redirect(`/files/project/${project._id}`);
});

module.exports = { getAllFiles, uploadFile, getFile, deleteFile };
