/*
  파일 업로드
*/

const asyncHandler = require("express-async-handler");
const File = require("../models/File");

// @route GET /files/project/:projectId
const getAllFiles = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", {
    title: "파일 업로드",
    userName: req.userName,
    activeMenu: "files",
    route: "GET /files/project/:projectId",
  });
});

// @route POST /files
const uploadFile = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", {
    title: "파일 업로드",
    userName: req.userName,
    activeMenu: "files",
    route: "POST /files",
  });
});

// @route GET /files/:fileId (다운로드)
const getFile = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", {
    title: "파일 업로드",
    userName: req.userName,
    activeMenu: "files",
    route: "GET /files/:fileId (다운로드)",
  });
});

// @route DELETE /files/:fileId
const deleteFile = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", {
    title: "파일 업로드",
    userName: req.userName,
    activeMenu: "files",
    route: "DELETE /files/:fileId",
  });
});

module.exports = { getAllFiles, uploadFile, getFile, deleteFile };
