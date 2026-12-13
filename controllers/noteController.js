/*
  메모 관리
*/

const asyncHandler = require("express-async-handler");
const Note = require("../models/Note");
const Project = require("../models/Project");
const { loadProjectPage, formatDate } = require("./projectController");

const inputError = "제목은 1~100자, 내용은 1~5,000자로 입력하세요.";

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

// 입력값 정리
const readInput = (body) => ({
  title: trimText(body.title),
  content: trimText(body.content),
});

// 입력값 길이 검사
const isValid = (input) =>
  input.title.length > 0 &&
  input.title.length <= 100 &&
  input.content.length > 0 &&
  input.content.length <= 5000;

// 내가 멤버인 프로젝트 찾기
const findMyProject = async (projectId, userId) => {
  if (!isId(projectId)) return null;
  return await Project.findOne({ _id: projectId, members: userId });
};

// 내가 멤버인 프로젝트의 메모 찾기
const findMyNote = async (req) => {
  if (!isId(req.params.noteId)) return null;
  const note = await Note.findById(req.params.noteId);
  if (!note) return null;
  const project = await findMyProject(note.projectId, req.userId);
  if (!project) return null;
  return { note, project };
};

// 메모 화면 그리기
const renderNotes = async (req, res, projectId, options) => {
  const opt = options || {};
  const page = await loadProjectPage(req, projectId);
  if (page.notFound) {
    return showError(req, res, 404, "프로젝트를 찾을 수 없습니다.");
  }
  if (!page.project) return res.redirect("/projects");

  const notes = await Note.find({ projectId: String(page.project._id) }).sort({
    createdAt: "desc",
  });

  res.status(opt.error ? 400 : 200).render("notes/index", {
    title: `메모 · ${page.project.name}`,
    userName: req.userName,
    userId: req.userId,
    activeMenu: "notes",
    activeTab: "notes",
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
    notes,
    formatDate,
    input: opt.input || {},
    error: opt.error || null,
    editing: opt.editing || null,
    selectedId: opt.selectedId || null,
  });
};

// @desc  메모 목록
// @route GET /notes/project/:projectId
const getAllNotes = asyncHandler(async (req, res) => {
  await renderNotes(req, res, req.params.projectId);
});

// @desc  메모 추가
// @route POST /notes
const createNote = asyncHandler(async (req, res) => {
  const project = await findMyProject(req.body.projectId, req.userId);
  if (!project) return showError(req, res, 404, "프로젝트를 찾을 수 없습니다.");
  const projectId = String(project._id);

  const input = readInput(req.body);
  if (!isValid(input)) {
    return renderNotes(req, res, projectId, { input, error: inputError });
  }
  await Note.create({
    projectId,
    userId: req.userId,
    title: input.title,
    content: input.content,
  });
  res.redirect(`/notes/project/${projectId}`);
});

// @desc  메모 보기 (?edit=1 이면 수정 모드)
// @route GET /notes/:noteId
const getNote = asyncHandler(async (req, res) => {
  const found = await findMyNote(req);
  if (!found) return showError(req, res, 404, "메모를 찾을 수 없습니다.");
  const note = found.note;

  const editing = req.query.edit === "1";
  if (editing && note.userId !== req.userId) {
    return showError(req, res, 403, "메모를 수정할 권한이 없습니다.");
  }
  await renderNotes(req, res, String(found.project._id), {
    selectedId: String(note._id),
    editing: editing ? note : null,
    input: editing ? note : {},
  });
});

// @desc  메모 수정
// @route PUT /notes/:noteId
const updateNote = asyncHandler(async (req, res) => {
  const found = await findMyNote(req);
  if (!found) return showError(req, res, 404, "메모를 찾을 수 없습니다.");
  const note = found.note;
  if (note.userId !== req.userId) {
    return showError(req, res, 403, "메모를 수정할 권한이 없습니다.");
  }

  const input = readInput(req.body);
  if (!isValid(input)) {
    return renderNotes(req, res, String(found.project._id), {
      input,
      editing: note,
      error: inputError,
    });
  }
  note.title = input.title;
  note.content = input.content;
  await note.save();
  res.redirect(`/notes/${note._id}`);
});

// @desc  메모 삭제
// @route DELETE /notes/:noteId
const deleteNote = asyncHandler(async (req, res) => {
  const found = await findMyNote(req);
  if (!found) return showError(req, res, 404, "메모를 찾을 수 없습니다.");
  if (found.note.userId !== req.userId) {
    return showError(req, res, 403, "메모를 삭제할 권한이 없습니다.");
  }
  await Note.deleteOne({ _id: found.note._id });
  res.redirect(`/notes/project/${found.project._id}`);
});

module.exports = { getAllNotes, createNote, getNote, updateNote, deleteNote };
