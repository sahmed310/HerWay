require("dotenv").config();
const mongoose=require("mongoose"),bcrypt=require("bcryptjs");
const {User,Place}=require("../server/models");
const places=require("../server/seedPlaces");
(async()=>{
 try{
  await mongoose.connect(process.env.MONGODB_URI||"mongodb://127.0.0.1:27017/herway");
  const existing=await Place.countDocuments();
  if(existing===0){await Place.insertMany(places);console.log(`Inserted ${places.length} places.`);}
  else console.log(`Skipped place import: database already contains ${existing} places.`);
  const email=String(process.env.ADMIN_EMAIL||"admin@herway.local").toLowerCase();
  if(!await User.findOne({email})){
   const pw=process.env.ADMIN_PASSWORD||"";
   if(pw.length<10)throw new Error("Set ADMIN_PASSWORD (10+ chars) in .env");
   await User.create({name:process.env.ADMIN_NAME||"HerWay Admin",email,passwordHash:await bcrypt.hash(pw,12),role:"admin",womanSelfDeclared:false});
   console.log("Admin account created.");
  } else console.log("Admin account already exists.");
 }catch(e){console.error(e.message);process.exitCode=1;}
 finally{await mongoose.disconnect();}
})();
