/*
  링크 공유
*/

const asyncHandler = require("express-async-handler");
const Link = require("../models/Link");

// @route GET /links/project/:projectId
const getAllLinks = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", {
    title: "링크 공유",
    userName: req.userName,
    activeMenu: "links",
    route: "GET /links/project/:projectId",
  });
});

// @route POST /links
const createLink = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", {
    title: "링크 공유",
    userName: req.userName,
    activeMenu: "links",
    route: "POST /links",
  });
});

// @route GET /links/:linkId
const getLink = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", {
    title: "링크 공유",
    userName: req.userName,
    activeMenu: "links",
    route: "GET /links/:linkId",
  });
});

// @route DELETE /links/:linkId
const deleteLink = asyncHandler(async (req, res) => {
  // TODO
  res.status(501).render("todo", {
    title: "링크 공유",
    userName: req.userName,
    activeMenu: "links",
    route: "DELETE /links/:linkId",
  });
});

module.exports = { getAllLinks, createLink, getLink, deleteLink };
