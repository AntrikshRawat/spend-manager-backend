/*

/auth/v1/register

*/


const express = require('express');
const router = express.Router();
const bcrypt = require("bcryptjs");
const User = require('../Models/User');
const secret = process.env.JWT_SECRET;
const jwt = require("jsonwebtoken");
const { validationResult, body } = require('express-validator');
const {userNameCheck,emailCheck} = require('../Middleware/uniqueCheck');
const logger = require('../config/logger');

router.post("/",[
 body('userName',"userName should be at least 8 character").isLength({min:8}),
 body("email","Invalid Email").isEmail(),
 body("password","password should be at least 8 charater").isLength({min:8})
],userNameCheck,emailCheck,async(req,res)=>{
 const errors = validationResult(req);
 if(!errors.isEmpty()) {
  return res.status(400).json({message:errors.array()})
 }
 try{
 const {firstName,lastName,userName,email,password} = req?.body;
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password,salt);
  const newUser = await User.create({
   firstName:firstName,
   lastName:lastName,
   userName:userName,
   email:email,
   password:hashedPassword
  });
  const authToken = jwt.sign({id:newUser._id},secret);
    res.cookie("authToken", authToken, {
      httpOnly: true,
      sameSite: 'none',     
      secure: true,        
      maxAge:30*24*60*60*1000
    });
  return res.json({message:"Account Created Succesfully",authToken})
 }catch(e){
  logger.error("Error in POST /auth/v1/register", { req, error: e });
  res.status(500).json({message:"Internal Application Error"});
 }
})


module.exports = router;