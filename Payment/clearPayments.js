const express = require("express");
const { clrAccount } = require("../Middleware/updateaccount");
const Payment = require("../Models/Payment");
const Account = require("../Models/Account");
const createNotification = require("../Middleware/createNotification");
const { deletedData } = require("../Middleware/deletedData");
const User = require("../Models/User");
const logger = require("../config/logger");

const Router = express.Router();

Router.put("/", async (req, res) => {
  try {
    const { accountId } = req.query;

    if (!accountId) {
      return res.status(400).json({ message: "accountId is required" });
    }

    const account = await Account.findById(accountId).select("accountMembers accountName accountHolder accountType");
    if (!account) {
      return res.status(404).json({ message: "Account not found!" });
    }

    const uId = req.userId;
    const { accountMembers, accountName, accountHolder,accountType } = account;

    try {
      await deletedData(accountId, "clear all transactions");
    } catch (mailErr) {
      logger.error("Failed to send deletedData email in PUT /payment/clear", {
        req,
        accountId,
        error: mailErr,
      });
    }

    await clrAccount(accountId);
    await Payment.deleteMany({ accountId });

    if(accountType === "shared") {
    const user = await User.findById(accountHolder).select("userName");
    const userName = user?.userName || "An account member";
    const message = `${userName} cleared all the transactions from ${accountName} account.`;
    await createNotification(
      userName,
      message,
      accountId,
      accountMembers.filter((member) => member !== uId),
      "payment"
    )};

    return res.status(200).json({ message: "Account reset successfully." });
  } catch (e) {
    logger.error("Error in PUT /payment/clear", { req, error: e });
    res.status(500).json({ message: "Internal Application Error" });
  }
});

module.exports = Router;
