const asyncHandler = require("express-async-handler");
const Note = require("../models/Note");
const Project = require("../models/Project");
const { loadProjectPage } = require("./projectController");

const isId = (id) => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id);
const showError = (req, res, status, message) =>
  res.status(status).render("error", { title: "메모", message, userName: req.userName });
const projectUrl = (id) => `/notes/project/${id}`;
const readInput = (body = {}) => ({
  title: typeof body.title === "string" ? body.title.trim() : "",
  content: typeof body.content === "string" ? body.content.trim() : "",
});
const valid = ({ title, content }) => title.length > 0 && title.length <= 100 && content.length > 0 && content.length <= 5000;
const inputError = "제목은 1~100자, 내용은 1~5,000자로 작성해 주세요.";

const renderNotes = async (req, res, projectId, { input = {}, error = null, editing = null, selectedId = null } = {}) => {
  const page = await loadProjectPage(req, projectId);
  if (page.notFound) return showError(req, res, 404, "프로젝트를 찾을 수 없습니다.");
  if (!page.project) return res.redirect("/projects");
  const notes = await Note.find({ projectId: String(page.project._id) }).sort({ createdAt: -1 });
  res.status(error ? 400 : 200).render("notes/index", {
    ...page, title: `메모 · ${page.project.name}`, userName: req.userName, userId: req.userId,
    activeMenu: "notes", activeTab: "notes", message: null, notes, input, error, editing, selectedId,
  });
};

const findProject = (id, userId) => isId(id) ? Project.findOne({ _id: id, members: userId }) : null;
const findNote = async (req) => {
  if (!isId(req.params.noteId)) return null;
  const note = await Note.findById(req.params.noteId);
  if (!note) return null;
  const project = await findProject(note.projectId, req.userId);
  return project ? { note, project } : null;
};

// @route GET /notes, GET /notes/project/:projectId
const getAllNotes = asyncHandler(async (req, res) => {
  if (req.params.projectId && !isId(req.params.projectId)) return showError(req, res, 404, "프로젝트를 찾을 수 없습니다.");
  await renderNotes(req, res, req.params.projectId);
});

// @route POST /notes
const createNote = asyncHandler(async (req, res) => {
  const project = await findProject(req.body?.projectId, req.userId);
  if (!project) return showError(req, res, 404, "프로젝트를 찾을 수 없습니다.");
  const input = readInput(req.body);
  if (!valid(input)) return renderNotes(req, res, String(project._id), { input, error: inputError });
  await Note.create({ ...input, projectId: String(project._id), userId: req.userId });
  res.redirect(projectUrl(project._id));
});

// @route GET /notes/:noteId
const getNote = asyncHandler(async (req, res) => {
  const found = await findNote(req);
  if (!found) return showError(req, res, 404, "메모를 찾을 수 없습니다.");
  const { note, project } = found;
  const editing = req.query.edit === "1";
  if (editing && note.userId !== req.userId) return showError(req, res, 403, "메모를 수정할 권한이 없습니다.");
  await renderNotes(req, res, String(project._id), {
    selectedId: String(note._id), editing: editing ? note : null, input: editing ? note : {},
  });
});

// @route PUT /notes/:noteId
const updateNote = asyncHandler(async (req, res) => {
  const found = await findNote(req);
  if (!found) return showError(req, res, 404, "메모를 찾을 수 없습니다.");
  const { note, project } = found;
  if (note.userId !== req.userId) return showError(req, res, 403, "메모를 수정할 권한이 없습니다.");
  const input = readInput(req.body);
  if (!valid(input)) return renderNotes(req, res, String(project._id), { input, editing: note, error: inputError });
  await Note.updateOne({ _id: note._id, userId: req.userId }, { $set: input });
  res.redirect(`/notes/${note._id}`);
});

// @route DELETE /notes/:noteId
const deleteNote = asyncHandler(async (req, res) => {
  const found = await findNote(req);
  if (!found) return showError(req, res, 404, "메모를 찾을 수 없습니다.");
  const { note, project } = found;
  if (note.userId !== req.userId) return showError(req, res, 403, "메모를 삭제할 권한이 없습니다.");
  await Note.deleteOne({ _id: note._id, userId: req.userId });
  res.redirect(projectUrl(project._id));
});

module.exports = { getAllNotes, createNote, getNote, updateNote, deleteNote };
