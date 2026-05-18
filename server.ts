import express from "express";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Servir les fichiers statiques (widget.js, admin.html, etc.)
app.use(express.static(path.join(process.cwd(), "public")));

// Company Info
const currentCompanyInfo = {
  name: "Colweyz",
  activity: "Plateforme e-commerce spécialisée dans les produits électroniques : smartphones, informatique, gaming et objets connectés haute performance.",
  hours: "Boutique en ligne 24/7. Support client : Lundi-Samedi 8h30-19h30.",
  values: "Innovation Tech, Qualité Premium, Service Client Réactif",
  delivery: "Livraison Express en 24h ou Standard gratuite sous 2-3 jours ouvrés.",
  returnPolicy: "Garantie 'Satisfait ou Remboursé' sous 30 jours pour tout produit non endommagé."
};

let aiClient: GoogleGenAI | null = null;

function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    throw new Error("ERREUR_API_KEY_MANQUANTE");
  }
  
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// Statut de l'API
app.get("/api/status", (req, res) => {
  const hasKey = !!(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
  res.json({ 
    apiConnected: hasKey,
    status: hasKey ? "online" : "offline",
    company: currentCompanyInfo.name
  });
});

// Générer une réponse (avec fallback simulation)
async function generateAIResponse(message: string) {
  console.log(`[AI] Traitement : "${message.substring(0, 50)}..."`);

  try {
    const ai = getAIClient();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: message,
      config: {
        systemInstruction: `
Tu es l'assistant virtuel de ${currentCompanyInfo.name}.
Activité : ${currentCompanyInfo.activity}
Horaires : ${currentCompanyInfo.hours}
Livraison : ${currentCompanyInfo.delivery}
Retours : ${currentCompanyInfo.returnPolicy}

Règles :
- Sois poli, concis et utile
- Ne dis jamais que tu es une IA
- Limite tes réponses à 3-4 phrases
- Si tu ne sais pas, propose de transmettre à un conseiller humain
`,
        temperature: 0.7,
      },
    });

    if (response && response.text) {
      console.log("[AI] ✅ Réponse Google OK");
      return response.text;
    }
    throw new Error("Réponse vide");
  } catch (error: any) {
    console.error("[AI] ⚠️ Google a échoué, mode simulation");
    
    // Fallback simulation
    const msg = message.toLowerCase().trim();
    if (msg.includes('bonjour') || msg.includes('salut')) {
      return `Bonjour et bienvenue chez ${currentCompanyInfo.name} ! Comment puis-je vous aider aujourd'hui ? 😊`;
    }
    if (msg.includes('horaire') || msg.includes('ouvert')) {
      return `Notre service client est ouvert du lundi au samedi, de 8h30 à 19h30.`;
    }
    if (msg.includes('livraison') || msg.includes('commande') || msg.includes('colis')) {
      return `Nous proposons la Livraison Express en 24h ou la Livraison Standard gratuite sous 2-3 jours ouvrés. Pour un suivi, merci de communiquer votre numéro de commande.`;
    }
    if (msg.includes('garantie') || msg.includes('retour') || msg.includes('rembours')) {
      return `Vous bénéficiez de la garantie "Satisfait ou Remboursé" sous 30 jours pour tout produit non endommagé.`;
    }
    if (msg.includes('prix') || msg.includes('tarif')) {
      return `Nos prix varient selon les modèles. Pourriez-vous préciser quel produit vous intéresse ?`;
    }
    if (msg.includes('merci')) {
      return `Avec plaisir ! N'hésitez pas si vous avez d'autres questions. Bonne journée ! 😊`;
    }
    return `Merci pour votre message. Un conseiller ${currentCompanyInfo.name} vous répondra dans les plus brefs délais.`;
  }
}

// API Chat
app.post("/api/chat", async (req, res) => {
  const { message } = req.body;
  if (!message) {
    return res.status(400).json({ error: "Message requis" });
  }
  try {
    const response = await generateAIResponse(message);
    res.json({ response });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Dashboard Admin
app.get("/admin", (req, res) => {
  res.sendFile(path.join(process.cwd(), "admin.html"));
});

// Page d'accueil (démo avec widget)
app.get("/", (req, res) => {
  res.sendFile(path.join(process.cwd(), "index.html"));
});

// Démarrer le serveur
app.listen(PORT, "0.0.0.0", () => {
  console.log(`✅ Serveur démarré sur http://localhost:${PORT}`);
  console.log(`📊 Dashboard admin : http://localhost:${PORT}/admin`);
  console.log(`💬 Widget démo : http://localhost:${PORT}`);
});