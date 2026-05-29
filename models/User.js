const mongoose = require("mongoose");//Import outil mongoose, gestionnaire base de données (MongoDB).

const userSchema = new mongoose.Schema({//Méthode Shema de mongoose
    email: { type: String , unique: true },
    password: { type: String },
});

module.exports = mongoose.model("User", userSchema);//Méthode model de mongoose