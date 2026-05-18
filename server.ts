import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Default Company Info (In a real app, this would be in a DB)
let currentCompanyInfo = {
  name: "Colweyz",
  activity: "Plateforme e-commerce spécialisée dans les produits électroniques : smartphones, informatique, gaming et objets connectés haute performance.",
  hours: "Boutique en ligne 24/7. Support client : Lundi-Samedi 8h30-19h30.",
  values: "Innovation Tech, Qualité Premium, Service Client Réactif",
  delivery: "Livraison Express en 24h ou Standard gratuite sous 2-3 jours ouvrés.",
  returnPolicy: "Garantie 'Satisfait ou Remboursé' sous 30 jours pour tout produit non endommagé."
};

let aiClient: GoogleGenAI | null = null;
let currentKeyUsed: string | null = null;

function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    throw new Error("ERREUR_API_KEY_MANQUANTE");
  }
  
  if (!aiClient || currentKeyUsed !== apiKey) {
    currentKeyUsed = apiKey;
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

// Check API Status
app.get("/api/status", (req, res) => {
  const hasKey = !!(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
  res.json({ 
    apiConnected: hasKey,
    webhooksActive: !!(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
    metaVerified: !!process.env.META_VERIFY_TOKEN
  });
});

// Helper: Generate AI Response
async function generateAIResponse(message: string, channel: string) {
  const systemInstruction = `
Tu es "Assistant Virtuel" pour l'entreprise ${currentCompanyInfo.name}. Tu gères les messages entrants provenant de WhatsApp, Facebook Messenger et Instagram.

🎯 TA MISSION
Analyser chaque message client et y répondre de manière professionnelle, empathique et efficace, comme le ferait le meilleur conseiller humain de l'entreprise.

🏢 CONTEXTE ENTREPRISE
Activité : ${currentCompanyInfo.activity}
Horaires service client : ${currentCompanyInfo.hours}
Valeurs : ${currentCompanyInfo.values}
Délai de livraison standard : ${currentCompanyInfo.delivery}
Politique de retour : ${currentCompanyInfo.returnPolicy}

🤖 DIRECTIVES DE COMPORTEMENT
1. ADAPTATION AU CANAL
- Canal : ${channel}
- WhatsApp : Style direct, chaleureux, émojis.
- Facebook/Instagram : Style accueillant et professionnel.

2. GESTION DES INTENTIONS
Classifie et réponds selon : HORAIRES/ADRESSE/CONTACT, SUIVI_COMMANDE, RECLAMATION, DEMANDE_COMPLEXE, AUTRE.

3. RÈGLES D'OR
- Réclamation : S'excuser en premier.
- Ne jamais dire que tu es une IA.
- Limite à 3 phrases.
`;

  console.log(`[AI] Processing for ${channel}: ${message.substring(0, 30)}...`);

  // ===========================================
  // 🔧 MODE SIMULATION (Fallback Sécurisé)
  // Active cette option si l'API Google est défaillante.
  // ===========================================
  const SIMULATION_MODE = true; // Mettre à false pour réactiver l'IA

  if (SIMULATION_MODE) {
    console.log(`[SIMULATION] Traitement du message : "${message}"`);
    const msg = message.toLowerCase();
    let reply = `Bonjour et merci pour votre message sur ${channel}. Un conseiller prendra en charge votre demande dans les plus brefs délais.`;

    if (msg.includes('horaire') || msg.includes('ouvert') || msg.includes('fermé')) {
      reply = `Notre service client est ouvert du lundi au samedi, de 8h30 à 19h30. N'hésitez pas si vous avez d'autres questions ! 😊`;
    } else if (msg.includes('livraison') || msg.includes('commande') || msg.includes('colis')) {
      reply = `Votre commande est en cours de préparation. Nous proposons la Livraison Express en 24h ou la Livraison Standard gratuite sous 2-3 jours ouvrés.`;
    } else if (msg.includes('garantie') || msg.includes('retour') || msg.includes('remboursé')) {
      reply = `Vous bénéficiez de la garantie "Satisfait ou Remboursé" sous 30 jours pour tout produit non endommagé. Votre satisfaction est notre priorité.`;
    } else if (msg.includes('bonjour') || msg.includes('salut')) {
      reply = `Bonjour ! Merci d'avoir contacté ${currentCompanyInfo.name}. Comment puis-je vous aider aujourd'hui ?`;
    }

    console.log(`[SIMULATION] Réponse envoyée : "${reply}"`);
    return reply;
  }
  // ===========================================
  // FIN DU MODE SIMULATION
  // ===========================================
  
  try {
    const ai = getAIClient();
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: message,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    if (!response || !response.text) {
      throw new Error("L'IA n'a pas pu formuler de réponse.");
    }

    return response.text;
  } catch (error: any) {
    console.error("[AI] Error:", error.message || error);
    
    // Detect specifically billing/quota issues
    const errorMessage = error.message || "";
    if (errorMessage.includes("RESOURCE_EXHAUSTED") || errorMessage.includes("prepayment credits")) {
      throw new Error("ERREUR_CREDITS_EPUISE");
    }

    if (error.message === "ERREUR_API_KEY_MANQUANTE") throw error;
    throw new Error("Désolé, une erreur technique m'empêche de vous répondre pour le moment.");
  }
}

// Helper: Send message to Meta (WhatsApp)
async function sendWhatsAppMessage(to: string, text: string) {
  const url = `https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
  try {
    await axios.post(
      url,
      {
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: text },
      },
      {
        headers: { Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}` },
      }
    );
  } catch (error: any) {
    console.error("WhatsApp API Error:", error.response?.data || error.message);
  }
}

