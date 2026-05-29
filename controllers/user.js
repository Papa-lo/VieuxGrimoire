const bcrypt = require("bcrypt");//Import outil de cryptage des mots de passe.
const jsonwebtoken = require("jsonwebtoken");//Import outil de création et vérification des billets (tokens).
const modeleUser = require("../models/User");//Import du moule Mongoose users.


exports.fonctionInscription = (requeteClient, reponseServeur, next)  => {//FONCTION DE CREATION COMPTE
    bcrypt.hash(requeteClient.body.password, 10)//Hachage mot de passe envoyé (lvl 10).
    
    .then((motDePasseHache) => {//Quand hachage fait => création variable "motDePasseHache"
        const NewUtilisateur = new modeleUser({// Création nouvel utilisateur en utilisant moule Mongoose.
            email: requeteClient.body.email,//Attribue email envoyé par client.
            password: motDePasseHache//Attribue mot de passe envoyé par client.
        })

        NewUtilisateur.save()//Demande à Mongoose d'enregistrer nouvel utilisateur dans base de données.
        .then(() => reponseServeur.status(201).json({ message: "User enregistré !" }))// Quand sauvegarde OK, on renvoie un statut 201 (Créé) + message confirmation au client.
    })

    .catch(error => reponseServeur.status(400).json({error}));//Si erreur n'importe où dans la chaîne, on l'attrape et on renvoie un statut 400 (Bad Request).
}


exports.fonctionConnexion = (requeteClient, reponseServeur, next)  => {//FONCTION DE CONNEXION
    modeleUser.findOne({ email: requeteClient.body.email })//Cherche si user existe dans BDD.

    .then((utilisateurTrouve) => {//Si la recherche aboutit, on récupère dans "utilisateurTrouve"(ou null s'il n'existe pas).
        bcrypt.compare(requeteClient.body.password, utilisateurTrouve.password)//Compare mot de passe envoyé en clair avec mot de passe haché stocké en base.

        .then((motDePasseValide) => {// Récupère résultat comparaison (true ou false) dans "motDePasseValide".
            if(motDePasseValide) {//Si comparaison true

                const tokenGenere = jsonwebtoken.sign({ userId: utilisateurTrouve._id }, "TAMPON_DE_MASQUAGE", { expiresIn: "48h" });//Fabrique billet d'entrée (token) contenant ID utilisateur, signé avec notre secret, valable 48h.
                
                reponseServeur.status(200).json({ userId: utilisateurTrouve._id, token: tokenGenere});//Renvoie statut 200 (OK) au client avec ID et billet généré.
            } else {//Si comparaison false
                reponseServeur.status(401).json("Mot de passe incorrect !");//Renvoie statut 401 (Non autorisé) + message d'erreur.
            }
        })
    })
    .catch(error => reponseServeur.status(401).json({error}));//Attrape toute erreur (ex: email introuvable fait planter comparaison) et renvoie un statut 401.
}
