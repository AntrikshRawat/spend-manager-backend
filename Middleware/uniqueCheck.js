const User = require("../Models/User");
const logger = require("../config/logger");


const userNameCheck = async(req,res,next)=>{
 try{
 const {userName} = req.body;
 const user = await User.findOne({userName})
 if(user) {
  return res.status(400).json({message:"userName already Exists"});
 }
 next();
}catch(e){
 logger.error("Error in userNameCheck middleware", { req, error: e });
 res.status(500).json({message:"Internal Application Error"});
}
}

const emailCheck=async(req,res,next)=>{
 try{
 const {email} = req.body;
 const user = await User.findOne({email})
 if(user) {
  return res.status(400).json({message:"email already Exists"});
 }
 next();
}catch(e){
 logger.error("Error in emailCheck middleware", { req, error: e });
 res.status(500).json({message:"Internal Application Error"});
}
}


module.exports = {userNameCheck,emailCheck};