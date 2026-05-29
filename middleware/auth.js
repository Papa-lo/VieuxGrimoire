const jsonwebtoken = require('jsonwebtoken');//Import outil de création et vérification des billets (tokens).

module.exports = (requeteClient, reponseServeur, next) => {//Ici on exporte une seule fonction (le gardien du guichet).

    try {// On ouvre le bloc synchrone (le guichet). Si une erreur se produit ici, on saute direct au catch.

        // On récupère le texte brut envoyé par le client dans l'en-tête de sa requête (ex: "Bearer xyz123")
        const autorisationInHeader = requeteClient.headers.authorization;//Recupere "authorization" de la requête


        // On sépare le mot "Bearer" du token lui-même (qui est après l'espace)
        // On coupe ce texte à chaque espace, et on prend le 2ème morceau (le token seul, sans le mot "Bearer")
        const token = autorisationInHeader.split(' ')[1];

        // On déchiffre le token avec notre clé secrète pour vérifier qu'il est valide
        const tokenDechiffre = jsonwebtoken.verify(token, "TAMPON_DE_MASQUAGE");

        // On extrait l'userId qui est à l'intérieur du token déchiffré
        // On le colle sur l'objet "requeteClient" pour que la route du livre puisse le lire plus tard
        requeteClient.userId = tokenDechiffre.userId;

        // On dit à Express de passer à la suite (vers la route POST/PUT/DELETE du livre)
        //On dit à Express "C'est bon, le billet est valide, laisse passer la requête vers la route suivante".
        next();
        
    } catch (erreur) {//Si billet faux, ou si pas de billet, le code plaque ici.
        reponseServeur.status(401).json({ erreur: erreur.message });//Erreur 401 (Non autorisé).
    }
};