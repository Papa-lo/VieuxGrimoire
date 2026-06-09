const jsonwebtoken = require('jsonwebtoken');//Import outil création et vérification tokens.

module.exports = (requeteClient, reponseServeur, next) => {//Exporte une seule fonction (gardien guichet).

    try {// Ouvre bloc synchrone (guichet).Si erreur ici, saute direct au catch.

        const autorisationInHeader = requeteClient.headers.authorization;//Recupere "authorization" de la requête (texte brut envoyé par le client dans l'en-tête de sa requête ex: "Bearer xyz123")

        if (!autorisationInHeader) return reponseServeur.status(401).json({ erreur: "Non autorisé !" });//Si pas de header, bloque avec erreur 401 (Non autorisé)

        const token = autorisationInHeader.split(' ')[1];//Sépare le mot "Bearer" du token lui-même (qui est après l'espace) coupe texte à chaque espace, prend 2ème morceau (token seul, sans "Bearer")

        const tokenDechiffre = jsonwebtoken.verify(token, "TAMPON_DE_MASQUAGE");//Déchiffre token avec clé secrète pour vérifier que valide.

        requeteClient.userId = tokenDechiffre.userId;//Extrait userId dans token déchiffré et colle sur objet "requeteClient" pour que la route du livre puisse le lire plus tard.

        // On dit à Express de passer à la suite (vers la route POST/PUT/DELETE du livre)
        
        next();//Dit à Express "Billet valide, laisse passer la requête vers la route suivante".
        
    } catch (erreur) {//Si billet faux, ou si pas de billet :
        reponseServeur.status(401).json({ erreur: erreur.message });//Erreur 401 (Non autorisé).
    }
};