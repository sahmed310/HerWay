require("dotenv").config();
const path=require("path");
const express=require("express");
const mongoose=require("mongoose");
const bcrypt=require("bcryptjs");
const jwt=require("jsonwebtoken");
const helmet=require("helmet");
const cors=require("cors");
const rateLimit=require("express-rate-limit");
const {User,Place,Review}=require("./models");
const seedPlaces=require("./seedPlaces");

const app=express();
app.use(helmet({contentSecurityPolicy:false}));
app.use(cors({origin:true}));
app.use(express.json({limit:"20kb"}));
app.use(express.static(path.join(__dirname,"..")));
app.use("/api/auth",rateLimit({windowMs:15*60*1000,max:30,standardHeaders:true,legacyHeaders:false}));
const PORT=process.env.PORT||5000;
const JWT_SECRET=process.env.JWT_SECRET;
if(!JWT_SECRET || JWT_SECRET.length<32){console.error("Set JWT_SECRET to a random secret of at least 32 characters in .env");process.exit(1);}

function tokenFor(user){return jwt.sign({id:user._id,role:user.role},JWT_SECRET,{expiresIn:process.env.JWT_EXPIRES_IN||"1d"});}
function safeUser(u){return {id:u._id,name:u.name,email:u.email,role:u.role,womanSelfDeclared:u.womanSelfDeclared};}
async function auth(req,res,next){
  const h=req.headers.authorization||"";
  if(!h.startsWith("Bearer "))return res.status(401).json({message:"Please sign in."});
  try{const p=jwt.verify(h.slice(7),JWT_SECRET);const u=await User.findById(p.id);if(!u)return res.status(401).json({message:"Account not found."});req.user=u;next();}
  catch(e){return res.status(401).json({message:"Session expired. Please sign in again."});}
}
function womanContributor(req,res,next){
  if(req.user.role!=="admin" && req.user.womanSelfDeclared!==true)return res.status(403).json({message:"Review access requires the women-contributor self-declaration."});
  next();
}
function adminOnly(req,res,next){if(req.user.role!=="admin")return res.status(403).json({message:"Admin access only."});next();}

app.get("/api/health",(req,res)=>res.json({ok:true,service:"HerWay API"}));
app.post("/api/auth/register",async(req,res)=>{
 try{
  const {name,email,password,womanSelfDeclared}=req.body||{};
  if(!name||!email||!password||password.length<10||womanSelfDeclared!==true)return res.status(400).json({message:"Name, email, password (10+ characters), and women-contributor self-declaration are required."});
  if(await User.findOne({email:email.toLowerCase().trim()}))return res.status(409).json({message:"An account with this email already exists."});
  const passwordHash=await bcrypt.hash(password,12);
  const user=await User.create({name,email,passwordHash,womanSelfDeclared:true,role:"user"});
  res.status(201).json({token:tokenFor(user),user:safeUser(user)});
 }catch(e){res.status(500).json({message:"Could not create account."});}
});
app.post("/api/auth/login",async(req,res)=>{
 try{
  const {email,password}=req.body||{};const user=await User.findOne({email:String(email||"").toLowerCase().trim()});
  if(!user||!(await bcrypt.compare(password||"",user.passwordHash)))return res.status(401).json({message:"Email or password is incorrect."});
  res.json({token:tokenFor(user),user:safeUser(user)});
 }catch(e){res.status(500).json({message:"Could not sign in."});}
});
app.get("/api/auth/me",auth,(req,res)=>res.json({user:safeUser(req.user)}));