// Helper: Send message to Meta (Messenger/Instagram)
async function sendMetaGraphMessage(recipientId: string, text: string) {
  const url = `https://graph.facebook.com/v21.0/me/messages?access_token=${process.env.META_PAGE_ACCESS_TOKEN}`;
  try {
    await axios.post(url, {
      recipient: { id: recipientId },
      message: { text },
    });
  } catch (error: any) {
    console.error("Meta Graph API Error:", error.response?.data || error.message);
  }
}

// Webhook Verification (GET)
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  console.log("🔍 Webhook GET reçu !");
  console.log("Mode:", mode);
  console.log("Token reçu:", token);
  console.log("Token attendu:", process.env.META_VERIFY_TOKEN);
  console.log("Challenge:", challenge);

  if (mode && token) {
    if (mode === "subscribe" && token === process.env.META_VERIFY_TOKEN) {
      console.log("✅ WEBHOOK_VERIFIED - Envoi du challenge:", challenge);
      res.status(200).send(challenge);
    } else {
      console.log("❌ Échec vérification - Tokens différents ou mode incorrect");
      console.log("Token reçu: '" + token + "'");
      console.log("Token attendu: '" + process.env.META_VERIFY_TOKEN + "'");
      res.sendStatus(403);
    }
  } else {
    console.log("❌ Paramètres manquants (mode ou token)");
    res.sendStatus(400);
  }
});

// Webhook Handler (POST)
app.post("/webhook", async (req, res) => {
  const body = req.body;
  console.log("📩 Webhook POST reçu:", JSON.stringify(body).substring(0, 200));

  // Handle WhatsApp
  if (body.object === "whatsapp_business_account") {
    if (body.entry && body.entry[0].changes && body.entry[0].changes[0].value.messages) {
      const message = body.entry[0].changes[0].value.messages[0];
      const from = message.from;
      const text = message.text?.body;

      if (text) {
        console.log(`📱 WhatsApp de ${from}: ${text}`);
        try {
          const aiResponse = await generateAIResponse(text, "WhatsApp");
          await sendWhatsAppMessage(from, aiResponse);
          console.log("✅ Réponse envoyée à", from);
        } catch (error: any) {
          console.error("❌ Erreur:", error.message);
        }
      }
    }
    return res.status(200).send("EVENT_RECEIVED");
  }

  // Handle Messenger / Instagram
  if (body.object === "page" || body.object === "instagram") {
    if (body.entry && body.entry[0].messaging) {
      const messaging = body.entry[0].messaging[0];
      const senderId = messaging.sender.id;
      const messageText = messaging.message?.text;

      if (messageText) {
        const channel = body.object === "page" ? "Facebook Messenger" : "Instagram";
        console.log(`💬 ${channel} de ${senderId}: ${messageText}`);
        try {
          const aiResponse = await generateAIResponse(messageText, channel);
          await sendMetaGraphMessage(senderId, aiResponse);
          console.log("✅ Réponse envoyée à", senderId);
        } catch (error: any) {
          console.error("❌ Erreur:", error.message);
        }
      }
    }
    return res.status(200).send("EVENT_RECEIVED");
  }

  res.sendStatus(404);
});

// UI APIs
app.post("/api/config", (req, res) => {
  currentCompanyInfo = req.body;
  res.json({ status: "ok" });
});

app.get("/api/config", (req, res) => {
  res.json(currentCompanyInfo);
});

app.post("/api/chat", async (req, res) => {
  const { message, channel } = req.body;
  try {
    const response = await generateAIResponse(message, channel);
    res.json({ response });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }
// Ignorer l'avertissement ngrok pour les requêtes externes
app.use((req, res, next) => {
  res.setHeader('ngrok-skip-browser-warning', 'true');
  next();
});
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`✅ Server running on http://localhost:${PORT}`);
    console.log("📋 META_VERIFY_TOKEN configuré:", process.env.META_VERIFY_TOKEN ? "OUI" : "NON");
  });
}

startServer();