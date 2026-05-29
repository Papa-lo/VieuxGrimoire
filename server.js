const mongoose = require("mongoose");//Import outil mongoose, gestionnaire base de données (MongoDB).
const express = require("express");//Import du framework express et de son middleware JSON intégré (body-parser)

const modeleBook = require("./models/Book");//Import du modèle de Book.
const modeleUser = require("./models/User");//Import du modèle de User.

const gestionUtilisateur = require("./controllers/user");
const verificationBillet = require("./middleware/auth");

const AppExpressAPI = express();//Création de l'API Express


//Connexion MongoDB
mongoose.connect('mongodb+srv://Laurent:Lolo33007Mong-@cluster0.zchgpx9.mongodb.net/book-rating?retryWrites=true&w=majority')//Fonction de connection à MongoDB, renvoie une "promesse".
//Une Promise représente une opération future qui peut réussir ou échouer.
.then(() => console.log('Connexion à MongoDB réussie !'))//Quand succès
.catch(() => console.log('Connexion à MongoDB échouée !'));//Quand echec

//Middleware JSON
AppExpressAPI.use(express.json());//middleware de lecture/interpretation des requêtes json.


//Route test racine
AppExpressAPI.get("/", (requeteClient, reponseServeur) => {//Définit une route GET sur l'URL racine ("/") : quand le client (ici Chrome) demande cette page, 
    reponseServeur.send("Page d'accueil");//le serveur lui envoie le texte "page d'accueil" via la méthode .send()
})

//Route récupération tous livres
AppExpressAPI.get("/api/books", (requeteClient, reponseServeur, next) => {//Route GET permettant de récupérer tous les livres.
    modeleBook.find()//Recherche tous les livres dans MongoDB.
    .then(livresTrouves => reponseServeur.status(200).json(livresTrouves))//Envoie les livres trouvés au frontend.
    .catch(error => reponseServeur.status(400).json({error: "message d'erreur"}));//Envoie une erreur si la requête échoue.
})

//Route CREATION livre
AppExpressAPI.post("/api/books", verificationBillet, (requeteClient, reponseServeur, next) => {//Route POST de création d'un nouveau livre.

  const NouveauLivre = new modeleBook({//Création d'un nouvel objet livre.
    ...requeteClient.body,//Copie des données envoyées par le frontend.
    averageRating: 0,//Initialisation de la note moyenne à 0.
    ratings: []//Initialisation du tableau des notes vide.
  });
  NouveauLivre.save()//enregistre un livre dans MongoDB
    .then(() => reponseServeur.status(201).json({ message: "Livre enregistré !" }))
    .catch(error => reponseServeur.status(400).json({error}));

});

//Route meilleurs livres
AppExpressAPI.get("/api/books/bestrating", (requeteClient, reponseServeur, next) => {//Route GET des 3 livres les mieux notés.
    console.log("ROUTE BESTRATING EXECUTEE");
    modeleBook.find().sort({ averageRating: -1 }).limit(3)//Trie les livres par note décroissante et limite le résultat à 3 livres.
    .then((troisMeilleursLivres) => reponseServeur.status(200).json(troisMeilleursLivres))//Envoie les 3 meilleurs livres au frontend.
    .catch(error => reponseServeur.status(400).json({error}));//Envoie une erreur si la requête échoue.
})

//Route récupération livre par id
AppExpressAPI.get("/api/books/:id", (requeteClient, reponseServeur, next) => {//Route GET permettant de récupérer un livre précis grâce à son id.
    console.log("ROUTE ID EXECUTEE");
    modeleBook.findById(requeteClient.params.id)//Recherche un livre grâce à son id.
    .then((livreChoisi) => reponseServeur.status(200).json(livreChoisi))//Envoie le livre trouvé au frontend.
    .catch(error => reponseServeur.status(400).json({error}));
});

//Route modification livre par id
AppExpressAPI.put("/api/books/:id", (requeteClient, reponseServeur, next) => {
    modeleBook.findByIdAndUpdate(requeteClient.params.id, requeteClient.body)
    .then(() => reponseServeur.status(200).json("C'est bon, livre modifié !"))
    .catch(error => reponseServeur.status(400).json({error}));
});

//Route suppression livre
AppExpressAPI.delete("/api/books/:id", verificationBillet, (requeteClient, reponseServeur, next) => {
    modeleBook.findByIdAndDelete({_id: requeteClient.params.id})//findByIdAndDelete()
    .then(() => reponseServeur.status(200).json({ message: "Objet supprimé !"}))
    .catch(error => reponseServeur.status(404).json({error}));
})

//********************************************************************* */

AppExpressAPI.post("/api/auth/signup", (requeteClient, reponseServeur, next) => {//Route POST de création d'un nouveau user.
    gestionUtilisateur.fonctionInscription(requeteClient, reponseServeur, next);
});

AppExpressAPI.post("/api/auth/login", (requeteClient, reponseServeur, next) => {//Route POST de connexion.
    gestionUtilisateur.fonctionConnexion(requeteClient, reponseServeur, next);
});

//********************************************************************* */

//Démarrage du serveur sur la porte 4000.
AppExpressAPI.listen(4000, () => {
    console.log("Serveur démarré sur port 4000");
});