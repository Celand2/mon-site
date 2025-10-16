import mongoose from "mongoose";

// Cache de connexion pour éviter de reconnecter à chaque requête
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
    };

    const uri = process.env.MONGODB_URI;
    if (!uri) {
      throw new Error("MONGODB_URI non définie");
    }

    cached.promise = mongoose.connect(uri, opts).then((mongoose) => {
      return mongoose;
    });
  }
  
  cached.conn = await cached.promise;
  return cached.conn;
}

// Définir le schéma Bourse
const BourseSchema = new mongoose.Schema({
  titre: String,
  pays: String,
  niveau: String,
  domaine: String,
  montant: String,
  date_limite: Date,
  description: String,
  eligibilite: String,
  avantages: String,
  lien_officiel: String,
  type: String,
  statut: { type: String, default: "active" }
}, { timestamps: true });

const Bourse = mongoose.models.Bourse || mongoose.model("Bourse", BourseSchema);

// Handler pour Vercel Serverless
export default async function handler(req, res) {
  // Gérer CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  try {
    await connectDB();

    if (req.method === 'GET') {
      const bourses = await Bourse.find({ statut: "active" })
        .sort({ date_limite: 1 })
        .limit(100);
      
      return res.status(200).json(bourses);
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Erreur API bourses:', error);
    return res.status(500).json({ 
      error: 'Erreur serveur', 
      details: error.message 
    });
  }
}
 