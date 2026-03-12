import { useState, useEffect, useRef } from "react";

// ─── DONNÉES SIMULÉES (en production = résultats de scraping réel) ───────────
const SOURCES_ANNONCES = [
  { id: 1, source: "Homegate.ch", type: "FSBO", titre: "Appartement 4.5p à vendre par propriétaire", adresse: "Avenue de Cour 34, Lausanne", canton: "VD", prix: 980000, surface: 112, annonce_date: "2026-03-10", contact: "M. Rochat", telephone: "+41 79 234 56 78", email: "rochat.vente@gmail.com", description: "Vente directe sans intermédiaire. Propriétaire depuis 2008.", duree_proprio: 18, fsbo: true, heritage: false, score: 92 },
  { id: 2, source: "ImmoScout24.ch", type: "FSBO", titre: "Villa familiale 6p — particulier", adresse: "Chemin du Verger 8, Pully", canton: "VD", prix: 2100000, surface: 240, annonce_date: "2026-03-08", contact: "Mme Favre", telephone: "+41 78 345 67 89", email: "", description: "Famille qui déménage en Allemagne. Urgence relative.", duree_proprio: 22, fsbo: true, heritage: false, score: 88 },
  { id: 3, source: "Anibis.ch", type: "FSBO", titre: "PPE 3.5p Genève centre — à saisir", adresse: "Rue de Rive 22, Genève", canton: "GE", prix: 750000, surface: 78, annonce_date: "2026-03-11", contact: "Succession Bernard", telephone: "+41 22 345 67 89", email: "etude.berger@notaire.ch", description: "Vente suite succession. Notaire mandaté pour la vente.", duree_proprio: 31, fsbo: false, heritage: true, score: 95 },
  { id: 4, source: "Ricardo.ch", type: "FSBO", titre: "Chalet Gruyère — vente rapide souhaitée", adresse: "Route du Jaunbach 4, Broc", canton: "FR", prix: 680000, surface: 160, annonce_date: "2026-03-09", contact: "M. Brodard", telephone: "+41 79 456 78 90", email: "j.brodard@bluewin.ch", description: "Propriétaire depuis 14 ans, retraite, veut liquider.", duree_proprio: 14, fsbo: true, heritage: false, score: 85 },
  { id: 5, source: "Homegate.ch", type: "FSBO", titre: "Terrain constructible 800m² — Morges", adresse: "Chemin des Vignes 18, Morges", canton: "VD", prix: 520000, surface: 800, annonce_date: "2026-03-07", contact: "Mme Pillonel", telephone: "", email: "contact@pillonel-immo.ch", description: "Héritage familial. Plusieurs héritiers, vente par accord.", duree_proprio: 45, fsbo: false, heritage: true, score: 90 },
  { id: 6, source: "ImmoScout24.ch", type: "FSBO", titre: "Immeuble locatif 8 appartements — Fribourg", adresse: "Rue de Lausanne 67, Fribourg", canton: "FR", prix: 3800000, surface: 720, annonce_date: "2026-03-05", contact: "M. Schneuwly", telephone: "+41 79 567 89 01", email: "schneuwly.r@gmail.com", description: "Propriétaire depuis 1998, départ en retraite.", duree_proprio: 28, fsbo: true, heritage: false, score: 87 },
  { id: 7, source: "Registre foncier VD", type: "Proprio longue durée", titre: "Villa détectée — propriétaire depuis 1989", adresse: "Route de Genève 12, Aubonne", canton: "VD", prix: null, surface: 280, annonce_date: "2026-03-01", contact: "Famille Morel", telephone: "", email: "", description: "Propriété depuis 37 ans. Profil retraite détecté.", duree_proprio: 37, fsbo: false, heritage: false, score: 78 },
  { id: 8, source: "Registre foncier GE", type: "Proprio longue durée", titre: "Appartement — propriétaire depuis 1995", adresse: "Av. de la Jonction 45, Genève", canton: "GE", prix: null, surface: 95, annonce_date: "2026-02-28", contact: "M. Zimmermann", telephone: "", email: "", description: "30 ans de propriété. Probable retraite ou succession.", duree_proprio: 30, fsbo: false, heritage: false, score: 72 },
];

const CANTONS_SR = ["Tous", "VD", "GE", "FR", "VS", "NE", "JU"];
const SOURCES_LIST = ["Toutes", "Homegate.ch", "ImmoScout24.ch", "Anibis.ch", "Ricardo.ch", "Registre foncier VD", "Registre foncier GE"];
const TYPES_LIST = ["Tous", "FSBO", "Proprio longue durée", "Héritage/Succession"];

const formatChf = (v) => v ? new Intl.NumberFormat("fr-CH", { style: "currency", currency: "CHF", maximumFractionDigits: 0 }).format(v) : "Non publié";

