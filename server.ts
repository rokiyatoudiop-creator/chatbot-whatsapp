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

// Default Company Info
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

// Helper: Generate AI Response (avec fallback automatique)
async function generateAIResponse(message: string, channel: string) {
  console.log(`[AI] Processing for ${channel}: "${message.substring(0, 50)}..."`);

  // Essaie d'abord avec Google Gemini
  try {
    const ai = getAIClient();
    console.log("[AI] Appel à Google Gemini...");
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: message,
      config: {
        systemInstruction: `
Tu es "Assistant Virtuel" pour l'entreprise ${currentCompanyInfo.name}. 
Activité : ${currentCompanyInfo.activity}
Horaires : ${currentCompanyInfo.hours}
Délai de livraison : ${currentCompanyInfo.delivery}
Politique de retour : ${currentCompanyInfo.returnPolicy}

Règles :
- Style direct et chaleureux pour WhatsApp, professionnel pour Facebook/Instagram
- Ne dis jamais que tu es une IA
- Limite tes réponses à 3 phrases
- Si tu ne sais pas, propose de transmettre à un conseiller humain
`,
        temperature: 0.7,
      },
    });

    if (response && response.text) {
      console.log("[AI] ✅ Réponse Google OK");
      return response.text;
    }
    throw new Error("Réponse vide de Google");
  } catch (error: any) {
    console.error("[AI] ⚠️ Google a échoué :", error.message?.substring(0, 100));
    console.log("[AI] 🔄 Basculement vers le mode simulation...");
    
    // Fallback : réponses préenregistrées
    const msg = message.toLowerCase().trim();
    
    if (msg.includes('bonjour') || msg.includes('salut') || msg.includes('bjr') || msg.includes('bonsoir')) {
      return `Bonjour et bienvenue chez ${currentCompanyInfo.name} ! Comment puis-je vous aider aujourd'hui ? 😊`;
    }
    if (msg.includes('horaire') || msg.includes('ouvert') || msg.includes('fermé')) {
      return `Notre service client est ouvert du lundi au samedi, de 8h30 à 19h30. N'hésitez pas si vous avez d'autres questions !`;
    }
    if (msg.includes('livraison') || msg.includes('commande') || msg.includes('colis') || msg.includes('suivi')) {
      return `Votre commande est en cours de préparation. Nous proposons la Livraison Express en 24h ou la Livraison Standard gratuite sous 2-3 jours ouvrés. Pour un suivi précis, merci de nous communiquer votre numéro de commande.`;
    }
    if (msg.includes('garantie') || msg.includes('retour') || msg.includes('remboursé') || msg.includes('remboursement')) {
      return `Vous bénéficiez de la garantie "Satisfait ou Remboursé" sous 30 jours pour tout produit non endommagé. Votre satisfaction est notre priorité.`;
    }
    if (msg.includes('prix') || msg.includes('tarif') || msg.includes('coût')) {
      return `Nos prix varient selon les modèles et les promotions en cours. Pourriez-vous préciser quel produit vous intéresse afin que je vous donne le tarif exact ?`;
    }
    if (msg.includes('merci') || msg.includes('remercie')) {
      return `Avec plaisir ! N'hésitez pas si vous avez d'autres questions. Bonne journée ! 😊`;
    }
    
    return `Merci pour votre message. Un conseiller ${currentCompanyInfo.name} prendra en charge votre demande dans les plus brefs délais.`;
  }
}

// Helper: Send message to Meta (WhatsApp)
async function sendWhatsAppMessage(to: string, text: string) {
  const url = `https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
  console.log("[WhatsApp] Envoi à:", to);
  try {
    const response = await axios.post(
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
    console.log("[WhatsApp] ✅ Envoyé avec succès");
  } catch (error: any) {
    console.error("[WhatsApp] ❌ Erreur:", error.response?.data || error.message);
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

  if (mode && token) {
    if (mode === "subscribe" && token === process.env.META_VERIFY_TOKEN) {
      console.log("✅ WEBHOOK_VERIFIED");
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  } else {
    res.sendStatus(400);
  }
});

// Webhook Handler (POST)
app.post("/webhook", async (req, res) => {
  const body = req.body;
  console.log("📩 Webhook POST reçu");

  // Handle WhatsApp
  if (body.object === "whatsapp_business_account") {
    if (body.entry && body.entry[0].changes && body.entry[0].changes[0].value.messages) {
      const message = body.entry[0].changes[0].value.messages[0];
      const from = message.from;
      const text = message.text?.body;

      if (text) {
        console.log(`📱 WhatsApp de ${from}: "${text}"`);
        try {
          const aiResponse = await generateAIResponse(text, "WhatsApp");
          console.log("🤖 Réponse:", aiResponse.substring(0, 50) + "...");
          await sendWhatsAppMessage(from, aiResponse);
          console.log("✅ Terminé");
        } catch (error: any) {
          console.error("❌ Erreur:", error.message);
          await sendWhatsAppMessage(from, "Désolé, une erreur technique s'est produite. Veuillez réessayer.");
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
        try {
          const aiResponse = await generateAIResponse(messageText, channel);
          await sendMetaGraphMessage(senderId, aiResponse);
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

  app.use((req, res, next) => {
    res.setHeader('ngrok-skip-browser-warning', 'true');
    next();
  });

  // Keep-alive
  setInterval(() => {
    console.log("💓 Keep-alive ping");
  }, 600000);

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`✅ Server running on http://localhost:${PORT}`);
    console.log("📋 META_VERIFY_TOKEN configuré:", process.env.META_VERIFY_TOKEN ? "OUI" : "NON");
  });
}

startServer();