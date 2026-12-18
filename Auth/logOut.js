/*

/auth/v1/logout

*/

const express = require("express");
const Router = express.Router();
const User = require("../Models/User");
const logger = require("../config/logger");

Router.post("/", async (req, res) => {
  const userId = req.userId;
  try {
    await User.findByIdAndUpdate(
      userId,
      { pushSubscription: null },
      { new: true }
    );
  } catch (e) {
    logger.error("Error in POST /auth/v1/logout", { req, error: e });
    res.status(500).json({ message: "Internal Application Error" });
    return;
  }
  res.clearCookie("authToken", {
    httpOnly: true,
    sameSite: "none",
    secure: true,
  });
  return res.json({ message: "logout Successfully!" });
});

module.exports = Router;
