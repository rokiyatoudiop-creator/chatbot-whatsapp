import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Send, 
  Settings, 
  MessageSquare, 
  Instagram, 
  Facebook, 
  Clock, 
  MapPin, 
  ShieldCheck, 
  Truck, 
  RotateCcw,
  User,
  Bot,
  AlertCircle,
  Smartphone,
  LayoutDashboard,
  Zap,
  Activity,
  BarChart3,
  CircleDot
} from "lucide-react";

type Channel = "WhatsApp" | "Facebook" | "Instagram";

interface Message {
  id: string;
  text: string;
  sender: "user" | "bot";
  timestamp: Date;
  intent?: string;
}

interface CompanyInfo {
  name: string;
  activity: string;
  hours: string;
  values: string;
  delivery: string;
  returnPolicy: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "simulator">("simulator");
  const [activeChannel, setActiveChannel] = useState<Channel>("WhatsApp");
  const [companyInfo, setCompanyInfo] = useState<CompanyInfo>({
    name: "Colweyz",
    activity: "Plateforme e-commerce spécialisée dans les produits électroniques : smartphones, informatique, gaming et objets connectés haute performance.",
    hours: "Support client : Lundi-Samedi 8h30-19h30. Boutique en ligne 24h/24.",
    values: "Innovation Tech, Qualité Premium, Service Client Réactif",
    delivery: "Livraison Express 24h ou Standard gratuite sous 2-3 jours ouvrés.",
    returnPolicy: "Garantie 'Satisfait ou Remboursé' sous 30 jours pour tout produit non endommagé."
  });

  const [messages, setMessages] = useState<Record<Channel, Message[]>>({
    WhatsApp: [],
    Facebook: [],
    Instagram: []
  });

  const [status, setStatus] = useState({ 
    apiConnected: false, 
    webhooksActive: false, 
    metaVerified: false 
  });

  useEffect(() => {
    fetch("/api/config")
      .then(res => res.json())
      .then(data => setCompanyInfo(data))
      .catch(err => console.error("Failed to load config", err));
    
    const checkStatus = () => {
      fetch("/api/status")
        .then(res => res.json())
        .then(data => setStatus(data))
        .catch(() => {});
    };
    checkStatus();
    const interval = setInterval(checkStatus, 10000);
    return () => clearInterval(interval);
  }, []);

