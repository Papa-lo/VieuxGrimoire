const sharp = require("sharp");//librairie backend
const fs = require('fs');//Outil de gestion des fichiers de Node

module.exports = (requeteClient, reponseServeur, next) => {
    if (!requeteClient.file) {//Si pas de fichier
            return next()//return : arrete cette fonction, next() : Express passe à l'étape suivante.
        }

    const cheminFichier = requeteClient.file.path;//récupère le chemin du fichier généré par multer
    const cheminTemporaire = cheminFichier + "_temp"; //Crée un nom de fichier temporaire
    //Récupère nom du fichier pour le renommer + tard si besoin
    // const nomFichier = requeteClient.file.filename; 

    sharp(cheminFichier)//Charge image en mémoire
    .resize(800, null, { fit: 'inside' })//Redimensionne
    .toFile(cheminTemporaire)//Sauvegarde image optimisée sous nom temporaire (pas de conflit !)
    .then(() => {
        fs.unlinkSync(cheminFichier);//Supprime ancienne image lourde
        fs.renameSync(cheminTemporaire, cheminFichier);//Renomme le fichier temporaire avec le vrai nom
        next();//Le fichier est optimisé et a le bon nom, passe à la route.
    })
    .catch(error => {
        console.log(error); 
        reponseServeur.status(500).json({ error: error.message }); 
    });
};
