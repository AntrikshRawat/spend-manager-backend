const express = require("express");
const User = require("../Models/User");
const logger = require("../config/logger");

const Router = express.Router();

Router.post("/", async (req, res) => {
  const { subscription } = req.body;
  const userId = req.userId;
  try {
    const user = await User.findByIdAndUpdate(
      userId,
      { pushSubscription: subscription },
      { new: true }
    );

    if (!user) {
      res.status(404).json({ status: false, message: "No User Found!" });
      return;
    }
    res.json({ status: true, message: "Push Notification Enabled!" });
    return;
  } catch (error) {
    logger.error("Error in POST /userAccount/subscribe", { req, error });
    res.status(500).json({ status: false, message: "Internal Server Error!" });
    return;
  }
});

Router.delete("/", async (req, res) => {
  const userId = req.userId;
  try {
    const user = await User.findByIdAndUpdate(userId, {
      pushSubscription: null,
    });
    if (!user) {
      res.status(404).json({ status: false, message: "No User Found!" });
      return;
    }
    res.json({ status: false, message: "Push Notification Disabled!" });
  } catch (error) {
    logger.error("Error in DELETE /userAccount/subscribe", { req, error });
    res.status(500).json({ status: false, message: "Internal Server Error!" });
    return;
  }
});

module.exports = Router;