  const saveConfig = async () => {
    try {
      await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(companyInfo)
      });
      alert("Configuration sauvegardée avec succès !");
    } catch (err) {
      alert("Erreur lors de la sauvegarde.");
    }
  };

  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, activeChannel]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: input,
      sender: "user",
      timestamp: new Date()
    };

    setMessages(prev => ({
      ...prev,
      [activeChannel]: [...prev[activeChannel], userMessage]
    }));
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: input,
          channel: activeChannel
        })
      });

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch (e) {
          throw new Error("Le serveur ne répond pas correctement.");
        }

        if (errorData.error === "ERREUR_API_KEY_MANQUANTE") {
          throw new Error("CLÉ API MANQUANTE : Ajoutez 'GEMINI_API_KEY' dans les Secrets (icône clé 🔑 à gauche).");
        }
        if (errorData.error === "ERREUR_CREDITS_EPUISE") {
          throw new Error("CRÉDITS ÉPUISÉS : Votre compte Google AI Studio n'a plus de crédits. Veuillez vérifier votre facturation sur ai.studio.");
        }
        throw new Error(errorData.error || "Erreur de connexion.");
      }

      const data = await response.json();
      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: data.response,
        sender: "bot",
        timestamp: new Date()
      };

      setMessages(prev => ({
        ...prev,
        [activeChannel]: [...prev[activeChannel], botMessage]
      }));
    } catch (error: any) {
      console.error("Chat error:", error);
      const errorText = error.name === 'TypeError' && error.message === 'Load failed' 
        ? "Impossible de contacter le serveur. Est-il en cours de redémarrage ?"
        : error.message;

      const errorMessage: Message = {
        id: (Date.now() + 2).toString(),
        text: `⚠️ ${errorText}`,
        sender: "bot",
        timestamp: new Date()
      };
      setMessages(prev => ({
        ...prev,
        [activeChannel]: [...prev[activeChannel], errorMessage]
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const intents = [
    { label: "Suivi de commande", value: 45, color: "bg-indigo-400" },
    { label: "Questions simples", value: 30, color: "bg-indigo-300" },
    { label: "Réclamations", value: 15, color: "bg-red-400" },
    { label: "Demande Humain", value: 10, color: "bg-orange-400" }
  ];

  return (
    <div className="h-screen bg-[#F8F9FA] font-sans text-slate-900 flex flex-col p-6 overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between mb-6 px-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight uppercase">{companyInfo.name}</h1>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Assistant Virtuel — Console de Gestion</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-200 rounded-full">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-[10px] font-bold text-green-700 uppercase">Opérationnel</span>
          </div>
          <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm">
            <button 
              onClick={() => setActiveTab("simulator")}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${activeTab === "simulator" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-slate-600"}`}
            >
              Simulateur
            </button>
            <button 
              onClick={() => setActiveTab("dashboard")}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${activeTab === "dashboard" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-slate-600"}`}
            >
              Config
            </button>
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <div className="flex-1 grid grid-cols-12 grid-rows-6 gap-4 min-h-0">
        
        {/* Left Column: Channels */}
        <div className="col-span-3 row-span-4 bg-white border border-slate-200 rounded-3xl p-5 flex flex-col gap-4 shadow-sm overflow-hidden">
          <h2 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
            <Activity className="w-3 h-3" /> Canaux Connectés
          </h2>
          <div className="space-y-2 flex-1 overflow-y-auto">
            {(["WhatsApp", "Facebook", "Instagram"] as Channel[]).map((channel) => (
              <button
                key={channel}
                onClick={() => setActiveChannel(channel)}
                className={`w-full p-4 rounded-2xl border transition-all flex items-center justify-between group ${
                  activeChannel === channel 
                    ? "bg-slate-900 border-slate-900 text-white shadow-md shadow-slate-200" 
                    : "bg-slate-50 border-slate-100 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold ${
                    channel === "WhatsApp" ? "bg-green-500" : channel === "Facebook" ? "bg-blue-600" : "bg-pink-600"
                  } text-white`}>
                    {channel[0]}
                  </div>
                  <span className="font-semibold text-sm">{channel}</span>
                </div>
                {activeChannel === channel && (
                  <span className="text-[9px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full font-bold uppercase">Live</span>
                )}
              </button>
            ))}
          </div>
          <div className="pt-4 border-t border-slate-100">
            <div className="flex justify-between text-[10px] mb-1.5">
              <span className="text-slate-500 uppercase font-bold tracking-wider">Charge API</span>
              <span className="font-bold text-indigo-600 uppercase">32 req/min</span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: "32%" }}
                className="bg-indigo-500 h-full rounded-full"
              />
            </div>
          </div>
        </div>

        {/* Center Section: Main Content (Tabs) */}
        <div className="col-span-6 row-span-6 bg-white border border-slate-200 rounded-3xl flex flex-col shadow-sm overflow-hidden relative">
          <AnimatePresence mode="wait">
            {activeTab === "simulator" ? (
              <motion.div 
                key="simulator"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.02 }}
                className="flex flex-col h-full"
              >
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold">Simulateur {activeChannel}</h2>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Tests d'intentions en temps réel</p>
                  </div>
                  <button 
                    onClick={() => setMessages(prev => ({...prev, [activeChannel]: []}))}
                    className="p-2 hover:bg-slate-50 rounded-lg text-slate-400 transition-all"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>

                <div 
                  ref={scrollRef}
                  className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50"
                >
                  {messages[activeChannel].length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center py-10 opacity-30">
                      <MessageSquare className="w-12 h-12 mb-4" />
                      <p className="text-xs font-bold uppercase tracking-widest">Prêt pour la simulation</p>
                    </div>
                  )}
                  {messages[activeChannel].map((msg) => (
                    <div key={msg.id} className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[85%] ${msg.sender === "user" ? "bg-white border border-slate-200" : "bg-indigo-600 text-white"} p-4 rounded-2xl shadow-sm ${msg.sender === "user" ? "rounded-tr-none" : "rounded-tl-none font-serif italic"}`}>
                        <div className="flex justify-between items-center mb-2 gap-4">
                          <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${msg.sender === "user" ? "bg-slate-100 text-slate-500" : "bg-indigo-500 text-indigo-100"}`}>
                            {msg.sender === "user" ? "Utilisateur" : "Assistant"}
                          </span>
                          <span className="text-[8px] font-bold opacity-60">
                            {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className={`text-sm leading-relaxed ${msg.sender === "bot" ? "font-medium" : ""}`}>{msg.text}</p>
                      </div>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex justify-start">
                      <div className="bg-white border border-slate-200 p-4 rounded-2xl rounded-tl-none flex gap-1 items-center">
                        <div className="w-1 h-1 bg-indigo-600 rounded-full animate-bounce"></div>
                        <div className="w-1 h-1 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                        <div className="w-1 h-1 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                      </div>
                    </div>
                  )}
                </div>

                <form 
                  onSubmit={handleSendMessage}
                  className="p-4 bg-white border-t border-slate-100"
                >
                  <div className="relative">
                    <input 
                      type="text"
                      placeholder={`Répondre via ${activeChannel}...`}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-5 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 pr-14"
                    />
                    <button 
                      disabled={isLoading || !input.trim()}
                      className="absolute right-2 top-2 p-3 bg-indigo-600 text-white rounded-xl shadow-lg shadow-indigo-100 disabled:bg-slate-200 disabled:shadow-none transition-all active:scale-95"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              </motion.div>
            ) : (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="h-full overflow-y-auto p-8"
              >
                <div className="flex items-center gap-3 mb-8">
                  <div className="p-2 bg-indigo-50 rounded-lg">
                    <Settings className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">Mémoire Contextuelle</h2>
                    <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Base de connaissances & Directives</p>
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Nom Commercial</label>
                      <input 
                        type="text" 
                        value={companyInfo.name}
                        onChange={(e) => setCompanyInfo({...companyInfo, name: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-100"
                      />
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Horaires d'Ouverture</label>
                        <input 
                          type="text" 
                          value={companyInfo.hours}
                          onChange={(e) => setCompanyInfo({...companyInfo, hours: e.target.value})}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-100"
                        />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Définition de l'Activité</label>
                    <textarea 
                      rows={2}
                      value={companyInfo.activity}
                      onChange={(e) => setCompanyInfo({...companyInfo, activity: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Politique Logistique</label>
                      <input 
                        type="text" 
                        value={companyInfo.delivery}
                        onChange={(e) => setCompanyInfo({...companyInfo, delivery: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Valeurs de Marque</label>
                      <input 
                        type="text" 
                        value={companyInfo.values}
                        onChange={(e) => setCompanyInfo({...companyInfo, values: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest pl-1">Conditions de Retour</label>
                    <textarea 
                      rows={2}
                      value={companyInfo.returnPolicy}
                      onChange={(e) => setCompanyInfo({...companyInfo, returnPolicy: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm resize-none"
                    />
                  </div>

                  <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800 flex gap-4 items-start shadow-xl shadow-slate-200">
                    <Zap className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-[11px] text-slate-400 leading-relaxed italic mb-4">
                        Les modifications appliquées ici seront instantanément prises en compte par le modèle de langage pour adapter ses futures réponses.
                      </p>
                      <button 
                        onClick={saveConfig}
                        className="w-full py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-indigo-700 transition-all"
                      >
                        Sauvegarder & Synchroniser
                      </button>
                    </div>
                  </div>

                  {/* Webhook Info Section */}
                  <div className="p-6 bg-indigo-50 border border-indigo-100 rounded-2xl space-y-4">
                    <div className="flex items-center gap-2">
                      <CircleDot className="w-4 h-4 text-indigo-600" />
                      <h3 className="text-xs font-bold uppercase text-indigo-900">Diagnostics de Connexion</h3>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className={`p-4 rounded-xl border flex flex-col items-center text-center ${status.apiConnected ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}>
                        <ShieldCheck className={`w-6 h-6 mb-2 ${status.apiConnected ? "text-green-600" : "text-red-500"}`} />
                        <p className="text-[10px] font-bold uppercase">Clé Gemini AI</p>
                        <p className="text-[9px] font-medium opacity-70">{status.apiConnected ? "Connectée ✓" : "Absente ✗"}</p>
                      </div>
                      <div className={`p-4 rounded-xl border flex flex-col items-center text-center ${status.webhooksActive ? "bg-green-50 border-green-200" : "bg-slate-50 border-slate-200"}`}>
                        <Smartphone className={`w-6 h-6 mb-2 ${status.webhooksActive ? "text-green-600" : "text-slate-400"}`} />
                        <p className="text-[10px] font-bold uppercase">WhatsApp API</p>
                        <p className="text-[9px] font-medium opacity-70">{status.webhooksActive ? "Configuré ✓" : "Non configuré"}</p>
                      </div>
                      <div className={`p-4 rounded-xl border flex flex-col items-center text-center ${status.metaVerified ? "bg-green-50 border-green-200" : "bg-slate-50 border-slate-200"}`}>
                        <Activity className={`w-6 h-6 mb-2 ${status.metaVerified ? "text-green-600" : "text-slate-400"}`} />
                        <p className="text-[10px] font-bold uppercase">Webhooks Meta</p>
                        <p className="text-[9px] font-medium opacity-70">{status.metaVerified ? "Vérifié ✓" : "En attente"}</p>
                      </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-indigo-100">
                      <div>
                        <p className="text-[9px] font-bold text-indigo-400 uppercase mb-1">Callback URL (Webhook)</p>
                        <code className="bg-white px-2 py-1.5 rounded border border-indigo-200 text-[10px] block overflow-x-auto whitespace-nowrap font-mono selection:bg-indigo-100">
                          {window.location.origin}/webhook
                        </code>
                        <p className="text-[8px] text-slate-400 mt-1 uppercase font-bold italic">Copiez cette URL dans le Dashboard Meta Developers</p>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Top Right: Analytics */}
        <div className="col-span-3 row-span-3 bg-white border border-slate-200 rounded-3xl p-5 shadow-sm overflow-hidden flex flex-col">
          <h2 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
            <BarChart3 className="w-3 h-3" /> Analyse des Intentions
          </h2>
          <div className="space-y-4 flex-1">
            {intents.map((intent) => (
              <div key={intent.label}>
                <div className="flex justify-between text-[10px] mb-1.5 font-bold uppercase tracking-tight">
                  <span className="text-slate-600">{intent.label}</span>
                  <span className="text-slate-900">{intent.value}%</span>
                </div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${intent.value}%` }}
                    className={`${intent.color} h-full rounded-full transition-all`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Left: Quick Context Box */}
        <div className="col-span-3 row-span-2 bg-indigo-900 border border-indigo-950 rounded-3xl p-5 text-indigo-100 shadow-lg flex flex-col">
          <h2 className="text-[10px] font-black text-white uppercase tracking-widest mb-3 flex items-center gap-2 opacity-60">
            <ShieldCheck className="w-3 h-3" /> Sécurité & Mémoire
          </h2>
          <div className="text-[10px] space-y-2 opacity-80 leading-relaxed font-medium">
            <p><span className="text-white font-black uppercase">Activité:</span> {companyInfo.activity.slice(0, 50)}...</p>
            <p><span className="text-white font-black uppercase">Statut:</span> 24/7 Monitoring actif</p>
            <p><span className="text-white font-black uppercase">Protocole:</span> Zero-Trust LLM</p>
          </div>
        </div>

        {/* Bottom Right: Performance/Efficiency */}
        <div className="col-span-3 row-span-3 bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-col justify-between">
          <h2 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Efficacité Système</h2>
          <div className="text-center py-2">
            <p className="text-4xl font-black text-indigo-600 tracking-tighter tabular-nums">1.2<span className="text-lg">s</span></p>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1">Latence Moyenne</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-center">
              <p className="text-lg font-black text-slate-800">98%</p>
              <p className="text-[8px] text-slate-400 uppercase font-bold tracking-wider">Précision</p>
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 text-center">
              <p className="text-lg font-black text-slate-800">84%</p>
              <p className="text-[8px] text-slate-400 uppercase font-bold tracking-wider">Résolution</p>
            </div>
          </div>
        </div>

      </div>

      {/* Footer */}
      <footer className="mt-4 flex items-center justify-between px-2">
        <div className="flex gap-6">
          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Version 2.4.5 Stable</span>
          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest flex items-center gap-1">
            <CircleDot className="w-2 h-2 text-green-500" /> Directives d'Or Appliquées
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-pulse shadow-sm shadow-indigo-200"></span>
          <span className="text-[9px] text-indigo-600 font-bold uppercase tracking-widest italic">L'IA de {companyInfo.name} est à l'écoute...</span>
        </div>
      </footer>
    </div>
  );
}
