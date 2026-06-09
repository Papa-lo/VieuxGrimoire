//Modules externes (npm)
const mongoose = require("mongoose");//Gstionnaire base de données (MongoDB).
const express = require("express");//Framework express et son middleware JSON intégré (body-parser)
const multer = require("multer");//Middleware pour Express..
//Modules natifs Node.js
const fs = require('fs');//Outil de gestion des fichiers de Node
//Modèles
const modeleBook = require("./models/Book");//Import du modèle de Book.
const modeleUser = require("./models/User");//Import du modèle de User.
//Contrôleurs
const gestionUtilisateur = require("./controllers/user");
//Middlewares
const verificationBillet = require("./middleware/auth");
const optimisationImage = require("./middleware/optimize-image");

const cors = require("cors");
const AppExpressAPI = express();//Création API Express
AppExpressAPI.use(cors());//Autorise frontend (port 3000) avec backend (4000)



//=========================================================================================MULTER.
const configurationMulter = multer.diskStorage({//plan de stockage
    destination: (requeteClient, fichier, next) => {//règle "Où ?".
        next(null, 'images');//Multer : (null=Pas d'erreur) mets fichier dans dossier 'images'".
    },
    filename: (requeteClient, fichier, next) => {//règle "nom ?".
        next(null, Date.now() + "_" + fichier.originalname);//Multer : (null=Pas d'erreur), nomme-le avec instant précis + _ + nom d'origine fichier utilisateur".
    }//${Date.now()}
})

const gestionFichierImage = multer({ storage: configurationMulter }).single('image');
//Outil final : "Utilise plan sur 1 fichier 'image'".




//==============================================================================CONNEXION MONGODB.
mongoose.connect('mongodb+srv://Laurent:Lolo33007Mong-@cluster0.zchgpx9.mongodb.net/book-rating?retryWrites=true&w=majority')
//Fonction de connection à MongoDB, PROMISE:
//opération future qui peut réussir ou échouer.
.then(() => console.log('Connexion à MongoDB réussie !'))//Quand succès
.catch(() => console.log('Connexion à MongoDB échouée !'));//Quand echec




//=========================================================================================ROUTES.
AppExpressAPI.use(express.json());//TRADUCTEUR json.

AppExpressAPI.use("/images", express.static("images")); 
//Permet à Express de rendre accessibles les fichiers du dossier images depuis le navigateur.

AppExpressAPI.get("/", (requeteClient, reponseServeur) => {//TEST
    //Définit une route GET sur l'URL racine ("/") :
    // quand le client (ici Chrome) demande cette page,
    // le serveur lui envoie le texte "page d'accueil"
    // via la méthode .send()
    reponseServeur.send("Page d'accueil pour rigoler");
})

AppExpressAPI.get("/api/books", (requeteClient, reponseServeur, next) => {//RECUPERATION TOUS LIVRES
    modeleBook.find()//Recherche tous les livres dans MongoDB.
    .then(livresTrouves => reponseServeur.status(200).json(livresTrouves))
    //Envoie livres trouvés au frontend.
    .catch(error => reponseServeur.status(400).json({error: "message d'erreur"}));
    //Envoie erreur si requête échoue.
})

AppExpressAPI.post("/api/books", verificationBillet, gestionFichierImage, optimisationImage, (requeteClient, reponseServeur, next) => {//CREATION LIVRE
    if (!requeteClient.file) { //Si requeteClient.file n'existe pas (pas d'image envoyée)
        return reponseServeur.status(400).json({ error: "Veuillez ajouter une image" }); //Bloque et renvoie erreur 400
    };

    //Données => chaîne ou objet ?
    const donneesDuLivre = requeteClient.body.book ? JSON.parse(requeteClient.body.book) : requeteClient.body; // Si le frontend envoie "book", on le convertit, sinon on prend le body normal

    const NouveauLivre = new modeleBook({//Création d'un nouvel objet livre.
        ...donneesDuLivre,//Copie les bonnes données, qu'elles viennent de Postman ou du site
        // ...requeteClient.body,//Copie des données envoyées par le frontend.
        userId: requeteClient.userId, // Force l'ID de l'utilisateur connecté
        imageUrl: requeteClient.protocol + "://" + requeteClient.get("host") + "/images/" + requeteClient.file.filename,// Construit l'URL complète (ex: http://localhost:4000/images/12345_image.jpg)
        //TEMPLATE LITERALS: imageUrl: `${requeteClient.protocol}://${requeteClient.get('host')}/images/${requeteClient.file.filename}`, 
        averageRating: 0,//Initialisation de la note moyenne à 0.
        ratings: []//Initialisation du tableau des notes vide.
    });

    NouveauLivre.save()//enregistre un livre dans MongoDB
        .then(() => reponseServeur.status(201).json({ message: "Livre enregistré !" }))
        .catch(error => reponseServeur.status(400).json({error}));
});

AppExpressAPI.get("/api/books/bestrating", (requeteClient, reponseServeur, next) => {//3 MEILLEURS LIVRES
    console.log("ROUTE BESTRATING EXECUTEE");
    modeleBook.find().sort({ averageRating: -1 }).limit(3)
    //Trie les livres par note décroissante et limite le résultat à 3 livres.
    .then((troisMeilleursLivres) => reponseServeur.status(200).json(troisMeilleursLivres))
    //Envoie les 3 meilleurs livres au frontend.
    .catch(error => reponseServeur.status(400).json({error}));
    //Envoie une erreur si la requête échoue.
})