const SCRIPTS = {
  telephone: {
    FSBO: `Bonjour, je cherche à parler à [NOM DU PROPRIÉTAIRE] s'il vous plaît.

[Présentation]
Bonjour [NOM], je m'appelle [VOTRE NOM], je suis courtier immobilier diplômé en Suisse romande. J'ai vu votre annonce sur [SOURCE] pour votre [TYPE DE BIEN] à [LOCALITÉ].

[Accroche]
Je vous contacte car je travaille régulièrement avec des acquéreurs sérieux dans votre secteur, et votre bien correspond exactement à ce que plusieurs de mes clients recherchent en ce moment.

[Question ouverte]
Est-ce que vous êtes toujours en train de vendre votre bien vous-même, ou est-ce que vous avez déjà trouvé un acheteur ?

[Si pas encore vendu]
Est-ce que vous seriez ouvert à ce qu'on se rencontre, sans engagement de votre part, pour vous présenter comment je pourrais vous aider à vendre plus rapidement et au meilleur prix ? Je ne vous demande rien d'autre qu'une discussion de 20 minutes.

[Objection fréquente : "Je veux vendre seul"]
Je comprends tout à fait. En fait, de nombreux propriétaires que j'accompagne ont commencé par vouloir vendre seuls. Ce que je leur apporte, c'est surtout l'accès à un réseau d'acheteurs qualifiés et la sécurisation juridique — ce qui leur a souvent permis de vendre plus cher qu'ils ne l'espéraient.

[Clôture]
Est-ce que je pourrais vous rappeler cette semaine pour convenir d'un rendez-vous ? Quel moment vous conviendrait le mieux ?`,

    heritage: `Bonjour, je souhaiterais parler à la personne en charge de la succession / vente du bien à [ADRESSE].

[Présentation]
Bonjour, je m'appelle [VOTRE NOM], courtier immobilier en Suisse romande. Je prends contact suite à la mise en vente du bien situé à [ADRESSE].

[Empathie & professionnalisme]
Je sais que la gestion d'une succession immobilière peut être complexe, surtout lorsqu'il y a plusieurs héritiers impliqués. Mon rôle est précisément d'accompagner les familles dans ces situations, pour que la vente se déroule dans les meilleures conditions, au meilleur prix et en toute sérénité.

[Valeur ajoutée spécifique succession]
Je collabore régulièrement avec des études notariales et des fiduciaires de la région. Je peux coordonner tous les aspects de la transaction — expertise, annonces, visites, négociation — pour vous soulager de cette charge.

[Question]
Avez-vous déjà mandaté un professionnel, ou êtes-vous encore en train d'évaluer vos options ?

[Clôture]
Je serais ravi de vous rencontrer pour vous présenter notre approche. Seriez-vous disponible cette semaine ou la semaine prochaine ?`,

    longue_duree: `Bonjour, je cherche à joindre [NOM DU PROPRIÉTAIRE].

[Présentation]
Bonjour [NOM], je m'appelle [VOTRE NOM], je suis courtier immobilier en Suisse romande. Je prends contact avec vous de manière proactive concernant votre propriété à [ADRESSE].

[Accroche — sans être intrusif]
Je travaille dans votre secteur depuis plusieurs années et j'accompagne régulièrement des propriétaires qui réfléchissent à valoriser leur patrimoine immobilier, que ce soit pour préparer une retraite, un projet familial ou simplement optimiser leur capital.

[Question ouverte non-intrusive]
Je ne sais pas si c'est quelque chose qui vous concerne aujourd'hui, mais est-ce que vous avez déjà réfléchi à ce que vous souhaiteriez faire de votre bien à terme ?

[Si intéressé ou curieux]
Je pourrais vous proposer une estimation gratuite et confidentielle de votre bien — cela vous donnerait déjà une idée précise de sa valeur actuelle sur le marché. Sans aucun engagement de votre part.

[Clôture]
Est-ce que vous seriez ouvert à qu'on en discute quelques minutes en personne ?`
  },
  email: {
    FSBO: `Objet : Votre bien à [ADRESSE] — Acheteurs qualifiés disponibles

Madame, Monsieur [NOM],

J'ai pris connaissance de votre annonce pour la vente de votre [TYPE DE BIEN] situé à [ADRESSE], et je me permets de vous contacter directement.

Je suis courtier immobilier diplômé, actif en Suisse romande depuis [X] ans. J'ai actuellement plusieurs clients acquéreurs sérieux et financièrement qualifiés qui recherchent exactement ce type de bien dans votre secteur.

Ce que je vous propose :
• Une mise en relation directe et rapide avec des acheteurs ciblés
• Une estimation comparative gratuite de votre bien
• Un accompagnement complet jusqu'à la signature chez le notaire

La vente en direct peut être avantageuse, mais elle comporte aussi des risques juridiques et des complexités que nous pouvons vous éviter.

Je serais ravi de vous rencontrer pour un entretien sans engagement, à votre convenance.

Cordialement,
[VOTRE NOM]
Courtier diplômé | [AGENCE]
[TÉLÉPHONE] | [EMAIL]`,

    heritage: `Objet : Succession immobilière — [ADRESSE] — Notre accompagnement

Madame, Monsieur,

Dans le cadre de la succession concernant le bien situé à [ADRESSE], je me permets de vous adresser ce courrier.

La gestion d'un bien immobilier en succession est souvent source de complexité administrative, fiscale et relationnelle, surtout lorsque plusieurs héritiers sont impliqués.

Notre cabinet accompagne régulièrement des familles dans ces situations délicates, en assurant :
• Une estimation précise et documentée du bien
• La coordination avec l'étude notariale
• La commercialisation discrète ou publique selon vos souhaits
• La négociation et la sécurisation de la transaction

Nous travaillons en étroite collaboration avec plusieurs études notariales romandes et pouvons intervenir à n'importe quel stade de la procédure.

Je reste à votre disposition pour tout renseignement.

Respectueusement,
[VOTRE NOM]
[AGENCE] | Courtier diplômé SIC`
  },
  courrier: {
    FSBO: `[VOTRE NOM & AGENCE]
[ADRESSE AGENCE]
[NPA VILLE]

[DATE]

[NOM PROPRIÉTAIRE]
[ADRESSE DU BIEN]
[NPA VILLE]

Madame, Monsieur [NOM],

Objet : Votre bien immobilier situé à [ADRESSE]

Permettez-moi de me présenter : je suis [VOTRE NOM], courtier immobilier diplômé, membre de [ASSOCIATION], actif en Suisse romande depuis [X] années.

C'est avec une attention particulière que je suis le marché immobilier de votre secteur, et c'est à ce titre que je me permets de vous adresser ce courrier personnalisé.

Votre bien présente des caractéristiques qui correspondent précisément aux critères de plusieurs de mes mandants acquéreurs actuellement en recherche active dans votre commune.

Je serais honoré de pouvoir vous rencontrer afin de :
— Vous présenter une estimation précise et documentée de la valeur vénale de votre bien
— Vous expliquer notre méthode de commercialisation et notre réseau d'acheteurs qualifiés
— Répondre à toutes vos questions, sans engagement de votre part

Cette rencontre, d'une durée de 20 à 30 minutes, pourrait avoir lieu à votre domicile ou dans nos locaux, selon votre préférence.

Je me permettrai de vous contacter prochainement par téléphone afin de convenir d'un rendez-vous. Vous pouvez également me joindre directement au [TÉLÉPHONE] ou par email à [EMAIL].

Dans l'attente du plaisir de faire votre connaissance, je vous adresse, Madame, Monsieur, mes salutations les plus distinguées.

[VOTRE NOM]
Courtier diplômé
[SIGNATURE & TAMPON]`,
  },
  linkedin: {
    FSBO: `Bonjour [PRÉNOM],

J'ai vu que vous vendez votre bien à [LOCALITÉ] — je travaille justement avec plusieurs acheteurs qualifiés dans ce secteur en ce moment.

Je suis courtier immobilier en Suisse romande et je me spécialise dans la mise en relation directe propriétaire-acheteur.

Seriez-vous ouvert à un échange rapide de 15 minutes pour voir si je peux vous aider à conclure plus rapidement ?

Bien à vous,
[VOTRE NOM]`,
  }
};

