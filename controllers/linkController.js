/*
  링크 관리
*/

const asyncHandler = require("express-async-handler");
const Link = require("../models/Link");
const Project = require("../models/Project");
const { loadProjectPage } = require("./projectController");

// id 형식 확인 (형식이 틀리면 findById에서 에러남)
const isId = (id) => /^[a-f0-9]{24}$/i.test(id);

// 앞뒤 공백 제거 (문자열이 아니면 빈 문자열)
const trimText = (value) => (typeof value === "string" ? value.trim() : "");

// 에러 화면
const showError = (req, res, status, message) => {
  res.status(status).render("error", {
    title: String(status),
    message,
    userName: req.userName,
  });
};

// http, https 주소만 허용 (아니면 null)
const parseUrl = (value) => {
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") return url;
    return null;
  } catch (err) {
    return null;
  }
};

// 내가 멤버인 프로젝트 찾기
const findMyProject = async (projectId, userId) => {
  if (!isId(projectId)) return null;
  return await Project.findOne({ _id: projectId, members: userId });
};

// 내가 멤버인 프로젝트의 링크 찾기
const findMyLink = async (req) => {
  if (!isId(req.params.linkId)) return null;
  const link = await Link.findById(req.params.linkId);
  if (!link) return null;
  const project = await findMyProject(link.projectId, req.userId);
  if (!project) return null;
  return { link, project };
};

// 링크 화면 그리기
const renderLinks = async (req, res, projectId, input, error) => {
  const page = await loadProjectPage(req, projectId);
  if (page.notFound) {
    return showError(req, res, 404, "프로젝트를 찾을 수 없습니다.");
  }
  if (!page.project) return res.redirect("/projects");

  const links = await Link.find({ projectId: String(page.project._id) }).sort({
    createdAt: "desc",
  });

  // 목록에 도메인 같이 표시
  const linkList = links.map((link) => {
    const url = parseUrl(link.url);
    return { link, domain: url ? url.hostname : "" };
  });

  res.status(error ? 400 : 200).render("links/index", {
    title: `링크 · ${page.project.name}`,
    userName: req.userName,
    userId: req.userId,
    activeMenu: "links",
    activeTab: "links",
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
    links: linkList,
    input: input || {},
    error: error || null,
  });
};

// @desc  링크 목록
// @route GET /links/project/:projectId
const getAllLinks = asyncHandler(async (req, res) => {
  await renderLinks(req, res, req.params.projectId);
});

// @desc  링크 추가
// @route POST /links
const createLink = asyncHandler(async (req, res) => {
  const project = await findMyProject(req.body.projectId, req.userId);
  if (!project) return showError(req, res, 404, "프로젝트를 찾을 수 없습니다.");
  const projectId = String(project._id);

  const input = {
    title: trimText(req.body.title),
    url: trimText(req.body.url),
    description: trimText(req.body.description),
  };
  const url = parseUrl(input.url);
  if (!input.title || input.title.length > 100 || !url) {
    return renderLinks(
      req,
      res,
      projectId,
      input,
      "제목과 주소를 확인하세요. 주소는 http:// 또는 https://로 시작해야 합니다.",
    );
  }
  await Link.create({
    projectId,
    userId: req.userId,
    title: input.title,
    url: url.href,
    description: input.description,
  });
  res.redirect(`/links/project/${projectId}`);
});

// @desc  링크 열기
// @route GET /links/:linkId
const getLink = asyncHandler(async (req, res) => {
  const found = await findMyLink(req);
  const url = found ? parseUrl(found.link.url) : null;
  if (!url) return showError(req, res, 404, "링크를 찾을 수 없습니다.");
  res.redirect(url.href);
});

// @desc  링크 삭제 (작성자 또는 관리자)
// @route DELETE /links/:linkId
const deleteLink = asyncHandler(async (req, res) => {
  const found = await findMyLink(req);
  if (!found) return showError(req, res, 404, "링크를 찾을 수 없습니다.");
  const { link, project } = found;
  if (link.userId !== req.userId && project.userId !== req.userId) {
    return showError(req, res, 403, "링크를 삭제할 권한이 없습니다.");
  }
  await Link.deleteOne({ _id: link._id });
  res.redirect(`/links/project/${project._id}`);
});

module.exports = { getAllLinks, createLink, getLink, deleteLink };
