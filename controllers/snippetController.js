/*
  코드 관리
*/

const asyncHandler = require("express-async-handler");
const Snippet = require("../models/Snippet");
const Project = require("../models/Project");
const { loadProjectPage, formatDate } = require("./projectController");
const hoverLayout = "layouts/hoverLayout";

// 언어 목록 및 확장자
const languages = [
  { key: "javascript", label: "JavaScript", ext: ".js" },
  { key: "html", label: "HTML", ext: ".html" },
  { key: "css", label: "CSS", ext: ".css" },
  { key: "etc", label: "직접입력", ext: ".txt" },
];

// 언어 이름 찾기
const languageLabel = (key) => {
  const found = languages.filter((l) => l.key === key);
  return found.length > 0 ? found[0].label : "직접입력";
};

// 다운로드 파일 이름
const fileNameOf = (snippet) => {
  const found = languages.filter((l) => l.key === snippet.language);
  const lang = found.length > 0 ? found[0] : languages[3];
  let name = snippet.title;

  // 기타는 적은 이름 그대로 - 확장자 없으면 .txt 추가
  if (lang.key === "etc") return name.includes(".") ? name : name + ".txt";

  // 이미 붙은 확장자는 떼고 언어 확장자 붙이기
  const parts = name.split(".");
  const known = languages.map((l) => l.ext.slice(1));
  if (
    parts.length > 1 &&
    known.includes(parts[parts.length - 1].toLowerCase())
  ) {
    parts.pop();
    name = parts.join(".");
  }
  return name + lang.ext;
};

// 내가 멤버인 프로젝트의 코드 찾기
const findMySnippet = async (req) => {
  const snippet = await Snippet.findById(req.params.snippetId);
  if (!snippet) return null;
  const project = await Project.findOne({
    _id: snippet.projectId,
    members: req.userId,
  });
  if (!project) return null;
  return snippet;
};

// error - 404
const notFound = (req, res) => {
  res
    .status(404)
    .render("error", {
      title: "404",
      message: "코드를 찾을 수 없습니다.",
      userName: req.userName,
    });
};

// 추가 / 수정 창 그리기
const renderForm = (res, snippet, error, status) => {
  res.status(status || 200).render("snippets/edit", {
    title: snippet._id ? "코드 수정" : "새 코드",
    snippet,
    languages,
    error,
    layout: hoverLayout,
    closeHref: `/snippets/project/${snippet.projectId}`,
  });
};

// @desc  코드 목록
// @route GET /snippets/project/:projectId
const getAllSnippets = asyncHandler(async (req, res) => {
  const page = await loadProjectPage(req, req.params.projectId);
  if (page.notFound) {
    // error - 404
    return res
      .status(404)
      .render("error", {
        title: "404",
        message: "프로젝트를 찾을 수 없습니다.",
        userName: req.userName,
      });
  }
  if (!page.project) return res.redirect("/projects");

  const snippets = await Snippet.find({
    projectId: String(page.project._id),
  }).sort({ updatedAt: "desc" });

  res.render("snippets/index", {
    title: `코드 · ${page.project.name}`,
    userName: req.userName,
    activeMenu: "snippets",
    activeTab: "snippets",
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
    snippets,
    languageLabel,
    fileNameOf,
    formatDate,
  });
});

// @desc  새 코드 창
// @route GET /snippets/new/:projectId
const newSnippetForm = asyncHandler(async (req, res) => {
  const project = await Project.findOne({
    _id: req.params.projectId,
    members: req.userId,
  });
  if (!project) return notFound(req, res);
  renderForm(
    res,
    {
      projectId: req.params.projectId,
      title: "",
      code: "",
      language: "javascript",
    },
    null,
  );
});

// @desc  코드 추가
// @route POST /snippets
const createSnippet = asyncHandler(async (req, res) => {
  const { projectId, title, code, language } = req.body;
  const project = await Project.findOne({
    _id: projectId,
    members: req.userId,
  });
  if (!project) return notFound(req, res);

  if (!title || !code) {
    return renderForm(
      res,
      { projectId, title, code, language },
      "파일 이름과 코드를 입력하세요.",
      400,
    );
  }
  await Snippet.create({
    projectId,
    userId: req.userId,
    title,
    code,
    language,
  });
  res.redirect(`/snippets/project/${projectId}`);
});

// @desc  코드 상세 수정 창
// @route GET /snippets/:snippetId
const getSnippet = asyncHandler(async (req, res) => {
  const snippet = await findMySnippet(req);
  if (!snippet) return notFound(req, res);
  renderForm(res, snippet, null);
});

// @desc  코드 수정
// @route PUT /snippets/:snippetId
const updateSnippet = asyncHandler(async (req, res) => {
  const snippet = await findMySnippet(req);
  if (!snippet) return notFound(req, res);

  const { title, code, language } = req.body;
  if (!title || !code) {
    return renderForm(
      res,
      { _id: snippet._id, projectId: snippet.projectId, title, code, language },
      "파일 이름과 코드를 입력하세요.",
      400,
    );
  }
  snippet.title = title;
  snippet.code = code;
  snippet.language = language;
  await snippet.save();
  res.redirect(`/snippets/project/${snippet.projectId}`);
});

// @desc  코드 파일로 다운로드
// @route GET /snippets/:snippetId/download
const downloadSnippet = asyncHandler(async (req, res) => {
  const snippet = await findMySnippet(req);
  if (!snippet) return notFound(req, res);

  res.attachment(fileNameOf(snippet));
  res.send(snippet.code);
});

// @desc  코드 삭제
// @route DELETE /snippets/:snippetId
const deleteSnippet = asyncHandler(async (req, res) => {
  const snippet = await findMySnippet(req);
  if (!snippet) return notFound(req, res);
  await Snippet.deleteOne({ _id: snippet._id });
  res.redirect(`/snippets/project/${snippet.projectId}`);
});

module.exports = {
  getAllSnippets,
  newSnippetForm,
  createSnippet,
  getSnippet,
  updateSnippet,
  downloadSnippet,
  deleteSnippet,
};