export default function App() {
  const [tab, setTab] = useState("scanner");
  const [annonces, setAnnonces] = useState(SOURCES_ANNONCES);
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanSource, setScanSource] = useState("");
  const [filterCanton, setFilterCanton] = useState("Tous");
  const [filterSource, setFilterSource] = useState("Toutes");
  const [filterType, setFilterType] = useState("Tous");
  const [selectedAnnonce, setSelectedAnnonce] = useState(null);
  const [scriptType, setScriptType] = useState("telephone");
  const [scriptProfil, setScriptProfil] = useState("FSBO");
  const [scriptContent, setScriptContent] = useState("");
  const [copied, setCopied] = useState(false);
  const [animIn, setAnimIn] = useState(true);
  const [newCount, setNewCount] = useState(0);

  const scoreColor = (s) => s >= 90 ? "#34d399" : s >= 80 ? "#fbbf24" : "#60a5fa";

  const startScan = async () => {
    setScanning(true);
    setScanProgress(0);
    const sources = ["Homegate.ch", "ImmoScout24.ch", "Anibis.ch", "Ricardo.ch", "Registre foncier VD", "Registre foncier GE", "Registre foncier FR"];
    for (let i = 0; i < sources.length; i++) {
      setScanSource(sources[i]);
      await new Promise(r => setTimeout(r, 600));
      setScanProgress(Math.round(((i + 1) / sources.length) * 100));
    }
    setNewCount(3);
    setScanning(false);
    setScanSource("Scan terminé ✓");
  };

  const filtered = annonces.filter(a => {
    const mc = filterCanton === "Tous" || a.canton === filterCanton;
    const ms = filterSource === "Toutes" || a.source === filterSource;
    const mt = filterType === "Tous" || (filterType === "FSBO" && a.fsbo) || (filterType === "Héritage/Succession" && a.heritage) || (filterType === "Proprio longue durée" && !a.fsbo && !a.heritage);
    return mc && ms && mt;
  });

  const generateScript = () => {
    const s = SCRIPTS[scriptType];
    if (!s) return;
    const key = scriptProfil === "heritage" ? "heritage" : scriptProfil === "longue_duree" ? "longue_duree" : "FSBO";
    const content = s[key] || s["FSBO"] || Object.values(s)[0];
    if (selectedAnnonce) {
      setScriptContent(content
        .replace(/\[ADRESSE\]/g, selectedAnnonce.adresse)
        .replace(/\[NOM DU PROPRIÉTAIRE\]/g, selectedAnnonce.contact || "[NOM]")
        .replace(/\[NOM\]/g, selectedAnnonce.contact || "[NOM]")
        .replace(/\[SOURCE\]/g, selectedAnnonce.source)
        .replace(/\[TYPE DE BIEN\]/g, selectedAnnonce.titre.split("—")[0].trim())
        .replace(/\[LOCALITÉ\]/g, selectedAnnonce.adresse.split(",")[1]?.trim() || selectedAnnonce.canton)
      );
    } else {
      setScriptContent(content);
    }
  };

  useEffect(() => { generateScript(); }, [scriptType, scriptProfil, selectedAnnonce]);

  const copyScript = () => {
    navigator.clipboard.writeText(scriptContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const changeTab = (t) => { setAnimIn(false); setTimeout(() => { setTab(t); setAnimIn(true); }, 80); };

  return (
    <div style={{ fontFamily: "'Sora', sans-serif", background: "#070b12", minHeight: "100vh", color: "#e2e8f0" }}>
      <link href="https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&family=Cormorant+Garamond:wght@600;700&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={{ background: "#0a0f1a", borderBottom: "1px solid #141e2e", padding: "0 32px", display: "flex", alignItems: "center", gap: 0, height: 58, position: "sticky", top: 0, zIndex: 100 }}>
        <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 22, color: "#f8fafc", marginRight: 40, letterSpacing: "0.5px" }}>
          <span style={{ color: "#3b82f6" }}>■</span> ProspectRadar
        </div>
        {[
          { id: "scanner", label: "Scanner", icon: "⬡" },
          { id: "annonces", label: "Annonces", icon: "◈", badge: newCount },
          { id: "contact", label: "Outils de contact", icon: "◎" },
          { id: "workflow", label: "Workflow", icon: "◆" },
        ].map(item => (
          <button key={item.id} onClick={() => changeTab(item.id)}
            style={{ height: "100%", padding: "0 20px", border: "none", background: "none", cursor: "pointer", color: tab === item.id ? "#60a5fa" : "#475569", fontSize: 13, fontWeight: tab === item.id ? 600 : 400, borderBottom: tab === item.id ? "2px solid #3b82f6" : "2px solid transparent", display: "flex", alignItems: "center", gap: 7, transition: "all 0.2s", position: "relative" }}>
            <span>{item.icon}</span> {item.label}
            {item.badge > 0 && <span style={{ background: "#ef4444", color: "white", borderRadius: 999, fontSize: 10, fontWeight: 700, padding: "1px 6px", marginLeft: 2 }}>{item.badge}</span>}
          </button>
        ))}
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: scanning ? "#fbbf24" : "#34d399", boxShadow: `0 0 8px ${scanning ? "#fbbf24" : "#34d399"}` }} />
          <span style={{ fontSize: 12, color: "#475569" }}>{scanning ? "Scan en cours..." : "Système actif"}</span>
        </div>
      </div>

      <div style={{ padding: "32px", opacity: animIn ? 1 : 0, transform: animIn ? "none" : "translateY(10px)", transition: "all 0.3s ease" }}>

        {/* ── SCANNER ── */}
        {tab === "scanner" && (
          <div>
            <div style={{ marginBottom: 32 }}>
              <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 38, color: "#f8fafc", margin: 0, fontWeight: 700 }}>Scanner de prospects</h1>
              <p style={{ color: "#475569", marginTop: 6, fontSize: 14 }}>Détection automatique sur 7 sources · Suisse Romande</p>
            </div>

            {/* Sources grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 28 }}>
              {[
                { name: "Homegate.ch", type: "Annonces immo", count: 2847, new: 12, color: "#3b82f6", icon: "H" },
                { name: "ImmoScout24.ch", type: "Annonces immo", count: 3120, new: 8, color: "#8b5cf6", icon: "IS" },
                { name: "Anibis.ch", type: "Petites annonces", count: 456, new: 3, color: "#f97316", icon: "A" },
                { name: "Ricardo.ch", type: "Marketplace", count: 234, new: 1, color: "#ec4899", icon: "R" },
                { name: "Reg. foncier VD", type: "Données officielles", count: 18420, new: 5, color: "#34d399", icon: "RF" },
                { name: "Reg. foncier GE", type: "Données officielles", count: 12340, new: 3, color: "#34d399", icon: "RF" },
                { name: "Reg. foncier FR", type: "Données officielles", count: 8900, new: 2, color: "#34d399", icon: "RF" },
                { name: "LinkedIn", type: "Réseau pro", count: 890, new: 4, color: "#0ea5e9", icon: "Li" },
              ].map((src, i) => (
                <div key={i} style={{ background: "#0d1520", border: "1px solid #141e2e", borderRadius: 12, padding: "18px 20px", position: "relative", overflow: "hidden" }}>
                  <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: src.color, opacity: 0.7 }} />
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 8, background: `${src.color}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: src.color }}>{src.icon}</div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>{src.name}</div>
                      <div style={{ fontSize: 11, color: "#475569" }}>{src.type}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <div>
                      <div style={{ fontSize: 11, color: "#475569" }}>Entrées</div>
                      <div style={{ fontSize: 18, fontWeight: 700, color: "#94a3b8" }}>{src.count.toLocaleString("fr-CH")}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 11, color: "#475569" }}>Nouveaux</div>
                      <div style={{ fontSize: 18, fontWeight: 700, color: src.color }}>+{src.new}</div>
                    </div>
                  </div>
                  {scanning && scanSource === src.name && (
                    <div style={{ position: "absolute", inset: 0, background: `${src.color}11`, display: "flex", alignItems: "center", justifyContent: "center", borderRadius: 12 }}>
                      <div style={{ fontSize: 12, color: src.color, fontWeight: 600, animation: "pulse 1s infinite" }}>⬡ Scan...</div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Bouton scan */}
            <div style={{ background: "#0d1520", border: "1px solid #141e2e", borderRadius: 16, padding: 32, textAlign: "center" }}>
              {scanning ? (
                <div>
                  <div style={{ fontSize: 14, color: "#60a5fa", marginBottom: 16, fontWeight: 500 }}>
                    ⬡ Analyse en cours : <strong>{scanSource}</strong>
                  </div>
                  <div style={{ background: "#141e2e", borderRadius: 999, height: 8, overflow: "hidden", maxWidth: 400, margin: "0 auto 12px" }}>
                    <div style={{ width: `${scanProgress}%`, height: "100%", background: "linear-gradient(90deg, #3b82f6, #8b5cf6)", borderRadius: 999, transition: "width 0.5s ease" }} />
                  </div>
                  <div style={{ fontSize: 13, color: "#475569" }}>{scanProgress}% complété</div>
                </div>
              ) : (
                <div>
                  <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 24, color: "#f8fafc", marginBottom: 8 }}>Lancer un scan complet</div>
                  <div style={{ fontSize: 13, color: "#475569", marginBottom: 24 }}>Analyse simultanée de toutes les sources · Détection FSBO, héritages, propriétaires longue durée</div>
                  <button onClick={startScan} style={{ background: "linear-gradient(135deg, #1d4ed8, #7c3aed)", color: "white", border: "none", borderRadius: 12, padding: "14px 40px", fontSize: 15, fontWeight: 600, cursor: "pointer", letterSpacing: "0.3px" }}>
                    ⬡ Lancer le scan maintenant
                  </button>
                  {newCount > 0 && <div style={{ marginTop: 16, fontSize: 13, color: "#34d399" }}>✓ Dernier scan : {newCount} nouveaux prospects détectés</div>}
                </div>
              )}
            </div>

            {/* Critères de détection */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginTop: 20 }}>
              {[
                { titre: "🏠 FSBO — Vente directe", desc: "Annonces sans mention d'agence, email/tel direct du propriétaire, mots-clés : 'particulier', 'sans intermédiaire', 'vente directe'", score: "Score 80-95" },
                { titre: "⚖️ Succession / Héritage", desc: "Mots-clés : 'succession', 'héritiers', 'notaire', 'suite décès'. Contact via études notariales partenaires.", score: "Score 85-95" },
                { titre: "📅 Proprio longue durée", desc: "Registre foncier : propriétés depuis >10 ans. Croisement données démographiques (retraite probable).", score: "Score 70-85" },
              ].map((c, i) => (
                <div key={i} style={{ background: "#0d1520", border: "1px solid #141e2e", borderRadius: 12, padding: "18px 20px" }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#e2e8f0", marginBottom: 8 }}>{c.titre}</div>
                  <div style={{ fontSize: 12, color: "#475569", lineHeight: 1.6, marginBottom: 10 }}>{c.desc}</div>
                  <span style={{ fontSize: 11, background: "#1e3a5f", color: "#60a5fa", padding: "3px 10px", borderRadius: 20 }}>{c.score}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── ANNONCES ── */}
        {tab === "annonces" && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 28 }}>
              <div>
                <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 38, color: "#f8fafc", margin: 0 }}>Prospects détectés</h1>
                <p style={{ color: "#475569", marginTop: 6, fontSize: 14 }}>{filtered.length} opportunités · triées par score de priorité</p>
              </div>
            </div>

            {/* Filtres */}
            <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
              <div style={{ display: "flex", gap: 6 }}>
                {CANTONS_SR.map(c => (
                  <button key={c} onClick={() => setFilterCanton(c)} style={{ padding: "7px 14px", borderRadius: 8, border: `1px solid ${filterCanton === c ? "#3b82f6" : "#141e2e"}`, background: filterCanton === c ? "#1e3a5f" : "#0d1520", color: filterCanton === c ? "#60a5fa" : "#475569", fontSize: 12, cursor: "pointer", fontWeight: 500 }}>{c}</button>
                ))}
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                {["Tous", "FSBO", "Héritage/Succession", "Proprio longue durée"].map(t => (
                  <button key={t} onClick={() => setFilterType(t)} style={{ padding: "7px 14px", borderRadius: 8, border: `1px solid ${filterType === t ? "#8b5cf6" : "#141e2e"}`, background: filterType === t ? "#2d1b69" : "#0d1520", color: filterType === t ? "#a78bfa" : "#475569", fontSize: 12, cursor: "pointer", fontWeight: 500 }}>{t}</button>
                ))}
              </div>
            </div>

            {/* Liste annonces */}
            <div style={{ display: "grid", gap: 12 }}>
              {filtered.sort((a, b) => b.score - a.score).map(ann => (
                <div key={ann.id} onClick={() => setSelectedAnnonce(selectedAnnonce?.id === ann.id ? null : ann)}
                  style={{ background: "#0d1520", border: `1px solid ${selectedAnnonce?.id === ann.id ? "#3b82f6" : "#141e2e"}`, borderRadius: 14, padding: "20px 24px", cursor: "pointer", transition: "all 0.2s" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 16 }}>
                    {/* Score */}
                    <div style={{ width: 52, height: 52, borderRadius: 12, background: `${scoreColor(ann.score)}22`, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", flexShrink: 0, border: `1px solid ${scoreColor(ann.score)}44` }}>
                      <div style={{ fontSize: 18, fontWeight: 700, color: scoreColor(ann.score), lineHeight: 1 }}>{ann.score}</div>
                      <div style={{ fontSize: 9, color: scoreColor(ann.score), opacity: 0.7 }}>SCORE</div>
                    </div>

                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                        <span style={{ fontSize: 15, fontWeight: 600, color: "#f1f5f9" }}>{ann.titre}</span>
                        {ann.fsbo && <span style={{ background: "#1e3a5f", color: "#60a5fa", fontSize: 10, padding: "2px 8px", borderRadius: 20, fontWeight: 700 }}>FSBO</span>}
                        {ann.heritage && <span style={{ background: "#2d1b69", color: "#a78bfa", fontSize: 10, padding: "2px 8px", borderRadius: 20, fontWeight: 700 }}>SUCCESSION</span>}
                        {ann.duree_proprio > 20 && !ann.fsbo && !ann.heritage && <span style={{ background: "#1c2e1c", color: "#34d399", fontSize: 10, padding: "2px 8px", borderRadius: 20, fontWeight: 700 }}>{ann.duree_proprio} ANS</span>}
                      </div>
                      <div style={{ fontSize: 13, color: "#475569", marginBottom: 8 }}>📍 {ann.adresse}</div>
                      <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
                        <span style={{ fontSize: 13, color: "#94a3b8" }}>🏛 {ann.source}</span>
                        {ann.prix && <span style={{ fontSize: 13, color: "#34d399", fontWeight: 600 }}>{formatChf(ann.prix)}</span>}
                        {ann.surface && <span style={{ fontSize: 13, color: "#64748b" }}>{ann.surface} m²</span>}
                        <span style={{ fontSize: 12, color: "#475569" }}>📅 {ann.annonce_date}</span>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
                      {ann.telephone && (
                        <div style={{ background: "#1e3a5f", border: "1px solid #2d4a6e", borderRadius: 8, padding: "6px 12px", fontSize: 12, color: "#60a5fa", fontWeight: 500 }}>📞 {ann.telephone}</div>
                      )}
                      {ann.email && (
                        <div style={{ background: "#1c2e1c", border: "1px solid #2a3e2a", borderRadius: 8, padding: "6px 12px", fontSize: 12, color: "#34d399" }}>✉ Email</div>
                      )}
                      {!ann.telephone && !ann.email && (
                        <div style={{ background: "#1e1e1e", border: "1px solid #2a2a2a", borderRadius: 8, padding: "6px 12px", fontSize: 12, color: "#475569" }}>Courrier requis</div>
                      )}
                    </div>
                  </div>

                  {/* Détail expandé */}
                  {selectedAnnonce?.id === ann.id && (
                    <div style={{ marginTop: 20, paddingTop: 20, borderTop: "1px solid #141e2e" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                        <div style={{ background: "#070b12", borderRadius: 10, padding: 16 }}>
                          <div style={{ fontSize: 11, color: "#475569", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>Description détectée</div>
                          <div style={{ fontSize: 13, color: "#94a3b8", lineHeight: 1.6 }}>{ann.description}</div>
                        </div>
                        <div style={{ background: "#070b12", borderRadius: 10, padding: 16 }}>
                          <div style={{ fontSize: 11, color: "#475569", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 }}>Contact identifié</div>
                          <div style={{ fontSize: 14, fontWeight: 600, color: "#e2e8f0", marginBottom: 4 }}>{ann.contact || "Non identifié"}</div>
                          {ann.telephone && <div style={{ fontSize: 13, color: "#60a5fa" }}>📞 {ann.telephone}</div>}
                          {ann.email && <div style={{ fontSize: 13, color: "#34d399" }}>✉ {ann.email}</div>}
                          <div style={{ marginTop: 8, fontSize: 12, color: "#475569" }}>Propriétaire depuis : <strong style={{ color: "#94a3b8" }}>{ann.duree_proprio} ans</strong></div>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 10 }}>
                        <button onClick={(e) => { e.stopPropagation(); setTab("contact"); }} style={{ background: "linear-gradient(135deg, #1d4ed8, #7c3aed)", color: "white", border: "none", borderRadius: 10, padding: "10px 20px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                          ◎ Générer script de contact
                        </button>
                        <button style={{ background: "#141e2e", color: "#60a5fa", border: "1px solid #1e3a5f", borderRadius: 10, padding: "10px 20px", fontSize: 13, cursor: "pointer" }}>
                          + Ajouter au CRM
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── CONTACT ── */}
        {tab === "contact" && (
          <div>
            <div style={{ marginBottom: 28 }}>
              <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 38, color: "#f8fafc", margin: 0 }}>Outils de contact</h1>
              <p style={{ color: "#475569", marginTop: 6, fontSize: 14 }}>Scripts personnalisés · 4 canaux de démarchage</p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 20 }}>
              {/* Panneau gauche */}
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {/* Canal */}
                <div style={{ background: "#0d1520", border: "1px solid #141e2e", borderRadius: 14, padding: 20 }}>
                  <div style={{ fontSize: 11, color: "#475569", textTransform: "uppercase", letterSpacing: 1, marginBottom: 14 }}>Canal de contact</div>
                  {[
                    { id: "telephone", label: "Script téléphonique", icon: "📞" },
                    { id: "email", label: "Email automatique", icon: "✉" },
                    { id: "courrier", label: "Courrier postal", icon: "📮" },
                    { id: "linkedin", label: "Message LinkedIn", icon: "💼" },
                  ].map(c => (
                    <button key={c.id} onClick={() => setScriptType(c.id)}
                      style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10, border: `1px solid ${scriptType === c.id ? "#3b82f6" : "transparent"}`, background: scriptType === c.id ? "#1e3a5f" : "transparent", color: scriptType === c.id ? "#60a5fa" : "#64748b", fontSize: 13, fontWeight: 500, cursor: "pointer", marginBottom: 4, textAlign: "left" }}>
                      <span>{c.icon}</span> {c.label}
                    </button>
                  ))}
                </div>

                {/* Profil prospect */}
                <div style={{ background: "#0d1520", border: "1px solid #141e2e", borderRadius: 14, padding: 20 }}>
                  <div style={{ fontSize: 11, color: "#475569", textTransform: "uppercase", letterSpacing: 1, marginBottom: 14 }}>Profil du prospect</div>
                  {[
                    { id: "FSBO", label: "FSBO — Vend seul", icon: "🏠" },
                    { id: "heritage", label: "Succession / Héritage", icon: "⚖️" },
                    { id: "longue_duree", label: "Proprio longue durée", icon: "📅" },
                  ].map(p => (
                    <button key={p.id} onClick={() => setScriptProfil(p.id)}
                      style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10, border: `1px solid ${scriptProfil === p.id ? "#8b5cf6" : "transparent"}`, background: scriptProfil === p.id ? "#2d1b69" : "transparent", color: scriptProfil === p.id ? "#a78bfa" : "#64748b", fontSize: 13, fontWeight: 500, cursor: "pointer", marginBottom: 4, textAlign: "left" }}>
                      <span>{p.icon}</span> {p.label}
                    </button>
                  ))}
                </div>

                {/* Prospect sélectionné */}
                {selectedAnnonce && (
                  <div style={{ background: "#0d1520", border: "1px solid #34d399", borderRadius: 14, padding: 16 }}>
                    <div style={{ fontSize: 11, color: "#34d399", textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>Prospect lié</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>{selectedAnnonce.contact}</div>
                    <div style={{ fontSize: 12, color: "#475569", marginTop: 4 }}>{selectedAnnonce.adresse}</div>
                    <button onClick={() => setSelectedAnnonce(null)} style={{ marginTop: 10, fontSize: 11, color: "#475569", background: "none", border: "none", cursor: "pointer" }}>✕ Dissocier</button>
                  </div>
                )}
              </div>

              {/* Script */}
              <div style={{ background: "#0d1520", border: "1px solid #141e2e", borderRadius: 14, padding: 24, display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 600, color: "#e2e8f0" }}>
                      {scriptType === "telephone" ? "📞 Script téléphonique" : scriptType === "email" ? "✉ Template email" : scriptType === "courrier" ? "📮 Modèle courrier" : "💼 Message LinkedIn"}
                    </div>
                    <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>
                      Profil : {scriptProfil === "FSBO" ? "FSBO" : scriptProfil === "heritage" ? "Succession" : "Propriétaire longue durée"}
                    </div>
                  </div>
                  <button onClick={copyScript} style={{ background: copied ? "#1c2e1c" : "#141e2e", border: `1px solid ${copied ? "#34d399" : "#1e2631"}`, borderRadius: 10, padding: "8px 18px", color: copied ? "#34d399" : "#64748b", fontSize: 13, cursor: "pointer", fontWeight: 500, transition: "all 0.2s" }}>
                    {copied ? "✓ Copié !" : "⎘ Copier"}
                  </button>
                </div>
                <textarea value={scriptContent} onChange={e => setScriptContent(e.target.value)}
                  style={{ flex: 1, minHeight: 480, background: "#070b12", border: "1px solid #141e2e", borderRadius: 12, padding: "18px", color: "#94a3b8", fontSize: 13, lineHeight: 1.8, outline: "none", resize: "none", fontFamily: "'Sora', sans-serif" }} />
                <div style={{ marginTop: 14, display: "flex", gap: 10 }}>
                  <button style={{ flex: 1, background: "linear-gradient(135deg, #1d4ed8, #7c3aed)", color: "white", border: "none", borderRadius: 10, padding: "11px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                    ◎ Personnaliser avec l'IA
                  </button>
                  <button style={{ padding: "11px 20px", background: "#141e2e", border: "1px solid #1e2631", borderRadius: 10, color: "#64748b", fontSize: 13, cursor: "pointer" }}>
                    🖨 Imprimer
                  </button>
                </div>
              </div>
            </div>

            {/* Conseils */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginTop: 20 }}>
              {[
                { icon: "📞", titre: "Appel à froid", conseil: "Appelez entre 10h-12h ou 17h-19h. Évitez lundi matin et vendredi après-midi. Taux de réponse : 18-25%." },
                { icon: "✉", titre: "Email personnalisé", conseil: "Mentionnez toujours l'adresse exacte du bien. Objet avec localité = +40% d'ouverture." },
                { icon: "📮", titre: "Courrier postal", conseil: "En Suisse, le courrier manuscrit a un taux de lecture de 80%+. Papier premium recommandé." },
                { icon: "💼", titre: "LinkedIn", conseil: "Connectez-vous d'abord, attendez 3-5 jours, puis envoyez le message. Taux de réponse : 30-40%." },
              ].map((c, i) => (
                <div key={i} style={{ background: "#0d1520", border: "1px solid #141e2e", borderRadius: 12, padding: "16px 18px" }}>
                  <div style={{ fontSize: 20, marginBottom: 8 }}>{c.icon}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 6 }}>{c.titre}</div>
                  <div style={{ fontSize: 12, color: "#475569", lineHeight: 1.6 }}>{c.conseil}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── WORKFLOW ── */}
        {tab === "workflow" && (
          <div>
            <div style={{ marginBottom: 28 }}>
              <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 38, color: "#f8fafc", margin: 0 }}>Workflow de prospection</h1>
              <p style={{ color: "#475569", marginTop: 6, fontSize: 14 }}>Processus complet FSBO → Mandat signé</p>
            </div>

            {/* Étapes workflow */}
            <div style={{ position: "relative", marginBottom: 32 }}>
              <div style={{ position: "absolute", left: 28, top: 40, bottom: 40, width: 2, background: "linear-gradient(180deg, #3b82f6, #8b5cf6, #34d399)", borderRadius: 999 }} />
              {[
                { num: 1, titre: "Détection automatique", desc: "Le scanner analyse toutes les sources (Homegate, ImmoScout24, Anibis, Ricardo, Registres fonciers) et détecte les opportunités FSBO, successions et propriétaires longue durée.", duree: "Quotidien · automatique", color: "#3b82f6", actions: ["Lancer scan", "Filtrer par canton", "Trier par score"] },
                { num: 2, titre: "Qualification & priorisation", desc: "Chaque prospect reçoit un score (0-100) basé sur : durée de propriété, type de vente, urgence détectée, valeur estimée du bien, disponibilité des coordonnées.", duree: "< 5 minutes", color: "#8b5cf6", actions: ["Score > 85 = contact immédiat", "Score 70-85 = file d'attente", "Score < 70 = surveillance"] },
                { num: 3, titre: "Premier contact (J0)", desc: "Sélectionner le canal optimal selon les coordonnées disponibles. Téléphone si numéro disponible. Email + courrier simultanés sinon. LinkedIn pour les profils identifiés.", duree: "Même jour que la détection", color: "#a78bfa", actions: ["Utiliser le script adapté au profil", "Personnaliser avec le bien exact", "Envoyer courrier sous 24h"] },
                { num: 4, titre: "Relance (J3 et J7)", desc: "Si pas de réponse au 1er contact, relancer avec un angle différent. J3 : email de suivi. J7 : appel téléphonique avec nouvelle accroche. Ne jamais relancer plus de 3x.", duree: "J+3 et J+7", color: "#60a5fa", actions: ["Email de relance J+3", "Appel de relance J+7", "Archiver si toujours sans réponse"] },
                { num: 5, titre: "Rendez-vous & estimation", desc: "Objectif : obtenir un RDV sur place pour présenter une estimation gratuite. Préparer une analyse comparative de marché (ACM) avec les transactions récentes du secteur.", duree: "Dans les 2 semaines", color: "#34d399", actions: ["Préparer ACM locale", "Préparer book de présentation", "Apporter exemples de mandats récents"] },
                { num: 6, titre: "Signature du mandat", desc: "Proposer mandat exclusif 3 mois. Expliquer les avantages vs vente directe : réseau, sécurité juridique, prix de vente souvent supérieur. Utiliser les objections fréquentes préparées.", duree: "Lors du RDV ou J+2", color: "#fbbf24", actions: ["Mandat exclusif 3 mois recommandé", "Commission 2.5-3% selon bien", "Clause de renouvellement automatique"] },
              ].map((step, i) => (
                <div key={i} style={{ display: "flex", gap: 24, marginBottom: 24, position: "relative" }}>
                  <div style={{ width: 56, height: 56, borderRadius: "50%", background: `${step.color}22`, border: `2px solid ${step.color}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: 700, color: step.color, flexShrink: 0, zIndex: 1 }}>{step.num}</div>
                  <div style={{ flex: 1, background: "#0d1520", border: "1px solid #141e2e", borderRadius: 14, padding: "20px 24px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                      <div style={{ fontSize: 16, fontWeight: 700, color: "#f1f5f9" }}>{step.titre}</div>
                      <span style={{ background: `${step.color}22`, color: step.color, fontSize: 11, padding: "3px 12px", borderRadius: 20, fontWeight: 500, flexShrink: 0 }}>{step.duree}</span>
                    </div>
                    <div style={{ fontSize: 13, color: "#64748b", lineHeight: 1.7, marginBottom: 14 }}>{step.desc}</div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {step.actions.map((a, j) => (
                        <span key={j} style={{ background: "#141e2e", color: "#94a3b8", fontSize: 12, padding: "4px 12px", borderRadius: 8 }}>→ {a}</span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Stats de conversion */}
            <div style={{ background: "#0d1520", border: "1px solid #141e2e", borderRadius: 14, padding: 24 }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: "#e2e8f0", marginBottom: 20 }}>Taux de conversion attendus — Marché suisse romand</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12 }}>
                {[
                  { label: "Détectés", val: "100", unit: "prospects", color: "#475569" },
                  { label: "Contactés", val: "65", unit: "répondent", color: "#60a5fa" },
                  { label: "RDV obtenus", val: "20", unit: "rendez-vous", color: "#a78bfa" },
                  { label: "Estimations", val: "12", unit: "réalisées", color: "#fbbf24" },
                  { label: "Mandats signés", val: "4-6", unit: "mandats", color: "#34d399" },
                ].map((s, i) => (
                  <div key={i} style={{ textAlign: "center", background: "#070b12", borderRadius: 12, padding: "18px 14px" }}>
                    <div style={{ fontSize: 28, fontWeight: 700, color: s.color }}>{s.val}</div>
                    <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 4 }}>{s.label}</div>
                    <div style={{ fontSize: 11, color: "#475569" }}>{s.unit}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
