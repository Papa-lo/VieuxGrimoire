const mongoose = require("mongoose");//Import outil mongoose, gestionnaire base de données (MongoDB).

const bookSchema = new mongoose.Schema({//Méthode Shema de mongoose
    userId: { type: String },
    title: { type: String },
    author: { type: String },
    imageUrl: { type: String },
    year: { type: Number },
    genre: { type: String },

    ratings: [{
        userId: { type: String },
        grade: { type: Number }
    }],

    averageRating: { type: Number }
});

module.exports = mongoose.model("Book", bookSchema);//Méthode model de mongoose