AppExpressAPI.get("/api/books/:id", (requeteClient, reponseServeur, next) => {//RECUPERATION 1 LIVRE
    console.log("ROUTE ID EXECUTEE");
    modeleBook.findById(requeteClient.params.id)
    //Recherche un livre grâce à son id.
    .then((livreChoisi) => reponseServeur.status(200).json(livreChoisi))
    //Envoie le livre trouvé au frontend.
    .catch(error => reponseServeur.status(400).json({error}));
});

AppExpressAPI.put("/api/books/:id", verificationBillet, gestionFichierImage, optimisationImage, (requeteClient, reponseServeur, next) => {//MODIFICATION LIVRE
    if(requeteClient.file) {//Si la requete du client contient un fichier
        modeleBook.findById(requeteClient.params.id)//dans la liste des livres, trouve celui qui a l'id de la requete client
        .then((ancienLivre) => {//Ensuite, pour ce livre trouvé (ancienLivre)
            const nomDeImage = ancienLivre.imageUrl.split('/').pop();//Coupe à chaque / crée tableau et .pop sort dernier élément.

            fs.unlink("images/" + nomDeImage, () => {//ordre de suppression physique donné à Node.js (chemin du fichier à jeter & son nom)
                const formDataReconverti = JSON.parse(requeteClient.body.book);//Convertit la requete (chaîne de caratères) en objet que mongoDB peux lire
                formDataReconverti.imageUrl = requeteClient.protocol + "://" + requeteClient.get("host") + "/images/" + requeteClient.file.filename;//Ajoute/créé la nouvelle URL .protocol lit début URL .get lit nom de domaine et on ajoute le reste
                modeleBook.findByIdAndUpdate(requeteClient.params.id, formDataReconverti)//Met à jour la base de données
                .then(() => reponseServeur.status(200).json({ message: "Livre modifié !" }))//renvoi la réponse au frontend avec un message de confirmation
                .catch(error => reponseServeur.status(400).json({ error }));//Si la mise à jour plante, renvoi un message d'erreur.
            });
        })
        .catch(error => reponseServeur.status(400).json({error}));//Si aucun livre n'est trouvé, renvoir un message d'erreur au frontend
    } else {//Si la requete du client ne contient pas de fichier, seulement un objet json
        modeleBook.findByIdAndUpdate(requeteClient.params.id, requeteClient.body)// Demande à MongoDB de remplacer l'ancien livre par le nouveau
        .then(() => reponseServeur.status(200).json("C'est bon, livre modifié !"))//Ensuite renvoi une réponse au frontend avec un message
        .catch(error => reponseServeur.status(400).json({error}));//Si ça n'a pas marché, renvoi au frontend un message d'erreur
    }
});

AppExpressAPI.delete("/api/books/:id", verificationBillet, (requeteClient, reponseServeur, next) => {//SUPPRESSION LIVRE
    modeleBook.findById(requeteClient.params.id)
    .then((livreTrouve) => {
        if (livreTrouve.userId.toString() !== requeteClient.userId) {
            return reponseServeur.status(403).json({ error: "Requête non autorisée !" });
        }
        const nomDuFichier = livreTrouve.imageUrl.split('/').pop();

        fs.unlink("images/" + nomDuFichier, () => {
            livreTrouve.deleteOne()//Demande à Mongoose de supprimer ce livre précis de la base
            .then(() => reponseServeur.status(200).json({ message: "Objet supprimé !"}))//Enfin, on répond à Postman que tout est fini
        });
    })
    .catch(error => reponseServeur.status(404).json({error}));
});



//=========================================================================================RATINGS.
AppExpressAPI.post("/api/books/:id/rating", verificationBillet, (requeteClient, reponseServeur, next) => {
    console.log("ROUTE RATING ATTEINTE")
    modeleBook.findById(requeteClient.params.id)
    .then((livre) => {
        if (livre.ratings.some(rating => rating.userId === requeteClient.userId)) {//1.	Vérifier avec la méthode .some() que cet utilisateur n'avait pas déjà noté ce livre.
            return reponseServeur.status(401).json({ error: "Vous avez déjà noté ce livre" });
        }

        if (requeteClient.body.rating < 0 || requeteClient.body.rating > 5) {
            return reponseServeur.status(400).json({ error: "La note doit être entre 0 et 5" })
        }

        livre.ratings.push({ userId: requeteClient.userId, grade: requeteClient.body.rating });//Ajoute l'objet avec le bon userId et la note reçue du frontend

        const sommeDesNotes = livre.ratings.reduce((total, note) => total + note.grade, 0);//Additionne toutes les "grade" du tableau, en commençant à 0
        livre.averageRating = Math.round(sommeDesNotes / livre.ratings.length);//Divise la somme par le nombre de notes et arrondit le résultat

        livre.save()
            .then((livreMisAJour) => reponseServeur.status(200).json(livreMisAJour))
            .catch(error => reponseServeur.status(400).json({ error }));
    })
    .catch(error => reponseServeur.status(400).json({error}));
});



//=========================================================================================USERS.
AppExpressAPI.post("/api/auth/signup", (requeteClient, reponseServeur, next) => {//Route POST de création d'un nouveau user.
    gestionUtilisateur.fonctionInscription(requeteClient, reponseServeur, next);
});

AppExpressAPI.post("/api/auth/login", (requeteClient, reponseServeur, next) => {//Route POST de connexion.
    gestionUtilisateur.fonctionConnexion(requeteClient, reponseServeur, next);
});




//===============================================================================DEMARRAGE SERVEUR porte 4000.
AppExpressAPI.listen(4000, () => {
    console.log("Serveur démarré sur port 4000");
});