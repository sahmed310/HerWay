const mongoose = require("mongoose");
const userSchema = new mongoose.Schema({
  name:{type:String,required:true,trim:true,maxlength:80},
  email:{type:String,required:true,unique:true,lowercase:true,trim:true},
  passwordHash:{type:String,required:true},
  role:{type:String,enum:["user","admin"],default:"user"},
  womanSelfDeclared:{type:Boolean,default:false},
  createdAt:{type:Date,default:Date.now}
});
const placeSchema = new mongoose.Schema({
  name:{type:String,required:true},category:String,city:{type:String,default:"Sylhet"},
  address:String,description:String,sourceUrl:String,sourceLabel:String,lastChecked:String,
  lighting:{type:String,default:"Not confirmed"},crowdComfort:{type:String,default:"Not confirmed"},
  staffConduct:{type:String,default:"Not confirmed"},transportAccess:{type:String,default:"Not confirmed"},
  washroom:{type:String,default:"Not confirmed"},prayerSpace:{type:String,default:"Not confirmed"},
  femaleStaff:{type:String,default:"Not confirmed"},sanitaryProducts:{type:String,default:"Not confirmed"},
  safetyLabel:{type:String,default:"Not assessed"},active:{type:Boolean,default:true}
});
const reviewSchema = new mongoose.Schema({
  place:{type:mongoose.Schema.Types.ObjectId,ref:"Place",required:true},
  author:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
  visitMonth:{type:String,required:true},lighting:{type:String,required:true},
  crowdComfort:{type:String,required:true},staffConduct:{type:String,required:true},
  transportAccess:{type:String,required:true},washroom:{type:String,required:true},
  experience:{type:String,required:true,maxlength:1200},
  anonymous:{type:Boolean,default:true},
  status:{type:String,enum:["pending","published","rejected"],default:"pending"},
  createdAt:{type:Date,default:Date.now}
});
module.exports={
 User:mongoose.model("User",userSchema),
 Place:mongoose.model("Place",placeSchema),
 Review:mongoose.model("Review",reviewSchema)
};
