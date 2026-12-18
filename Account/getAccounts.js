const express = require("express");
const Router = express.Router();
const Account = require("../Models/Account");
const logger = require("../config/logger");

Router.get("/", async (req, res) => {
  try {
    const userId = req.userId;
    const [createdAccounts, joinedAccounts] = await Promise.all([
      Account.find({ accountHolder: userId }),
      Account.find({ accountHolder: { $ne: userId }, accountMembers: userId })
    ]);

    return res.json({
      created: createdAccounts,
      joined: joinedAccounts
    });

  } catch (e) {
    logger.error("Error in GET /account/getaccounts", { req, error: e });
    res.status(500).json({ message: "Internal Application Error" });
  }
});

module.exports = Router;
