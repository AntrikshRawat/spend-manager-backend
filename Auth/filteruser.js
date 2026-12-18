
// /auth/filter


const express = require('express');
const User = require('../Models/User');
const Router = express.Router();
const logger = require('../config/logger');

Router.get('/', async (req, res) => {
  try {
    const searchQuery = req.query.search || '';
    const regex = new RegExp(`^${searchQuery}`, 'i'); 
    const users = await User.find({ userName: regex }).select('_id userName');
    res.json({ users });
  } catch (error) {
    logger.error('Error in GET /auth/v1/filter', { req, error });
    res.status(500).json({ message: 'Server error' });
  }
});


module.exports = Router;
