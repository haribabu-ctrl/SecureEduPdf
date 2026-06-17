const mongoose = require("mongoose");

const MaterialSchema = new mongoose.Schema({

 title:String,

 description:String,

 pdfUrl:String,

 price:Number,

 qrImage:String,

 expiryDays:Number,

 createdBy:{
   type:mongoose.Schema.Types.ObjectId,
   ref:"User"
 }

},{timestamps:true});

module.exports =
 mongoose.model("Material",MaterialSchema);