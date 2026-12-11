/*
  링크 공유
*/

const asyncHandler = require("express-async-handler");
const Link = require("../models/Link");
const Project = require("../models/Project");
const { loadProjectPage } = require("./projectController");

const isId = (id) => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id);
const showError = (req, res, status, message) =>
  res.status(status).render("error", { title: "링크", message, userName: req.userName });

// 웹 주소만 허용한다. 서버에서 외부 사이트를 열거나 내용을 가져오지 않는다.
const parseWebUrl = (value) => {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.trim());
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
};

const renderLinks = async (req, res, projectId, input = {}, error = null) => {
  const page = await loadProjectPage(req, projectId);
  if (page.notFound) return showError(req, res, 404, "프로젝트를 찾을 수 없습니다.");
  if (!page.project) return res.redirect("/projects");
  const links = await Link.find({ projectId: String(page.project._id) }).sort({ createdAt: "desc" });
  res.status(error ? 400 : 200).render("links/index", {
    ...page,
    title: `링크 · ${page.project.name}`,
    userName: req.userName,
    activeMenu: "links",
    activeTab: "links",
    message: null,
    userId: req.userId,
    links: links.map((link) => ({ link, domain: parseWebUrl(link.url)?.hostname || "" })),
    input,
    error,
  });
};

// @route GET /links, GET /links/project/:projectId
const getAllLinks = asyncHandler(async (req, res) => {
  await renderLinks(req, res, req.params.projectId);
});

// @route POST /links
const createLink = asyncHandler(async (req, res) => {
  const { projectId, title, url, description } = req.body || {};
  const project = isId(projectId) && await Project.findOne({ _id: projectId, members: req.userId });
  if (!project) return showError(req, res, 404, "프로젝트를 찾을 수 없습니다.");

  const input = {
    title: typeof title === "string" ? title.trim() : "",
    url: typeof url === "string" ? url.trim() : "",
    description: typeof description === "string" ? description.trim() : "",
  };
  const address = parseWebUrl(input.url);
  if (!input.title || input.title.length > 100 || input.description.length > 300 || input.url.length > 2048 || !address) {
    return renderLinks(req, res, projectId, input, "제목과 주소를 확인해 주세요. 주소는 http:// 또는 https://로 시작해야 해요.");
  }
  await Link.create({ ...input, url: address.href, projectId: String(project._id), userId: req.userId });
  res.redirect(`/links/project/${project._id}`);
});

const findMyLink = async (req) => {
  if (!isId(req.params.linkId)) return null;
  const link = await Link.findById(req.params.linkId);
  if (!link || !isId(link.projectId)) return null;
  const project = await Project.findOne({ _id: link.projectId, members: req.userId });
  return project ? { project, link } : null;
};

// @route GET /links/:linkId
const getLink = asyncHandler(async (req, res) => {
  const found = await findMyLink(req);
  const url = found && parseWebUrl(found.link.url);
  if (!url) return showError(req, res, 404, "열 수 있는 링크를 찾지 못했습니다.");
  res.redirect(url.href);
});

// @route DELETE /links/:linkId
const deleteLink = asyncHandler(async (req, res) => {
  const found = await findMyLink(req);
  if (!found) return showError(req, res, 404, "링크를 찾을 수 없습니다.");
  const { project, link } = found;
  if (link.userId !== req.userId && project.userId !== req.userId) {
    return showError(req, res, 403, "링크를 삭제할 권한이 없습니다.");
  }
  await Link.deleteOne({ _id: link._id });
  res.redirect(`/links/project/${project._id}`);
});

module.exports = { getAllLinks, createLink, getLink, deleteLink };