app.get("/api/places",async(req,res)=>{
 const q=String(req.query.q||"").trim();const filter={active:true,city:"Sylhet"};
 if(q)filter.$or=[{name:new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"i")},{address:new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"i")},{category:new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"i")}];
 if(req.query.category)filter.category=req.query.category;
 const places=await Place.find(filter).sort({name:1}).lean();
 res.json({places});
});
app.get("/api/places/:id",async(req,res)=>{
 try{const p=await Place.findOne({_id:req.params.id,active:true,city:"Sylhet"}).lean();if(!p)return res.status(404).json({message:"Place not found."});
 const reviews=await Review.find({place:p._id,status:"published"}).populate("author","name").sort({createdAt:-1}).lean();
 res.json({place:p,reviews:reviews.map(r=>({...r,authorName:r.anonymous?"HerWay contributor":r.author?.name||"HerWay contributor"}))});
 }catch(e){res.status(400).json({message:"Invalid place id."});}
});
app.post("/api/reviews",auth,womanContributor,async(req,res)=>{
 try{
  const {placeId,visitMonth,lighting,crowdComfort,staffConduct,transportAccess,washroom,experience,anonymous}=req.body||{};
  if(!placeId||!visitMonth||!lighting||!crowdComfort||!staffConduct||!transportAccess||!washroom||!experience)return res.status(400).json({message:"Please complete all required review fields."});
  if(String(experience).trim().length<20)return res.status(400).json({message:"Please write at least 20 characters about your experience."});
  const place=await Place.findOne({_id:placeId,city:"Sylhet",active:true});
  if(!place)return res.status(403).json({message:"Reviews are currently limited to active Sylhet places."});
  const review=await Review.create({place:place._id,author:req.user._id,visitMonth,lighting,crowdComfort,staffConduct,transportAccess,washroom,experience:String(experience).trim(),anonymous:anonymous!==false,status:"pending"});
  res.status(201).json({message:"Review submitted for admin moderation.",reviewId:review._id,status:review.status});
 }catch(e){res.status(400).json({message:"Could not submit review."});}
});
app.get("/api/my/reviews",auth,async(req,res)=>{const reviews=await Review.find({author:req.user._id}).populate("place","name address").sort({createdAt:-1}).lean();res.json({reviews});});

app.get("/api/admin/reviews",auth,adminOnly,async(req,res)=>{
 const reviews=await Review.find({status:"pending"}).populate("place","name").populate("author","name email").sort({createdAt:1}).lean();res.json({reviews});
});
app.patch("/api/admin/reviews/:id",auth,adminOnly,async(req,res)=>{
 const status=req.body?.status;if(!["published","rejected"].includes(status))return res.status(400).json({message:"Status must be published or rejected."});
 const review=await Review.findByIdAndUpdate(req.params.id,{status},{new:true});if(!review)return res.status(404).json({message:"Review not found."});res.json({message:"Review moderation updated.",review});
});
app.patch("/api/admin/places/:id",auth,adminOnly,async(req,res)=>{
 const allowed=["lighting","crowdComfort","staffConduct","transportAccess","washroom","prayerSpace","femaleStaff","sanitaryProducts","description"];
 const update={};for(const k of allowed)if(typeof req.body?.[k]==="string")update[k]=req.body[k];
 update.lastChecked=new Date().toISOString().slice(0,10);
 const place=await Place.findByIdAndUpdate(req.params.id,update,{new:true});if(!place)return res.status(404).json({message:"Place not found."});res.json({place});
});

app.get("*",(req,res)=>res.sendFile(path.join(__dirname,"..","index.html")));
async function start(){
 try{
  await mongoose.connect(process.env.MONGODB_URI||"mongodb://127.0.0.1:27017/herway");
  console.log("MongoDB connected");
  if(await Place.countDocuments()===0){await Place.insertMany(seedPlaces);console.log(`Seeded ${seedPlaces.length} Sylhet place listings`);}
  const adminEmail=String(process.env.ADMIN_EMAIL||"admin@herway.local").toLowerCase();
  if(!await User.findOne({email:adminEmail})){
   const password=process.env.ADMIN_PASSWORD||"";
   if(password.length<10)console.warn("Admin not created: set ADMIN_PASSWORD (10+ chars) in .env");
   else await User.create({name:process.env.ADMIN_NAME||"HerWay Admin",email:adminEmail,passwordHash:await bcrypt.hash(password,12),role:"admin",womanSelfDeclared:false});
  }
  app.listen(PORT,()=>console.log(`HerWay is running at http://localhost:${PORT}`));
 }catch(e){console.error("Startup failed:",e.message);process.exit(1);}
}
start();
