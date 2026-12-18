const dns = require('node:dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);
const mongoose=require('mongoose');
const logger = require('./logger');
const connectToDB=async()=>{
 try{
  await mongoose.connect(process.env.MONGO_URI);
 }
 catch(e){
  logger.error("MongoDB connection error in connectToDB", { error: e });
 }
}

module.exports = connectToDB;