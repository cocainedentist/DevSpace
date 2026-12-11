const asyncHandler = require("express-async-handler");
const Project = require("../models/Project");
const Task = require("../models/Task");
const Snippet = require("../models/Snippet");
const Note = require("../models/Note");
const Link = require("../models/Link");
const File = require("../models/File");

// 담당: 이동현

// 글자에 검색어가 들어 있는지 (대소문자 무시)
const hasKeyword = (text, keyword) => text.toLowerCase().includes(keyword.toLowerCase());

// @desc  전체 검색 (내 프로젝트 안에서 제목 검색)
// @route GET /search?keyword=
const search = asyncHandler(async (req, res) => {
  const keyword = (req.query.keyword || "").trim();
  if (!keyword) return res.redirect("/projects");

  // 내가 멤버인 프로젝트
  const projects = await Project.find({ members: req.userId });

  // 프로젝트별 자료 모으기
  let tasks = [];
  let snippets = [];
  let notes = [];
  let links = [];
  let files = [];
  for (let i = 0; i < projects.length; i++) {
    const projectId = String(projects[i]._id);
    tasks = tasks.concat(await Task.find({ projectId }));
    snippets = snippets.concat(await Snippet.find({ projectId }));
    notes = notes.concat(await Note.find({ projectId }));
    links = links.concat(await Link.find({ projectId }));
    files = files.concat(await File.find({ projectId }));
  }

  // 검색어가 들어간 것만 남기기
  const results = {
    projects: projects.filter((p) => hasKeyword(p.name, keyword)),
    tasks: tasks.filter((t) => hasKeyword(t.title, keyword)),
    snippets: snippets.filter((s) => hasKeyword(s.title, keyword)),
    notes: notes.filter((n) => hasKeyword(n.title, keyword)),
    links: links.filter((l) => hasKeyword(l.title, keyword)),
    files: files.filter((f) => hasKeyword(f.fileName, keyword)),
  };

  // 프로젝트 id → 이름
  const projectNames = {};
  projects.forEach((p) => (projectNames[String(p._id)] = p.name));

  res.render("search", {
    title: `"${keyword}" 검색`,
    userName: req.userName,
    activeMenu: "search",
    keyword,
    results,
    projectNames,
  });
});

module.exports = { search };
