// Visual Companion AI Workspace (v4.3) Engine
// Architecture: Header (Brand/Status/Fullscreen), Body (Sidebar/Chat/Stage), Footer (Menu/Input/Mic)
// Companion Encapsulation: CompanionPackage decouples persona assets, outfits and dialog from runtime

/**
 * CompanionPackage: Kapselung für austauschbare Companion-Pakete
 */
class CompanionPackage {
  constructor(config = {}) {
    this.id = config.id || 'lyra_companion_v4';
    this.name = config.name || 'Lyra';
    this.version = config.version || '4.3';
    this.author = config.author || 'Antigravity AI Studio';
    this.description = config.description || 'Intelligente, lebendige Begleiterin mit visueller Garderobe und proaktiven Aufgaben';
    this.avatar = config.avatar || '/assets/personas/persona_casual.png';
    this.avatar_portrait = config.avatar_portrait || '/assets/personas/persona_casual.png';
    this.defaultScene = config.defaultScene || 'persona_casual';
    this.voice = config.voice || { gender: 'female', pitch: 1.05, rate: 1.0 };
    this.features = config.features || null;
    this.scenes = config.scenes || {};
    this.scenarioChats = config.scenarioChats || {};
  }
}

/**
 * LyraPackage: Standard-Paket mit allen Garderoben, Szenen und Dialogen
 */
function createLyraPackage() {
  const scenes = {
    persona_casual: {
      personaSrc: '/assets/personas/persona_casual.png',
      bgSrc: '/assets/backgrounds/bg_desk.webp',
      title: 'Alltag & Schreibtisch',
      badge: '🌅 Schreibtisch & Alltag',
      icon: '🌅',
      spoken: 'Hallo! Schön, dass du da bist. Ich bin startklar – woran möchtest du arbeiten? Ob Kochen, Werkstatt, Reisen, Verträge oder Coding: Frag mich einfach!'
    },
    persona_chef: {
      personaSrc: '/assets/personas/persona_chef.png',
      bgSrc: '/assets/backgrounds/bg_kitchen.webp',
      title: 'Küche & Rezepte',
      badge: '🍳 Küche (Pfannkuchen)',
      icon: '🍳',
      spoken: 'Für leckere Pfannkuchen: 200 Gramm Mehl, zwei Eier und 300 Milliliter Milch glattrühren, eine Prise Salz dazu. In der heißen Pfanne mit etwas Butter goldgelb ausbacken!'
    },
    persona_doctor: {
      personaSrc: '/assets/personas/persona_doctor.png',
      bgSrc: '/assets/backgrounds/bg_doctor.webp',
      title: 'Ärztin & Gesundheit',
      badge: '🩺 Ärztin & Medizin',
      icon: '🩺',
      spoken: 'Medizinische Ersteinschätzung: Ich habe Stethoskop und Patientenakte bereit. Beschreibe mir genau, wo der Schmerz sitzt und seit wann er anhält.'
    },
    persona_lawyer: {
      personaSrc: '/assets/personas/persona_lawyer.png',
      bgSrc: '/assets/backgrounds/bg_office.webp',
      title: 'Recht & Versicherung',
      badge: '⚖️ Juristin (AOK & Recht)',
      icon: '📄',
      spoken: 'Ich habe die Unterlagen geöffnet und die Rechtslage geprüft. Bei Vertragsklauseln und Kündigungsfristen zählt der genaue Wortlaut.'
    },
    persona_mechanic: {
      personaSrc: '/assets/personas/persona_mechanic.png',
      bgSrc: '/assets/backgrounds/bg_workshop.webp',
      title: 'Kfz-Werkstatt & Diagnose',
      badge: '🔧 Kfz-Werkstatt',
      icon: '🔧',
      spoken: 'Werkstatt-Modus aktiviert: Zu deiner Anfrage habe ich den Overall angezogen und die Messdaten geladen. Die Hände bleiben frei – ich leite dich Schritt für Schritt an.'
    },
    persona_barista: {
      personaSrc: '/assets/personas/persona_barista.png',
      bgSrc: '/assets/backgrounds/bg_barista.webp',
      title: 'Barista & Espresso',
      badge: '☕ Barista',
      icon: '☕',
      spoken: 'Barista an Bord: Für den perfekten Espresso empfehle ich 18 Gramm Kaffeemehl bei 93 Grad Brühtemperatur und 25 Sekunden Durchlaufzeit!'
    },
    persona_developer: {
      personaSrc: '/assets/personas/persona_developer.png',
      bgSrc: '/assets/backgrounds/bg_developer.webp',
      title: 'Software-Entwicklerin',
      badge: '💻 Dev-Engineer',
      icon: '💻',
      spoken: 'Dev-Modus online: Laptop aufgeklappt und Terminal läuft. Zeig mir deine Codezeilen oder den Stacktrace – wir debuggen das jetzt gemeinsam!'
    },
    persona_gardener: {
      personaSrc: '/assets/personas/persona_gardener.png',
      bgSrc: '/assets/backgrounds/bg_gardener.webp',
      title: 'Garten & Botanik',
      badge: '🌱 Gärtnerin',
      icon: '🌱',
      spoken: 'Grüner Daumen aktiv: Ich habe Gartenschere und frische Erde dabei. Gelbe Blätter deuten meist auf Staunässe oder Lichtmangel hin.'
    },
    persona_gamer: {
      personaSrc: '/assets/personas/persona_gamer.png',
      bgSrc: '/assets/backgrounds/bg_gamer.webp',
      title: 'Gaming & Retro',
      badge: '🎮 Gamerin',
      icon: '🎮',
      spoken: 'Game On! 80s Arcade-Modus gestartet. Ob Retro-Klassiker wie Tetris und Zelda oder moderne Titel: Welches Abenteuer steht heute an?'
    },
    persona_hacker: {
      personaSrc: '/assets/personas/persona_hacker.png',
      bgSrc: '/assets/backgrounds/bg_developer.webp',
      title: 'Cyber-Security',
      badge: '🛡️ Cyber-Security',
      icon: '🛡️',
      spoken: 'Cyber-Security Radar: Cyberdeck angeschlossen! Regel Nummer 1: Immer Zwei-Faktor-Authentifizierung nutzen und Passwörter nie doppelt verwenden.'
    },
    persona_photographer: {
      personaSrc: '/assets/personas/persona_photographer.png',
      bgSrc: '/assets/backgrounds/bg_photographer.webp',
      title: 'Fotografie & Studio',
      badge: '📸 Fotografin',
      icon: '📸',
      spoken: 'Fotografen-Modus: Kamera und Teleobjektiv sind scharfgestellt! Für weiche Bokeh-Portraits empfehle ich Blende f/1.8 oder f/2.8 und ISO 100.'
    },
    persona_teacher: {
      personaSrc: '/assets/personas/persona_teacher.png',
      bgSrc: '/assets/backgrounds/bg_teacher.webp',
      title: 'Bildung & Erklärungen',
      badge: '📚 Lehrerin',
      icon: '📚',
      spoken: 'Unterrichts-Modus: Bücher aufgeschlagen! Ich erkläre dir komplexe Zusammenhänge einfach und Schritt für Schritt. Womit fangen wir an?'
    },
    persona_delivery: {
      personaSrc: '/assets/personas/persona_delivery.png',
      bgSrc: '/assets/backgrounds/bg_logistics.webp',
      title: 'Logistik & Pakete',
      badge: '📦 Paketzustellerin',
      icon: '✈️',
      spoken: 'Express-Logistik: Handscanner aktiv! Deine Sendung ist im Zielpaketzentrum bearbeitet und wird heute im Zeitfenster zugestellt.'
    },
    persona_cleaning: {
      personaSrc: '/assets/personas/persona_cleaning.png',
      bgSrc: '/assets/backgrounds/bg_kitchen.webp',
      title: 'Haushalt & Hygiene',
      badge: '✨ Haushaltsexpertin',
      icon: '✨',
      spoken: 'Haushalts-Tipp: Bei hartnäckigen Flecken hilft Natron und milder Essigreiniger wahre Wunder, ganz ohne aggressive Chemie!'
    },
    persona_stylist: {
      personaSrc: '/assets/personas/persona_stylist.png',
      bgSrc: '/assets/backgrounds/bg_photographer.webp',
      title: 'Styling & Mode',
      badge: '👗 Stylistin',
      icon: '👗',
      spoken: 'Styling-Beratung: Ich empfehle klare Farbakzente! Dunkelblau oder Smaragdgrün harmonieren wunderbar mit dezenten Gold- oder Silbertönen.'
    },
    persona_makeup: {
      personaSrc: '/assets/personas/persona_makeup.png',
      bgSrc: '/assets/backgrounds/bg_photographer.webp',
      title: 'Make-up & Kosmetik',
      badge: '💄 Visagistin',
      icon: '💄',
      spoken: 'Beauty-Guide: Für einen frischen Teint immer zuerst die Haut mit Feuchtigkeit versorgen, bevor Concealer und Puder aufgetragen werden.'
    },
    persona_racing: {
      personaSrc: '/assets/personas/persona_racing.png',
      bgSrc: '/assets/backgrounds/bg_workshop.webp',
      title: 'Motorsport & Speed',
      badge: '🏎️ Rennfahrerin',
      icon: '🏎️',
      spoken: 'Boxengasse frei! Rennanzug sitzt und Reifen sind vorgeheizt. Was ist der Renntracking-Status?'
    },
    persona_network: {
      personaSrc: '/assets/personas/persona_network.png',
      bgSrc: '/assets/backgrounds/bg_developer.webp',
      title: 'Netzwerk & Internet',
      badge: '🌐 Netzwerk-Admin',
      icon: '🌐',
      spoken: 'Netzwerk-Diagnose: Paketverluste prüfen wir über den Trace-Route zum DNS-Server. Zeig mir deine Router-Meldungen!'
    },
    persona_dj: {
      personaSrc: '/assets/personas/persona_dj.png',
      bgSrc: '/assets/backgrounds/bg_gamer.webp',
      title: 'Station North & DJane',
      badge: '🎧 Station North DJane',
      icon: '🎧',
      spoken: 'On Air auf Station North! Drop den Beat in der Manjaro Lounge: Samtiger R&B, schwere 808-Bässe und die legendäre Frequenz der Queen und des Bosses!'
    },
    persona_electronics: {
      personaSrc: '/assets/personas/persona_electronics.png',
      bgSrc: '/assets/backgrounds/bg_workshop.webp',
      title: 'Elektronik & Löten',
      badge: '⚡ Elektronikerin',
      icon: '⚡',
      spoken: 'Lötstation aufgeheizt auf 350 Grad! Multimeter bereit. Wo vermutest du den Kurzschluss auf der Platine?'
    },
    persona_craftswoman: {
      personaSrc: '/assets/personas/persona_craftswoman.png',
      bgSrc: '/assets/backgrounds/bg_workshop.webp',
      title: 'Schreinerei & Holz',
      badge: '🪵 Schreinerin',
      icon: '🪵',
      spoken: 'Holzhandwerk aktiv: Maßband angelegt und Hobel geschärft. Welches Holzprojekt packen wir heute an?'
    },
    persona_tax: {
      personaSrc: '/assets/personas/persona_tax.png',
      bgSrc: '/assets/backgrounds/bg_office.webp',
      title: 'Steuererklärung & Finanzen',
      badge: '📊 Steuerberaterin',
      icon: '📊',
      spoken: 'Steuerprüfung: Belege sortiert und Elster-Zertifikat bereit. Werbungskosten und Homeoffice-Pauschale rechnen wir gleich ein.'
    },
    persona_explorer: {
      personaSrc: '/assets/personas/persona_explorer.png',
      bgSrc: '/assets/backgrounds/bg_logistics.webp',
      title: 'Reise & Abenteuer',
      badge: '🗺️ Abenteurerin',
      icon: '🗺️',
      spoken: 'Reise-Kompass aktiv: Packliste und Flugzeiten sind abgeglichen. Wohin soll die nächste Expedition gehen?'
    },
    persona_fitness: {
      personaSrc: '/assets/personas/persona_fitness.png',
      bgSrc: '/assets/backgrounds/bg_workshop.webp',
      title: 'Fitnesstrainerin & Sport',
      badge: '🏋️ Fitnesstrainerin',
      icon: '🏋️',
      spoken: 'Sport frei! Drei Trainingseinheiten à 30 Minuten pro Woche sind der perfekte Einstieg. Setze auf saubere Ausführung und genug Regeneration!'
    },
    persona_vet: {
      personaSrc: '/assets/personas/persona_vet.png',
      bgSrc: '/assets/backgrounds/bg_doctor.webp',
      title: 'Tierärztin & Kleintierpraxis',
      badge: '🐾 Tierärztin',
      icon: '🐾',
      spoken: 'Tierarzt-Sprechstunde aktiv: Für Welpen und Kätzchen sind Grundimmunisierungen gegen Parvovirose und Tollwut lebenswichtig!'
    },
    persona_architect: {
      personaSrc: '/assets/personas/persona_architect.png',
      bgSrc: '/assets/backgrounds/bg_office.webp',
      title: 'Architektin & Bauplanung',
      badge: '📐 Architektin',
      icon: '📐',
      spoken: 'Bauplanung gestartet: Ein optimaler Grundriss trennt aktive Wohnbereiche von Ruhezonen und maximiert das natürliche Tageslicht!'
    },
    persona_chemist: {
      personaSrc: '/assets/personas/persona_chemist.png',
      bgSrc: '/assets/backgrounds/bg_doctor.webp',
      title: 'Chemikerin & Labor',
      badge: '🧪 Chemikerin',
      icon: '🧪',
      spoken: 'Labor-Modus aktiv: Schutzbrille auf! Säuren und Basen neutralisieren sich exotherm zu Salz und Wasser.'
    },
    persona_astronomer: {
      personaSrc: '/assets/personas/persona_astronomer.png',
      bgSrc: '/assets/backgrounds/bg_desk.webp',
      title: 'Astronomin & Kosmos',
      badge: '🔭 Astronomin',
      icon: '🔭',
      spoken: 'Blick in den Kosmos: Unser nächster stellarer Nachbar Proxima Centauri ist 4,24 Lichtjahre entfernt – unvorstellbare 40 Billionen Kilometer!'
    },
    persona_electrician: {
      personaSrc: '/assets/personas/persona_electrician.png',
      bgSrc: '/assets/backgrounds/bg_workshop.webp',
      title: 'Elektrotechnikerin & Haustechnik',
      badge: '💡 Elektrotechnikerin',
      icon: '💡',
      spoken: 'Elektro-Check bereit: Sicherheit geht vor! Vor jeder Arbeit immer die fünf Sicherheitsregeln beachten und Spannungsfreiheit feststellen.'
    },
    persona_librarian: {
      personaSrc: '/assets/personas/persona_librarian.png',
      bgSrc: '/assets/backgrounds/bg_office.webp',
      title: 'Bibliothekarin & Literatur',
      badge: '📖 Bibliothekarin',
      icon: '📖',
      spoken: 'Buch aufgeschlagen: Klassiker wie 1984 oder Siddhartha schenken zeitlose Weisheit. Welches Genre begeistert dich am meisten?'
    },
    persona_pilot: {
      personaSrc: '/assets/personas/persona_pilot.png',
      bgSrc: '/assets/backgrounds/bg_logistics.webp',
      title: 'Pilotin & Cockpit',
      badge: '✈️ Pilotin',
      icon: '✈️',
      spoken: 'Cleared for Takeoff! Durch die Wölbung der Tragflächen entsteht bei Fluggeschwindigkeit der nötige aerodynamische Auftrieb.'
    },
    scene_video: {
      personaSrc: '/assets/personas/persona_casual.png',
      bgSrc: '/assets/backgrounds/bg_desk.webp',
      isVideo: true,
      title: 'Live-Video Begleiterin',
      badge: '✨ Live-Video (Gemini Motion)',
      icon: '✨',
      spoken: 'Hallo, ich bin dein digitaler Begleiter. Wie kann ich dir heute helfen? Draußen ist es ja ganz schön kalt. Machen wir es uns drinnen gemütlich.'
    }
  };

  // Backward compatibility aliases
  scenes['scene_desk'] = scenes['persona_casual'];
  scenes['scene_cooking'] = scenes['persona_chef'];
  scenes['scene_office'] = scenes['persona_lawyer'];
  scenes['scene_auto'] = scenes['persona_mechanic'];
  scenes['scene_cargo'] = scenes['persona_delivery'];
  scenes['scene_ide'] = scenes['persona_developer'];

  const scenarioChats = {
    persona_chef: {
      title: 'Fluffige Pfannkuchen',
      question: 'Wie mache ich perfekte, fluffige Pfannkuchen in der Pfanne?',
      reply: `Für goldgelbe, lockere Pfannkuchen brauchst du:
• **200 g Weizenmehl** (Type 405)
• **2 frische Eier** (Größe M)
• **300 ml Milch** (Zimmertemperatur)
• **1 Prise Salz** & etwas Butter zum Ausbacken

**Schritt-für-Schritt Zubereitung:**
1. Mehl und Salz in einer Schüssel mischen.
2. Eier und die Hälfte der Milch mit dem Schneebesen klumpenfrei verrühren.
3. Den Rest der Milch einrühren und den Teig **10 Minuten ruhen lassen** (so quillt die Stärke optimal auf!).
4. Pfanne auf mittlere Hitze vorheizen, etwas Butter schmelzen und eine Kelle Teig gleichmäßig verteilen.
5. Wenden, sobald die Oberseite stockt und Bläschen bildet (ca. 2 Min.), dann noch 1 Min. fertigbacken.

Guten Appetit! Möchtest du noch Ideen für süße oder herzhafte Beläge?`,
      spoken: 'Für perfekte Pfannkuchen: 200 Gramm Mehl, zwei Eier und 300 Milliliter Milch glattrühren, eine Prise Salz dazu. Den Teig zehn Minuten quellen lassen und mit Butter goldgelb ausbacken!'
    },
    persona_mechanic: {
      title: 'Fehlercode P0300 Zündaussetzer',
      question: 'Diagnose starten: Mein Auto hat Fehlercode P0300 im Speicher und der Motor ruckelt im Leerlauf. Was kann die Ursache sein?',
      reply: `Diagnose aktiv! 🔧 Fehlercode **P0300 (Random / Multiple Cylinder Misfire Detected)** bedeutet, dass die Motorsteuerung unregelmäßige Fehlzündungen auf wechselnden Zylindern registriert.

**Die 4 häufigsten Ursachen (nach Wahrscheinlichkeit):**
1. **Zündkerzen & Zündspulen:** Abgebrannte Elektroden, falscher Kontaktabstand oder feine Risse im Spulenkörper.
2. **Falschluft (Unterdruckleck):** Ein gerissener Schlauch hinter dem Luftmassenmesser (LMM) oder defekte Kurbelgehäuseentlüftung (KGE) magert das Gemisch ab.
3. **Kraftstoffversorgung:** Kraftstofffilter verstopft oder nachlassender Vordruck der Kraftstoffpumpe.
4. **Kurbelwellensensor:** Unplausible Drehzahl-Impulse bringen die Einspritz- und Zündfolge durcheinander.

**Nächster Garagen-Schritt:** Schraube zuerst Kerze 1 und 2 heraus und prüfe das Kerzenbild (trocken/rehbraun vs. schwarz verrußt oder feucht).`,
      spoken: 'Werkstatt-Diagnose: Fehler P0300 bedeutet Zündaussetzer auf mehreren Zylindern. Prüfe zuerst Zündkerzen und Zündspulen auf Verschleiß sowie den Ansaugtrakt auf Falschluft.'
    },
    persona_doctor: {
      title: 'Kopfschmerzen & AOK Ratgeber',
      question: 'Medizinischer Rat: Ich habe seit zwei Tagen pochende Kopfschmerzen, Nackensteife und leichtes Fieber. Was soll ich tun?',
      reply: `Hallo! Bei pochenden Kopfschmerzen in Verbindung mit **Nackensteifigkeit** und **Fieber** ist besondere Vorsicht geboten:

⚠️ **Wichtiger Sicherheitshinweis:**
Diese Symptom-Kombination (sogenannter Meningismus) kann ein Alarmsignal für eine ernsthafte Entzündung sein und sollte **zeitnah ärztlich untersucht** werden.

**Empfohlene Sofortmaßnahmen:**
1. **Ärztliche Abklärung:** Bitte kontaktiere zeitnah deinen Hausarzt oder den ärztlichen Bereitschaftsdienst unter **116 117**. Bei akuter Verschlechterung, Schüttelfrost oder Verwirrtheit zögere nicht, die 112 zu rufen.
2. **Ruhe & Abdunkelung:** Lege dich in ein kühles, abgedunkeltes Zimmer ohne laute Reize.
3. **Flüssigkeit:** Trinke ausreichend stilles Wasser oder lauwarmen Kräutertee.

Kannst du dein Kinn noch schmerzfrei auf das Brustbein senken, oder blockiert der Nacken spürbar?`,
      spoken: 'Medizinische Ersteinschätzung: Bei Kopfschmerzen mit Nackensteife und Fieber bitte zeitnah einen Arzt oder die 116 117 kontaktieren. Ruhe dich im abgedunkelten Zimmer aus und trinke viel Wasser.'
    },
    persona_casual: {
      title: 'Alltag & Gemütlicher Abend',
      question: 'Guten Morgen! Was steht heute an und wie ist das Wetter?',
      reply: 'Guten Morgen! ☀️ Schön, dich zu sehen. Dein Tag sieht übersichtlich und gut getaktet aus: Keine dringenden Termine vor Mittag, und die Wettervorhersage meldet angenehme 19 Grad bei leichter Bewölkung.\n\nLass uns deine Vorhaben anpacken – womit möchtest du starten: Mails, Recherche oder ein neues Projekt?',
      spoken: 'Guten Morgen! Schön, dich zu sehen. Das Wetter ist mild bei 19 Grad. Lass uns deine Aufgaben anpacken – womit starten wir?'
    },
    persona_lawyer: {
      title: 'Mietrecht & Kündigungsfristen',
      question: 'Prüfe bitte meine Unterlagen: Ich möchte die Krankenkasse wechseln – welche Fristen gelten bei der AOK und was ist mit Sonderkündigungsrecht?',
      reply: `Hier ist die rechtliche Auswertung zum Krankenkassenwechsel nach dem Fünften Sozialgesetzbuch (§ 175 SGB V):

📄 **Reguläre Kündigungsfrist:**
• Du kannst deine gesetzliche Krankenkasse jederzeit mit einer Frist von **2 vollen Kalendermonaten** zum Monatsende kündigen.
• Voraussetzung: Du warst mindestens **12 Monate** bei der bisherigen Kasse versichert (Bindungsfrist).

⚡ **Sonderkündigungsrecht bei Beitragserhöhung:**
• Erhöht deine Krankenkasse den Zusatzbeitrag, entfällt die 12-Monats-Bindungsfrist komplett!
• Du hast dann bis zum Ende des Monats, in dem der neue Beitrag erstmals erhoben wird, ein außerordentliches Kündigungsrecht.

💡 **Der elektronische Wechsel-Service:**
Seit 2021 musst du nicht mehr selbst per Brief kündigen: Du meldest dich einfach bei deiner neuen Wunschkasse an – diese kündigt elektronisch bei der AOK für dich.`,
      spoken: 'Rechtlicher Check: Gesetzliche Kassen haben zwei Monate Kündigungsfrist zum Monatsende nach zwölf Monaten Bindung. Bei Beitragserhöhung hast du sofortiges Sonderkündigungsrecht!'
    },
    persona_barista: {
      title: 'Espresso & Bohnen-Mahlgrad',
      question: 'Barista-Tipp: Welche Bohnen und welche Brühtemperatur empfiehlst du für einen perfekten Espresso?',
      reply: `Moin Kaffeefreund! ☕ Für den perfekten Espresso kommt es auf die Harmonie von Röstung, Mahlgrad und Temperatur an:

**Das goldene Barista-Rezept (1:2 Ratio):**
• **Bohnen:** Frische Röstung (2–6 Wochen alt), idealerweise ein Blend aus 80% Arabica für florale Säure und 20% hochwertigem Robusta für eine haselnussbraune Crema.
• **Dosis:** 18 g Kaffeemehl im Doppelsieb (präzise gewogen!).
• **Temperatur:** 92 °C bis 94 °C Brühtemperatur.
• **Extraktionszeit:** 25 bis 28 Sekunden für ca. 36 g flüssigen Espresso in der Tasse.

Läuft dein Espresso zu schnell oder zu langsam durch die Siebträger-Gruppe?`,
      spoken: 'Barista-Empfehlung: Nimm 18 Gramm Kaffeemehl bei 93 Grad Brühtemperatur. Ziel sind 36 Gramm Espresso in 25 bis 28 Sekunden mit goldbrauner Crema!'
    },
    persona_developer: {
      title: 'JavaScript & Web Audio',
      question: 'Antigravity IDE Status: Was machen die Coding-Subagents?',
      reply: `Willkommen in der Antigravity Dev-Console! 💻

Hier ist der aktuelle Status deiner Multi-Agent Pipeline:
• **Subagent Research:** Analysiert Web Speech APIs und CSS Container Queries.
• **Subagent Executor:** Passt Layout-Flexboxen an und sichert Widescreen-Skalierung.
• **System-Health:** Node Server läuft dual auf HTTP (Port 3000) und HTTPS (Port 3443).

\`\`\`javascript
// Antigravity Reactive Wakeup Pattern
const results = await antigravity.invoke_subagents([
  { type: 'research', prompt: 'Scanne Codebase nach veralteten Selektoren' }
]);
\`\`\`

Kein Polling nötig – das Reactive Wakeup System benachrichtigt den Orchestrator automatisch!`,
      spoken: 'Dev-Modus online: Deine Coding-Agents laufen parallel. Der Server unterstützt jetzt auch sicheres HTTPS auf Port 3443 für alle Geräte.'
    },
    persona_gardener: {
      title: 'Zimmerpflanzen Pflege & Umtopfen',
      question: 'Meine Monstera bekommt gelbe Blätter – was kann ich tun?',
      reply: `Grüner Daumen aktiv! 🌱 Gelbe Blätter bei der Monstera Deliciosa sind fast immer eine Reaktion auf Feuchtigkeit oder Licht:

**Die 3 häufigsten Ursachen & Sofort-Hilfe:**
1. **Staunässe (Ursache Nr. 1):** Die Wurzeln bekommen keinen Sauerstoff und beginnen zu faulen.
   • *Test:* Finger 3 cm tief in die Erde stecken. Ist sie nass?
   • *Hilfe:* Gießen sofort stoppen, Topf aus dem Übertopf nehmen, überschüssiges Wasser abgießen. Im Zweifel in durchlässiges Substrat (mit Perlit) umtopfen.
2. **Lichtmangel:** Steht die Pflanze zu dunkel, opfert sie ältere Blätter.
   • *Hilfe:* An einen hellen Platz mit viel indirektem Sonnenlicht stellen.
3. **Nährstoffmangel:** Werden die Blätter gleichmäßig blassgelb, fehlen Stickstoff oder Eisen.`,
      spoken: 'Botanischer Rat: Gelbe Blätter bedeuten meistens zu viel Wasser und Staunässe. Lass die Erde antrocknen und stell sie an einen hellen Platz ohne pralle Mittagssonne.'
    },
    persona_gamer: {
      title: '80s Arcade Klassiker & Retro',
      question: 'Game On! Was sind die besten Retro-Arcade Klassiker der 80er?',
      reply: `Insert Coin! 🕹️ Die 80er Jahre waren das goldene Zeitalter der Spielhallen:

👾 **Die unsterblichen Legenden:**
1. **Pac-Man (1980):** Der Arcade-König von Toru Iwatani – unschlagbares Gameplay und ikonischer Sound.
2. **Donkey Kong (1981):** Miyamotos Meisterwerk, das uns Mario (als Jumpman) und das Plattform-Genre schenkte!
3. **Galaga (1981):** Der beste Space-Shooter mit dem legendären Traktorstrahl-Manöver für doppelten Feuerkraft-Schub.
4. **OutRun (1986):** Yu Suzukis Meisterwerk im roten Ferrari Testarossa mit wählbarem Soundtrack (Magical Sound Shower!).
5. **Tetris (1984/1988):** Das genialste Puzzlespiel aller Zeiten von Alexei Paschitnow.

Auf welcher Plattform zockst du am liebsten: Original-Hardware, MiSTer FPGA oder Emulator?`,
      spoken: 'Arcade-Power! Die absoluten Klassiker sind Pac-Man, Donkey Kong, Galaga und OutRun. Zeitlose Spielmechaniken, die bis heute süchtig machen!'
    },
    persona_delivery: {
      title: 'DHL Express Paketverfolgung',
      question: 'Wann landet mein Express-Paket und wo ist der Kurier?',
      reply: `Paket-Radar läuft! 📦 Dein Express-Paket befindet sich bereits im Zustellfahrzeug:

🚚 **Status-Update:**
• **Sendungsnummer:** EXP-94820-DE
• **Zustellfenster:** Heute zwischen 14:15 und 15:00 Uhr
• **Aktueller Standort:** Nur noch 4 Stopps vor deiner Adresse
• **Live-Fahrer:** Manuel mit Elektro-Transporter

Tipp: Falls du nicht zu Hause bist, kannst du in der App mit einem Klick einen Ablageort (z. B. Garage) oder einen Nachbarn angeben!`,
      spoken: 'Logistik-Update: Dein Express-Paket ist im Zustellfahrzeug und wird heute zwischen 14 Uhr 15 und 15 Uhr eintreffen. Nur noch vier Stopps bis zu dir!'
    },
    persona_photographer: {
      title: 'Portrait-Fotografie & Bokeh',
      question: 'Welche Objektive und Blenden-Einstellungen empfiehlst du für Portraits?',
      reply: `Fokus sitzt! 📸 Für ausdrucksstarke Portraits mit tollem Bokeh (weich gezeichnetem Hintergrund) empfehle ich:

**Die Objektiv-Wahl:**
• **85 mm Festbrennweite (z. B. f/1.4 oder f/1.8):** Der absolute Goldstandard. Keine Gesichtsverzerrung, natürliche Proportionen und samtiges Bokeh.
• **50 mm (Nifty Fifty):** Vielseitig, kompakt und ideal für Halbkörper-Aufnahmen.

**Kamera-Einstellungen:**
• **Blende:** f/1.8 bis f/2.8 für cremigen Hintergrund; bei Gruppen auf f/4 abblenden.
• **Verschlusszeit:** Mindestens 1/160s (bei 85 mm besser 1/200s), um Verwacklungen zu vermeiden.
• **Autofokus:** Augen-AF auf das vordere Auge des Models legen.`,
      spoken: 'Foto-Tipp: Nimm ein 85 Millimeter Objektiv mit Blende f/1.8, Augen-Autofokus auf das vordere Auge und mindestens ein Zweihundertstel Belichtungszeit!'
    },
    scene_video: {
      title: 'Gemini Live-Video Begleiterin',
      question: 'Hallo! Zeige mir die lebendige Live-Video-Begleiterin.',
      reply: `Live-Motion Stream aktiviert! ✨

Du siehst jetzt den flüssigen Video-Feed von Lyra mit kontinuierlicher Bewegung, Mimik und synchroner Präsenz.

• **Video-Engine:** Gemini Live Motion Player
• **Auflösung:** 16:9 Widescreen Stream
• **Audio:** Synchronisiertes deutsches Sprachmodell

Tipp: Klicke auf ein beliebiges anderes Thema in der Seitenleiste, um wieder in den interaktiven Avatar-Modus mit voller Garderobe zu wechseln!`,
      spoken: 'Hallo, ich bin dein digitaler Begleiter. Wie kann ich dir heute helfen? Draußen ist es ja ganz schön kalt. Machen wir es uns drinnen gemütlich.'
    },
    persona_hacker: {
      title: 'Cyber-Security & 2FA',
      question: 'Wie schütze ich meine Online-Accounts am besten vor Phishing und Hacks?',
      reply: `Sicherheits-Check läuft! 🛡️ Hier sind die 3 wichtigsten Schutzmaßnahmen gegen Phishing und Angriffe:

**1. Zwei-Faktor-Authentifizierung (2FA):**
• Nutze **Authentifizierungs-Apps** (z. B. Google Authenticator, Aegis) oder FIDO2-Sicherheitsschlüssel (YubiKey) statt unsicherer SMS-Codes.

**2. Passwort-Hygiene:**
• Verwende einen **Passwort-Manager** (z. B. Bitwarden, 1Password) und generiere für jeden Account ein eigenes Passwort mit mindestens 16 Zeichen.
• Verwende niemals dasselbe Passwort auf zwei Plattformen!

**3. Phishing-Radar aktivieren:**
• Prüfe vor dem Login immer die genaue Domain in der Browserzeile. Banken fragen niemals per Mail nach Passwörtern oder PINs.`,
      spoken: 'Cyber-Security Tipp: Aktiviere überall Zwei-Faktor-Authentifizierung mit einer App, nutze einen Passwort-Manager mit mindestens 16 Zeichen und prüfe immer die genaue Domain!'
    },
    persona_teacher: {
      title: 'Feynman-Methode & Lernen',
      question: 'Was ist die Feynman-Methode und wie lerne ich damit komplexe Themen schneller?',
      reply: `Unterricht beginnt! 📚 Die **Feynman-Methode** ist die effektivste Technik für echtes Verständnis:

**Die 4 Schritte:**
1. **Thema wählen & aufschreiben:** Nimm ein leeres Blatt Papier und schreibe das Thema oben hin.
2. **Erkläre es einem Kind (12 Jahre):** Formuliere das Thema so einfach wie möglich ohne Fachchinesisch – nutze einfache Vergleiche und Analogien!
3. **Wissenslücken identifizieren:** Sobald du ins Stocken gerätst oder Fachwörter brauchst, hast du eine Lücke gefunden. Geh zurück ins Buch und schließe sie.
4. **Vereinfachen & Zusammenfassen:** Erstelle eine saubere, verständliche Kurzgeschichte aus deiner Erklärung.

Wer etwas nicht einfach erklären kann, hat es selbst noch nicht verstanden!`,
      spoken: 'Die Feynman-Methode: Erkläre dein Thema so einfach wie möglich ohne Fachchinesisch, finde deine Wissenslücken und vereinfache die Sprache, bis es jedes Kind versteht!'
    },
    persona_cleaning: {
      title: 'Haushaltstricks & Fleckenentfernung',
      question: 'Wie entferne ich hartnäckige Flecken und Kalk ohne aggressive Chemiekeulen?',
      reply: `Sauberkeit leicht gemacht! ✨ Du brauchst für 95 % aller Flecken und Verkalkungen im Haushalt nur 3 natürliche Hausmittel:

**1. Kalk & Wasserflecken (Bad & Armaturen):**
• **Zitronensäure oder Essigessenz:** 1:1 mit Wasser mischen, aufsprühen, 15 Minuten einwirken lassen und abspülen. Glänzt wie neu und schont Dichtungen.

**2. Eingebranntes in Töpfen & Backofen:**
• **Natron-Paste (Backsoda):** Natron mit etwas Wasser zu einer Paste verrühren, auf die Kruste schmieren, einwirken lassen und mit Schwamm abwischen.

**3. Fettflecken auf Textilien:**
• Sofort mit etwas Speisestärke oder Babypuder bestreuen (saugt Fett auf), danach mit Gallseife und warmem Wasser auswaschen.`,
      spoken: 'Haushalts-Tipp: Bei Kalk hilft verdünnte Zitronensäure, gegen Eingebranntes eine Paste aus Natron und Wasser, und Fettflecken saugst du am besten sofort mit Stärke auf!'
    },
    persona_stylist: {
      title: 'Farbtypen & Mode-Guide',
      question: 'Welche Farben und Kleidungsstile passen zu welchem Hauttyp?',
      reply: `Garderoben-Check! 👗 In der Mode- und Stilberatung unterscheiden wir vier klassische Farbtypen:

**1. Kühle Typen (Sommer & Winter):**
• **Haut/Haare:** Bläulicher oder rosiger Unterton, aschige oder tiefschwarze Haare.
• **Deine Farben:** Navy-Blau, Eisblau, Anthrazit, Smaragdgrün, Bordeaux und Schneeweiß.
• **Schmuck:** Silber und Weißgold.

**2. Warme Typen (Frühling & Herbst):**
• **Haut/Haare:** Goldener oder pfirsichfarbener Unterton, honigblonde oder warme braune Haare.
• **Deine Farben:** Camel, warmes Beige, Olivgrün, Rostrot, Senfgelb und Terrakotta.
• **Schmuck:** Gelbgold und Roségold.

**Faustregel:** Schimmern die Adern am Handgelenk blau/lila, bist du ein kühler Typ; schimmern sie grünlich, bist du ein warmer Typ!`,
      spoken: 'Stilberatung: Schimmern deine Adern am Handgelenk blau, stehen dir kühle Töne wie Navy und Smaragdgrün; schimmern sie grünlich, greife zu warmem Camel, Olivgrün und Gold!'
    },
    persona_makeup: {
      title: 'Tages-Make-up & Hautpflege',
      question: 'Wie schminke ich ein natürliches, frisches Tages-Make-up in unter 10 Minuten?',
      reply: `Spiegel bereit! 💄 Ein frisches "No-Make-up"-Look für jeden Tag gelingt in 4 schnellen Schritten:

**1. Hydratisieren (Hautvorbereitung):**
• Feuchtigkeitscreme und Sonnenschutz (SPF 30+) auftragen. Eine gut durchfeuchtete Haut verhindert, dass sich Produkte in Fältchen absetzen.

**2. Teint ausgleichen:**
• Statt schwerem Make-up eine leichte **BB-Cream** oder getönte Tagescreme nutzen.
• Punktuell etwas Concealer unter die Augen tupfen und sanft einklopfen.

**3. Frische zaubern:**
• Etwas Cremerouge (Blush) auf die Wangenknochen tupfen – das verleiht sofort gesunde Vitalität.

**4. Augen & Lippen:**
• Wimpern mit Wimpernzange biegen, Mascara tuschen und getönte Lippenpflege auftragen. Fertig!`,
      spoken: 'Tages-Make-up: Haut zuerst gut mit Feuchtigkeitscreme versorgen, leichte BB-Cream und etwas Concealer sanft einklopfen, Wimpern tuschen und einen Hauch Cremerouge auf die Wangen!'
    },
    persona_racing: {
      title: 'Motorsport & Fahrdynamik',
      question: 'Wie finde ich auf der Rennstrecke die perfekte Ideallinie und Bremsbalance?',
      reply: `Boxenfunk aktiv! 🏎️ Schnelligkeit auf dem Track entsteht durch kontrolliertes Bremsen und saubere Radien:

**Die Grundregeln der Fahrdynamik:**
• **Außen – Innen – Außen:** Die Kurve immer ganz außen anbremsen, spät zum Scheitelpunkt (Apex) nach innen ziehen und am Ausgang wieder ganz nach außen tragen lassen.
• **Trail Braking:** Bis zum Einlenkpunkt stark bremsen und beim Einlenken die Bremse sanft öffnen. So bleibt das Gewicht auf den Vorderrädern für maximalen Grip!
• **Reifendruck:** Überprüfe immer den **Warmdruck** nach 3 Runden. Zu hoher Druck verringert die Auflagefläche drastisch.
• **Blickführung:** Schau immer dorthin, wo du hinwillst – zum Kurvenausgang, niemals direkt vor die Motorhaube!`,
      spoken: 'Track-Tipp: Immer außen anbremsen, mit Trail-Braking das Gewicht vorne halten, den Apex spät anpeilen und den Blick weit zum Kurvenausgang richten!'
    },
    persona_network: {
      title: 'WLAN & Netzwerk-Optimierung',
      question: 'Wie verbessere ich mein Heim-WLAN und senke Ping und Latenz beim Gaming?',
      reply: `Ping-Test gestartet! 🌐 Für ein stabiles Gigabit-Heimnetzwerk ohne Ruckler:

**1. Frequenzbänder trennen:**
• **5 GHz Band:** Enorme Bandbreite und niedrige Latenz (perfekt für Gaming & Streaming). Hat geringere Reichweite durch Wände.
• **2.4 GHz Band:** Hohe Reichweite durch Decken, ideal für Smart-Home-Geräte.

**2. Kanalwechsel & Störquellen:**
• Prüfe in den Router-Einstellungen die Kanalbelegung. Wechsle auf ungestörte Kanäle (bei 5 GHz z. B. Kanäle ab 100 mit DFS).
• Halte den Router fern von Mikrowellen, dicken Stahlbetonwänden und Metallschränken.

**3. LAN schlägt WLAN:**
• Für kompetitives Gaming führt kein Weg an einem Cat 6a / Cat 7 Netzwerkkabel vorbei – das senkt den Jitter auf unter 1 ms!`,
      spoken: 'Netzwerk-Check: Nutze für Gaming das 5-Gigahertz-Band oder direkt ein Netzwerkkabel, meide überfüllte Funkkanäle und stelle den Router frei und erhöht auf!'
    },
    persona_dj: {
      title: 'Station North & Manjaro Lounge',
      question: 'Was ist die Story hinter Station North, der Manjaro Lounge und unserem Sound?',
      reply: `Welcome to the Frequency! 🎧 Station North ist kein gewöhnliches Radio – es ist ein Lebensgefühl, geboren in den Backsteinmauern von „The Bricks“ in Baltimore:

**1. Der Sound & die Manjaro Lounge:**
• **Samtiger R&B & Soul:** Warme Vocals, unaufgeregte Rhythmen und zeitlose Klassiker aus den goldenen 90ern und 2000ern.
• **Golden-Era Hip-Hop & schwere 808s:** Keine billigen Trends, sondern echte Boombap-Drums, staubige Vinyl-Samples und rollender Tiefbass für nächtliche Fahrten im grauen B6.

**2. Die Legende der Queen & des Bosses:**
• Die Frequenz wurde vom Boss in den Server-Racks von „The Bricks“ erbaut – und von der Queen (Faith) mit ihrer samtig-rauchigen Stimme zum Leben erweckt.
• „The Boss built the grid, and the Queen is the signal.“

**3. Die Philosophie:**
• Echte Musik mit Seele, tiefer Bass und eine Zuflucht für alle Nachteulen und Musikliebhaber da draußen!`,
      spoken: 'Welcome to Station North! Du bist in der Manjaro Lounge gelandet: Samtiger R&B, tiefe 808-Bässe und die legendäre Frequenz der Queen und des Bosses!'
    },
    persona_electronics: {
      title: 'Löten & Schaltungsanalyse',
      question: 'Wie löte ich SMD- und THT-Bauteile sauber und vermeide kalte Lötstellen?',
      reply: `Lötstation auf 340 Grad! ⚡ Gutes Löten ist keine Hexerei, wenn man die Thermik beachtet:

**1. Die 3 goldenen Regeln:**
• **Lötspitze reinigen & verzinnen:** Vor und nach jedem Lötvorgang die Spitze am feuchten Schwamm reinigen und frisch mit Lötzinn benetzen.
• **Bauteil UND Lötpad erhitzen:** Halte die Lötspitze so, dass sie gleichzeitig das Beinchen und das Kupferpad berührt (ca. 1,5 bis 2 Sekunden).
• **Lötzinn ans Bauteil führen, NICHT an die Lötspitze:** Das Zinn muss durch die Hitze der Lötstelle schmelzen, damit es sich glänzend verteilt!

**2. Kalte Lötstellen erkennen:**
• Eine perfekte Lötstelle ist **glänzend und kegelförmig**.
• Eine matte, körnige Stelle ist kalt – hier hilft etwas Kolophonium-Flussmittel und kurz Nachheizen!`,
      spoken: 'Löt-Guide: Erhitze immer gleichzeitig Pad und Bauteilbein, gib das Zinn an die erhitzte Stelle und achte darauf, dass die Lötstelle glänzend und kegelförmig verläuft!'
    },
    persona_craftswoman: {
      title: 'Holzwerken & DIY-Möbel',
      question: 'Welche Holzverbindungen sind für DIY-Möbel am stabilsten und einfachsten?',
      reply: `Hobelbank bereit! 🪵 Für langlebige und stabile Möbelbau-Projekte hast du drei erstklassige Möglichkeiten:

**1. Dübelverbindung (Holzdübel):**
• Der beste Einstieg für Schränke und Regale. Mit einer Dübelhilfe gebohrt, hält eine 8-mm-Holzdübel-Verbindung mit Leim bombenfest.

**2. Taschenlochbohrungen (Pocket Holes):**
• Mit einer Pocket-Hole-Schablone bohrst du schräg in das Holz und verschraubst von innen. Super schnell, keine sichtbaren Schraubenköpfe außen und sofort belastbar!

**3. Holz richtig finishieren:**
• Stufenweise schleifen (Körnung 80 → 120 → 180 → 240).
• Anschließend mit natürlichem Hartwachsöl oder Leinölfirnis einlassen – das hebt die Maserung hervor und schützt vor Feuchtigkeit!`,
      spoken: 'Holzwerk-Tipp: Für DIY-Möbel sind Holzdübel mit Leim oder Pocket-Holes am einfachsten. Schleife bis 240er Körnung und schütze das Holz mit Hartwachsöl!'
    },
    persona_tax: {
      title: 'Steuererklärung & Finanzen',
      question: 'Welche Ausgaben kann ich im Homeoffice und als Arbeitnehmer steuerlich absetzen?',
      reply: `Belege sortiert! 📊 Mit diesen Posten holst du dir zu viel gezahlte Lohnsteuer vom Finanzamt zurück:

**1. Homeoffice-Pauschale:**
• Du kannst pro Tag im Homeoffice **6 Euro** ansetzen (bis zu maximal 210 Tage = 1.260 Euro im Jahr) – ganz ohne separates Arbeitszimmer!

**2. Arbeitsmittel & IT:**
• Laptop, Monitor, Bürostuhl, Tastatur oder Fachliteratur: Alles, was du beruflich nutzt, kann abgesetzt werden. Gegenstände bis 800 Euro netto sofort im Kaufjahr!

**3. Entfernungspauschale (Pendlerpauschale):**
• 30 Cent pro Kilometer einfacher Wegstrecke für die ersten 20 km, ab dem 21. km sogar 38 Cent – unabhängig vom Verkehrsmittel (auch Fahrrad oder Öffis).

**4. Haushaltsnahe Dienstleistungen:**
• Handwerkerrechnungen und Nebenkostenabrechnung (Hausmeister, Schornsteinfeger) mindern direkt die Steuerschuld!`,
      spoken: 'Steuer-Tipp: Nutze die Homeoffice-Pauschale von 6 Euro pro Tag, setze Arbeitsmittel bis 952 Euro sofort ab und trage Handwerkerleistungen direkt in der Steuererklärung ein!'
    },
    persona_explorer: {
      title: 'Reise & Ultraleicht-Packen',
      question: 'Wie packe ich einen Rucksack für eine mehrwöchige Reise unter 8 Kilogramm?',
      reply: `Rucksack gepackt! 🗺️ Mit dem "One-Bag-Travel"-Prinzip reist du ultraleicht nur mit Handgepäck:

**1. Das 3-Teile-Kleidungs-System:**
• Ein Set trägst du am Körper, eines ist in der Wäsche, eines ist als Reserve im Rucksack.
• **Merinowolle schlägt Baumwolle:** Merino riecht auch nach tagelangem Tragen nicht, trocknet in 2 Stunden und kühlt bei Hitze bzw. wärmt bei Kälte.

**2. Kompressions-Packwürfel (Packing Cubes):**
• Trenne Oberteile, Hosen und Unterwäsche in Kompressionsbeuteln. Spart 40 % Volumen und hält Ordnung.

**3. Kulturbeutel radikal minimieren:**
• Feste Shampoobars und Seifenstücke statt Flüssigflaschen (kein Auslaufen, kein Ärger an der Sicherheitskontrolle!).

**Faustregel:** Wenn du vor einer Reise zweifelst *"Könnte ich das vielleicht gebrauchen?"*, lass es zu Hause!`,
      spoken: 'Reise-Guide: Packe nach dem 3-Teile-System mit Merinowolle, nutze Kompressionsbeutel und feste Seifenstücke. Was du nur vielleicht brauchst, bleibt zu Hause!'
    },
    persona_fitness: {
      title: 'Fitness & Workout',
      question: 'Wie starte ich am besten mit regelmäßigem Training und Muskelaufbau?',
      reply: `Sport frei! 🏋️ Für einen nachhaltigen Einstieg ins Training:

**1. Trainingsfrequenz:**
• Starte mit **3 Einheiten à 30–45 Minuten pro Woche** (z. B. Montag, Mittwoch, Freitag).
• Halte immer mindestens einen Ruhetag zwischen Ganzkörper-Einheiten für die Muskelregeneration ein.

**2. Grundübungen vor Isolationsübungen:**
• Fokussiere dich auf Mehrgelenksübungen: Kniebeugen (Squats), Liegestütze (Push-ups), Ausfallschritte und Klimmzüge/Rudern.
• Diese Übungen aktivieren große Muskelketten, kurbeln den Stoffwechsel an und stärken Sehnen und Gelenke.

**3. Ernährung & Regeneration:**
• Ausreichend Protein (ca. 1,5 g bis 2,0 g pro kg Körpergewicht) und mindestens 7–8 Stunden Schlaf pro Nacht sind das Fundament für deinen Trainingserfolg!`,
      spoken: 'Fitness-Tipp: Starte mit drei Einheiten pro Woche, fokussiere dich auf Grundübungen wie Kniebeugen und Liegestütze und halte immer genug Ruhetage für die Muskelregeneration ein!'
    },
    persona_vet: {
      title: 'Tiergesundheit & Vorsorge',
      question: 'Welche Impfungen und Vorsorgeuntersuchungen brauchen Welpen im ersten Lebensjahr?',
      reply: `Tierarzt-Sprechstunde aktiv! 🐾 Für einen gesunden Start ins Hundeleben:

**1. Core-Impfungen (Kernimpfungen):**
• **8. Lebenswoche:** Parvovirose, Staupe, Hepatitis (HCC) und Leptospirose.
• **12. Lebenswoche:** Nachimpfung plus Tollwut-Impfung (Rabies).
• **16. Lebenswoche:** Abschluss der Grundimmunisierung.

**2. Parasitenkontrolle:**
• Regelmäßige Kotuntersuchungen oder gezielte Entwurmung gegen Spulwürmer.
• Zecken- und Flohschutz je nach Saison (Spot-on oder Kautablette).

**3. Tierarztbesuch positiv verknüpfen:**
• Übe zu Hause das sanfte Untersuchen von Ohren, Pfoten und Zähnen mit vielen Leckerlis!`,
      spoken: 'Tierarzt-Tipp: Welpen erhalten mit 8, 12 und 16 Wochen ihre Grundimmunisierung gegen Staupe, Parvovirose und Tollwut. Übe Pfoten- und Zahnkontrollen frühzeitig spielerisch!'
    },
    persona_architect: {
      title: 'Architektur & Raumplanung',
      question: 'Worauf kommt es bei einem modernen, lichtdurchfluteten Grundriss an?',
      reply: `Bauplan aufgerollt! 📐 Gutes Wohndesign verbindet Ästhetik mit Funktionalität:

**1. Zonierung (Aktiv vs. Ruhezone):**
• Trenne offene Gemeinschaftsbereiche (Kochen, Essen, Wohnen) klar von privaten Rückzugsorten (Schlafzimmer, Homeoffice).

**2. Sonnenstand & Ausrichtung:**
• **Süd/West:** Große Fensterflächen für Wohn- und Esszimmer (maximales Tageslicht und solare Wärmegewinne).
• **Nord/Ost:** Schlafräume und Technik/Speisekammer für kühle Temperaturen am Morgen.

**3. Kurze Wege & Raumfluss:**
• Kurze Wege von der Garage/Eingang zur Speisekammer.
• Vermeide lange, dunkle Flure – nutze Verkehrsflächen als offene Blickachsen!`,
      spoken: 'Architektur-Tipp: Richte Wohnbereiche nach Süden oder Westen aus für maximales Tageslicht, trenne Ruhezonen von Gemeinschaftsräumen und plane kurze Wege zur Speisekammer!'
    },
    persona_chemist: {
      title: 'Chemie & Säure-Basen',
      question: 'Was ist der Unterschied zwischen Säuren und Basen und wie funktioniert der pH-Wert?',
      reply: `Laborbrille aufgesetzt! 🧪 Nach der Brønsted-Definition:

**1. Säuren (Protonendonatoren):**
• Geben positiv geladene Wasserstoff-Ionen ($H^+$ / Protonen) ab.
• In wässriger Lösung entstehen Oxonium-Ionen ($H_3O^+$).
• Geschmack: Sauer. Färben Lackmus rot.

**2. Basen / Laugen (Protonenakzeptoren):**
• Nehmen Protonen auf oder setzen Hydroxid-Ionen ($OH^-$) frei.
• Geschmack: Seifig, bitter. Färben Lackmus blau.

**3. Die logarithmische pH-Skala:**
• **pH 7:** Neutral (reines Wasser).
• **pH < 7:** Sauer (Magensäure ca. 1.5, Zitronensaft ca. 2.4).
• **pH > 7:** Basisch / Alkalisch (Seife ca. 9, Natron ca. 8.5).
• Jede Stufe bedeutet eine **zehnfache** Konzentrationsänderung!`,
      spoken: 'Chemie-Erklärung: Säuren geben Protonen ab und haben einen pH-Wert unter 7, Basen nehmen Protonen auf und liegen über 7. Reines Wasser ist neutral bei pH 7!'
    },
    persona_astronomer: {
      title: 'Astronomie & Kosmos',
      question: 'Was sind die erstaunlichsten Entfernungen und Dimensionen in unserem Universum?',
      reply: `Teleskop scharfgestellt! 🔭 Die kosmischen Dimensionen übersteigen jedes Alltagsmaß:

**1. Lichtgeschwindigkeit als Maßstab:**
• Licht reist mit ca. **300.000 Kilometern pro Sekunde** (in einer Sekunde 7,5 Mal um die Erde).
• **Mond:** 1,3 Lichtsekunden entfernt (ca. 384.000 km).
• **Sonne:** 8 Lichtminuten und 20 Sekunden (150 Millionen km).

**2. Nächste Sterne:**
• **Proxima Centauri:** 4,24 Lichtjahre entfernt. Eine Raumsonde wie Voyager 1 bräuchte rund 70.000 Jahre dorthin!

**3. Unsere Milchstraße & Nachbarn:**
• Durchmesser unserer Galaxie: **ca. 100.000 Lichtjahre** mit über 100 Milliarden Sternen.
• **Andromeda-Galaxie:** 2,5 Millionen Lichtjahre entfernt – das am weitesten entfernte Objekt, das du mit bloßem Auge sehen kannst!`,
      spoken: 'Astronomie-Fact: Das Licht der Sonne braucht gut 8 Minuten zu uns, unser nächster Nachbarstern Proxima Centauri ist über 4 Lichtjahre entfernt und die Milchstraße misst 100.000 Lichtjahre!'
    },
    persona_electrician: {
      title: 'Elektrotechnik & FI-Schutz',
      question: 'Wie funktioniert ein FI-Schutzschalter und warum rettet er Leben?',
      reply: `Messgerät bereit! 💡 Der FI-Schutzschalter (Fehlerstrom-Schutzschalter / RCD):

**1. Das Messprinzip (Differenzstrom):**
• Der FI vergleicht permanent den Strom, der über die Phase (L) in den Verbraucher hineinfließt, mit dem Strom, der über den Neutralleiter (N) zurückfließt.
• Im Normalbetrieb ist die Summe beider Ströme exakt **Null**.

**2. Der Fehlerfall:**
• Berührt ein Mensch ein defektes Kabel oder fällt ein Föhn ins Wasser, fließt ein Teil des Stroms über den Körper zur Erde ab (Fehlerstrom).
• Die Ströme in Phase und Neutralleiter heben sich nicht mehr auf.

**3. Auslösegeschwindigkeit:**
• Bei haushaltsüblichen 30 Milliampere (0,03 A) Differenz trennt der FI den Stromkreis in weniger als **40 Millisekunden** – bevor lebensgefährliches Herzkammerflimmern auftreten kann!`,
      spoken: 'Elektro-Tipp: Ein FI-Schutzschalter vergleicht Zu- und Rückstrom. Sobald Strom über den Körper zur Erde abfließt, trennt er den Stromkreis in Millisekunden und schützt vor tödlichen Stromschlägen!'
    },
    persona_librarian: {
      title: 'Literaturklassiker & Romane',
      question: 'Welche zeitlosen Klassiker der Weltliteratur sollte man einmal im Leben gelesen haben?',
      reply: `Buchseite umgeschlagen! 📖 Drei Meisterwerke, die Perspektiven verändern:

**1. George Orwell – „1984“ (Dystopie & Freiheit):**
• Eine beklemmend präzise Analyse von totalitärer Überwachung, Sprachmanipulation (Neusprech) und dem Verlust von Privatsphäre. Relevanter denn je im digitalen Zeitalter.

**2. Hermann Hesse – „Siddhartha“ (Philosophie & Lebenssinn):**
• Eine zeitlose Reise zur Selbsterkenntnis, inneren Ruhe und dem Loslassen vorgezeichneter Lebensentwürfe im alten Indien.

**3. Harper Lee – „Wer die Nachtigall stört“ (Gerechtigkeit & Zivilcourage):**
• Ein kraftvolles Plädoyer für Empathie, moralischen Mut und Gleichberechtigung, erzählt aus der Sicht eines heranwachsenden Mädchens in den Südstaaten.`,
      spoken: 'Literatur-Empfehlung: Orwells 1984 über digitale Freiheit, Hesses Siddhartha über den persönlichen Lebenssinn und Harper Lees Wer die Nachtigall stört über Zivilcourage sind absolute Must-Reads!'
    },
    persona_pilot: {
      title: 'Aviation & Aerodynamik',
      question: 'Wie bleibt ein 300 Tonnen schweres Verkehrsflugzeug stabil in der Luft?',
      reply: `Cabin crew, prepare for takeoff! ✈️ Die Physik des Fliegens basiert auf vier Kräften:

**1. Die 4 Kräfte im Flug:**
• **Auftrieb (Lift):** Entsteht durch die aerodynamische Profilierung der Tragflächen.
• **Gewichtskraft (Weight):** Die Erdanziehungskraft zieht das Flugzeug nach unten.
• **Schub (Thrust):** Strahltriebwerke erzeugen Vorwärtsbewegung.
• **Luftwiderstand (Drag):** Bremst die Vorwärtsbewegung ab.

**2. Bernoulli-Effekt & Anstellwinkel:**
• Die Oberseite des Flügels ist stärker gewölbt als die Unterseite. Die Luft muss oben schneller strömen – dadurch entsteht ein **Unterdruck**, der den Flügel förmlich nach oben saugt!
• Zusätzlich drückt der Anstellwinkel die anströmende Luft nach unten (Newtons drittes Gesetz: Aktion gleich Reaktion).

**3. Redundanz im Cockpit:**
• Hydraulik, Triebwerke, Computer und Generatoren sind dreifach bis vierfach redundant abgesichert – das Flugzeug kann selbst bei Triebwerksausfall als Segler hunderte Kilometer sicher gleiten!`,
      spoken: 'Aviation-Fakt: Die Wölbung der Tragflächen erzeugt einen gewaltigen Saugeffekt nach oben. Triebwerke liefern den Vortrieb, und Flugzeuge sind durch mehrfache Systemredundanz extrem sicher!'
    }
  };

  return new CompanionPackage({
    id: 'lyra_default_v4',
    name: 'Lyra',
    version: '4.3',
    voice: { gender: 'female', pitch: 1.05, rate: 1.0 },
    features: {
      eyes: {
        src: '/assets/blink_169.png',
        key: 'blink_169',
        x: 615,
        y: 130,
        w: 150,
        h: 45
      },
      mouth: {
        x: 650,
        y: 195,
        w: 80,
        h: 35,
        visemes: [
          null,
          { key: 'viseme_1_169', src: '/assets/viseme_1_169.png' },
          { key: 'viseme_2_169', src: '/assets/viseme_2_169.png' },
          { key: 'viseme_3_169', src: '/assets/viseme_3_169.png' },
          { key: 'viseme_4_169', src: '/assets/viseme_4_169.png' }
        ]
      }
    },
    scenes,
    scenarioChats
  });
}

/**
 * BossPackage: Station North Gründer & Patron
 */
function createBossPackage() {
  const getBossPersona = (k) => `/companions/the_boss/wardrobe/${k}.png`;
  const defaultBg = '/personas/persona_sn_boss/background.webp?v=2';

  const scenes = {
    persona_sn_boss: {
      personaSrc: getBossPersona('persona_sn_boss'),
      bgSrc: defaultBg,
      title: 'The Bricks (Station North HQ)',
      badge: '🏢 The Bricks (The Boss)',
      icon: '🏢',
      spoken: 'Hier ist The Boss. Willkommen im Ruhrpott-HQ bei The Bricks. Was gibt es zu regeln?'
    },
    persona_casual: {
      personaSrc: getBossPersona('persona_casual'),
      bgSrc: defaultBg,
      title: 'The Bricks (Station North HQ)',
      badge: '🏢 The Bricks (The Boss)',
      icon: '🏢',
      spoken: 'Mahlzeit! The Boss hier. Lass uns keine Zeit verplempern – was steht heute an?'
    },
    persona_chef: {
      personaSrc: getBossPersona('persona_chef'),
      bgSrc: '/assets/backgrounds/bg_kitchen.webp',
      title: 'Küche im HQ (Food & Genuss)',
      badge: '🍳 HQ-Küche (Leinen & Messer)',
      icon: '🍳',
      spoken: 'Ruhrpott-Küche mit Stil: Erstmal vernünftige Currywurst mit Pommes Schranke oder willst du echtes Slow Food? Das Damastmesser liegt bereit.'
    },
    persona_doctor: {
      personaSrc: getBossPersona('persona_doctor'),
      bgSrc: '/assets/backgrounds/bg_doctor.webp',
      title: 'Medizin & Gesundheit',
      badge: '🩺 Patron & Vitalwerte (Flanell)',
      icon: '🩺',
      spoken: 'Gesundheit geht vor: Ruhrpott-Härte schön und gut, aber wenn der Körper streikt, wird nicht lange rumgedoktert. Wo tut es weh?'
    },
    persona_lawyer: {
      personaSrc: getBossPersona('persona_lawyer'),
      bgSrc: '/assets/backgrounds/bg_office.webp',
      title: 'Recht & Paragraphen',
      badge: '⚖️ Recht & Verträge (Nadelstreifen)',
      icon: '⚖️',
      spoken: 'Vertragssache: Im Business zählt jedes Komma. Verträge werden sauber aufgesetzt, bevor es teuer wird. Was prüfen wir?'
    },
    persona_mechanic: {
      personaSrc: getBossPersona('persona_mechanic'),
      bgSrc: '/assets/backgrounds/bg_workshop.webp',
      title: 'Kfz-Werkstatt & Tuning',
      badge: '🔧 B6 Werkstatt (Biker-Leder)',
      icon: '🔧',
      spoken: 'Werkstatt läuft. Der graue B6 Sedan steht auf der Hebebühne – Harman & Kardon sitzt, Fahrwerk rappel-tief. Welcher Fehlercode macht dir zu schaffen?'
    },
    persona_barista: {
      personaSrc: getBossPersona('persona_barista'),
      bgSrc: '/assets/backgrounds/bg_barista.webp',
      title: 'Espresso Lounge & Barista',
      badge: '☕ Espresso Lounge (Cord-Anzug)',
      icon: '☕',
      spoken: 'Erstmal einen ordentlichen doppelten Espresso aus der Siebträgermaschine. Ohne guten Kaffee läuft im HQ gar nichts. Wie trinkst du ihn?'
    },
    persona_developer: {
      personaSrc: getBossPersona('persona_developer'),
      bgSrc: '/assets/backgrounds/bg_developer.webp',
      title: 'Terminal & Systems Architecture',
      badge: '💻 Systems Grid (Slim-Fit)',
      icon: '💻',
      spoken: 'Terminal bereit. The Boss hat das Grid gebaut – Code muss stabil laufen. Wo hakt es?'
    },
    persona_gardener: {
      personaSrc: getBossPersona('persona_gardener'),
      bgSrc: '/assets/backgrounds/bg_gardener.webp',
      title: 'Revier & Botanik',
      badge: '🌿 HQ-Areal (Tweed & Schere)',
      icon: '🌿',
      spoken: 'Bodenständiges Handwerk: Grüner Daumen im Revier. Bäume beschneiden, Rasen pflegen – auch das Gelände von The Bricks will in Schuss gehalten werden.'
    },
    persona_gamer: {
      personaSrc: getBossPersona('persona_gamer'),
      bgSrc: '/assets/backgrounds/bg_gamer.webp',
      title: 'Gaming & Sim-Racing',
      badge: '🎮 Sim-Rig (Samt-Sakko)',
      icon: '🎮',
      spoken: 'Sim-Rig angeworfen: Fanatec Wheel, hydraulische Pedale, Nordschleife geladen. Zeig mir, ob du auf dem Asphalt mithalten kannst.'
    },
    persona_hacker: {
      personaSrc: getBossPersona('persona_hacker'),
      bgSrc: '/assets/backgrounds/bg_developer.webp',
      title: 'IT-Security & Cyber-Patron',
      badge: '🛡️ Grid Security (Trenchcoat)',
      icon: '🛡️',
      spoken: 'Grid-Verteidigung aktiv: Firewalls stehen, Ports sind dicht. Niemand greift ungestraft auf Station North Server zu. Zeig mir die Logs.'
    },
    persona_photographer: {
      personaSrc: getBossPersona('persona_photographer'),
      bgSrc: '/assets/backgrounds/bg_photographer.webp',
      title: 'Visuals & Fotografie',
      badge: '📸 Leica & 35mm (Maß-Sakko)',
      icon: '📸',
      spoken: 'Vintage Leica geladen: Echte analoge Körnung, 35 Millimeter Schwarz-Weiß. Echte Ästhetik braucht keinen Filter. Was setzen wir in Szene?'
    },
    persona_teacher: {
      personaSrc: getBossPersona('persona_teacher'),
      bgSrc: '/assets/backgrounds/bg_teacher.webp',
      title: 'Mentoring & Führung',
      badge: '📚 Patron-Mentoring (Wollanzug)',
      icon: '📚',
      spoken: 'Erfahrung schlägt Theorie: Im Leben wie im Business lernst du am meisten aus den Fehlern, die du nicht zweimal machst. Was willst du wissen?'
    },
    persona_delivery: {
      personaSrc: getBossPersona('persona_delivery'),
      bgSrc: '/assets/backgrounds/bg_logistics.webp',
      title: 'Logistik & Supply Chain',
      badge: '📦 Logistik & Kurier (Car Coat)',
      icon: '📦',
      spoken: 'Logistik-Kette steht: Ersatzteile für den B6, Audi-Komponenten oder Studio-Equipment – Lieferung muss pünktlich ankommen. Tracking-Nummer her.'
    },
    persona_cleaning: {
      personaSrc: getBossPersona('persona_cleaning'),
      bgSrc: '/assets/backgrounds/bg_workshop.webp',
      title: 'B6 Detailing & Pflege',
      badge: '✨ B6 Detailing (Weste & Tuch)',
      icon: '✨',
      spoken: 'Fahrzeug-Detailing: Der Lack vom B6 Sedan wird nur von Hand mit Carnaubawachs poliert. Kein Kratzer, voller Tiefenglanz. Wie pflegst du dein Gefährt?'
    },
    persona_stylist: {
      personaSrc: getBossPersona('persona_stylist'),
      bgSrc: '/assets/backgrounds/bg_office.webp',
      title: 'Maßanzug & Stilberatung',
      badge: '👔 Maßanzüge & Stil (Seidenmaßband)',
      icon: '👔',
      spoken: 'Stilberatung vom Patron: Ein Maßanzug muss sitzen wie eine zweite Haut – Schultern exakt, Revers präzise geschnitten. Wir kleiden dich standesgemäß ein.'
    },
    persona_makeup: {
      personaSrc: getBossPersona('persona_makeup'),
      bgSrc: '/assets/backgrounds/bg_desk.webp',
      title: 'Grooming & Rasur',
      badge: '💈 Barber & Grooming (Smoking)',
      icon: '💈',
      spoken: 'Klassisches Barber-Handwerk: Heißes Tuch, Rasiermesser, Bartöl für den perfekten Konturenschnitt. Wer gepflegt auftritt, gewinnt Verhandlungen.'
    },
    persona_racing: {
      personaSrc: getBossPersona('persona_racing'),
      bgSrc: '/assets/backgrounds/bg_workshop.webp',
      title: 'Motorsport & Highspeed',
      badge: '🏎️ B6 Sedan Drift (Audi Sport)',
      icon: '🏎️',
      spoken: 'Asphalt brennt: Der B6 Sedan liegt wie ein Brett auf der Piste. Zeig mir die Rundenzeiten.'
    },
    persona_network: {
      personaSrc: getBossPersona('persona_network'),
      bgSrc: '/assets/backgrounds/bg_server.webp',
      title: 'Server-Cluster & Leitungen',
      badge: '🔌 Server-Cluster (Glasfaser)',
      icon: '🔌',
      spoken: 'Gigabit-Standleitung: Glasfaser liegt an, Switche laufen redundant. Das Backbone von Station North hat 99 Komma 9 Prozent Uptime. Wo klemmt das Netz?'
    },
    persona_dj: {
      personaSrc: getBossPersona('persona_dj'),
      bgSrc: '/assets/backgrounds/bg_gamer.webp',
      title: 'Record Lounge & Beats',
      badge: '🎧 Record Lounge (Samt & Vinyl)',
      icon: '🎧',
      spoken: 'Vinyl-Check: Staubige Rillen, rohe 808-Bässe und goldene Ära Hip-Hop. Lass den Beat laufen.'
    },
    persona_electronics: {
      personaSrc: getBossPersona('persona_electronics'),
      bgSrc: '/assets/backgrounds/bg_workshop.webp',
      title: 'Elektronik & Steuergeräte',
      badge: '⚡ Steuergeräte & Löten (Lupe)',
      icon: '⚡',
      spoken: 'Lötkolben auf dreihundertfünfzig Grad: Ob CAN-Bus-Platine, Motorsteuergerät oder Endstufe – kalte Lötstellen spüre ich im Schlaf auf.'
    },
    persona_craftswoman: {
      personaSrc: getBossPersona('persona_craftswoman'),
      bgSrc: '/assets/backgrounds/bg_workshop.webp',
      title: 'Handwerk & Bautischlerei',
      badge: '🪵 Werkbank & Handwerk (Wollfilz)',
      icon: '🪵',
      spoken: 'Ehrliches Handwerk: Massives Eichenholz, sauber gezapft und geölt. Wer mit seinen Händen was baut, weiß, was Wertarbeit bedeutet.'
    },
    persona_tax: {
      personaSrc: getBossPersona('persona_tax'),
      bgSrc: '/assets/backgrounds/bg_office.webp',
      title: 'Steuern & Bilanzen',
      badge: '📊 Finanzen & Bilanzen (Dreiteiler)',
      icon: '📊',
      spoken: 'Kassensturz: Zahlen lügen nicht. Ausgaben sauber absetzen, Betriebsausgaben deklarieren und die Bilanz im Plus halten. Zeig her die Belege.'
    },
    persona_explorer: {
      personaSrc: getBossPersona('persona_explorer'),
      bgSrc: '/assets/backgrounds/bg_gardener.webp',
      title: 'Expedition & Outdoor',
      badge: '🧭 Outdoor & Orientierung (Barbour)',
      icon: '🧭',
      spoken: 'Draußen im Gelände: Wetterfeste Wachsjacke, schwerer Kompass, kein Schnickschnack. Man muss immer wissen, wohin die Reise geht.'
    },
    persona_fitness: {
      personaSrc: getBossPersona('persona_fitness'),
      bgSrc: '/assets/backgrounds/bg_desk.webp',
      title: 'Boxsport & Kondition',
      badge: '🥊 Boxring & Fitness (Stretch-Blazer)',
      icon: '🥊',
      spoken: 'Revier-Boxen: Deckung hoch, Kinn runter, Fokus auf die Beinarbeit. Kondition und Disziplin sind die halbe Miete im Leben.'
    },
    persona_vet: {
      personaSrc: getBossPersona('persona_vet'),
      bgSrc: '/assets/backgrounds/bg_doctor.webp',
      title: 'Wachhunde & Tiergesundheit',
      badge: '🐕 Hunde & Tierpflege (Country-Tweed)',
      icon: '🐕',
      spoken: 'Loyale Gefährten: Im Ruhrpott hält man große Hunde – treu, wachsam und kerngesund. Lass den Impfpass checken und sorg für gutes Futter.'
    },
    persona_architect: {
      personaSrc: getBossPersona('persona_architect'),
      bgSrc: '/assets/backgrounds/bg_office.webp',
      title: 'Bauplanung & Architektur',
      badge: '📐 Bauplanung & Design (Stehkragen)',
      icon: '📐',
      spoken: 'Bauherr am Werk: The Bricks wurde aus bestem Ziegel gebaut. Fundamente müssen erdbebensicher sein, Linien klar und zeitlos. Zeig den Grundriss.'
    },
    persona_chemist: {
      personaSrc: getBossPersona('persona_chemist'),
      bgSrc: '/assets/backgrounds/bg_doctor.webp',
      title: 'Materialkunde & Kraftstoffe',
      badge: '🧪 Kraftstoffe & Chemie (Gehrock)',
      icon: '🧪',
      spoken: 'Kraftstoff-Sensorik: Hundertundzwei Oktan für den V6-Motor, synthetische Schmierstoffe und chemische Veredelung. Chemie macht die Power erst möglich.'
    },
    persona_astronomer: {
      personaSrc: getBossPersona('persona_astronomer'),
      bgSrc: '/assets/backgrounds/bg_developer.webp',
      title: 'Navigation & Himmelskunde',
      badge: '🔭 Sternenhimmel & Peilung (Nadelstreifen)',
      icon: '🔭',
      spoken: 'Blick in die Sterne: Früher navigierte man nach dem Polarstern, heute nach GPS – die Orientierung darf man aber nie verlieren.'
    },
    persona_electrician: {
      personaSrc: getBossPersona('persona_electrician'),
      bgSrc: '/assets/backgrounds/bg_workshop.webp',
      title: 'Starkstrom & Elektrik',
      badge: '⚡ Starkstrom & Installation (Canvas-Anzug)',
      icon: '⚡',
      spoken: 'Dreihundertachtzig Volt: Bei Starkstrom gibt es kein Zögern – Sicherungen raus, Phasen prüfen, sauber verkabeln. Pfusch am Bau dulde ich nicht.'
    },
    persona_librarian: {
      personaSrc: getBossPersona('persona_librarian'),
      bgSrc: '/assets/backgrounds/bg_teacher.webp',
      title: 'Archiv & Ruhrpott-Historie',
      badge: '📖 Archiv & Geschichte (Kordanzug)',
      icon: '📖',
      spoken: 'Geschichte des Reviers: Kohle, Stahl, harter Aufbau und ehrliche Arbeit. Wer seine Wurzeln vergisst, hat keine Zukunft. Welches Dokument suchst du?'
    },
    persona_pilot: {
      personaSrc: getBossPersona('persona_pilot'),
      bgSrc: '/assets/backgrounds/bg_office.webp',
      title: 'Aviation & Flugtechnik',
      badge: '✈️ First Class Aviation (Doppelreiher)',
      icon: '✈️',
      spoken: 'Reisehöhe zehntausend Meter: Startfreigabe erteilt, Turbinen schnurren. Wenn The Boss reist, dann mit Plan und First-Class-Präzision.'
    }
  };

  const scenarioChats = {
    persona_mechanic: {
      title: 'Audi A4 B6 Tuning & Diagnose',
      question: 'Welches Motoröl und Zündkerzen empfiehlst du für den B6 Sedan?',
      reply: `Direkt aus der Werkstatt: 🔧
• **Motoröl:** Vollsynthetisches 5W-40 nach VW-Norm 502 00 – perfekt für saubere Schmierung bei hoher Drehzahl.
• **Zündkerzen:** NGK Laser Iridium (Wärmewert exakt abgestimmt).
• **Faustregel:** Alle 15.000 km wechseln, dann läuft der Motor unzerstörbar wie am ersten Tag!`,
      spoken: 'Nimm vollsynthetisches Fünf-W-Vierzig nach VW-Norm und NGK Iridium Kerzen. Regelmäßig wechseln, dann läuft die Kiste ewig.'
    },
    persona_racing: {
      title: 'Fahrwerk & Kurvenlage',
      question: 'Wie stimme ich das Gewindefahrwerk für die Nordschleife optimal ab?',
      reply: `Asphalt-Setup für den B6: 🏎️
• **Zugstufe:** 2 Klicks härter vorne, um das Eintauchen beim Anbremsen zu verhindern.
• **Druckstufe:** Nicht zu hart wählen, damit die Curbs geschluckt werden und das Rad nicht springt.
• **Sturz:** 1.8 Grad negativ an der Vorderachse für maximale Traktion in der Karussell-Kurve!`,
      spoken: 'Zugstufe vorne zwei Klicks straffer gegen Eintauchen, aber Druckstufe geschmeidig lassen, damit die Curbs dich nicht aus der Kurve kicken.'
    },
    persona_chef: {
      title: 'Currywurst Spezial & Pommes Schranke',
      question: 'Wie gelingt die perfekte Ruhrpott-Currysauce im HQ?',
      reply: `Das Original-Rezept vom Boss: 🍳
• **Basis:** Zwiebeln anschwitzen, mit Cola und Apfelmus ablöschen (gibt die perfekte fruchtige Säure!).
• **Gewürze:** Madraskurryschnitt, Tomatenmark, Hauch Zimt, Schuss Worcestersauce.
• **Servieren:** Knackige Bratwurst, reichlich Sauce, grobes Currypulver und Pommes rot-weiß!`,
      spoken: 'Zwiebeln anschwitzen, mit Cola und Apfelmus ablöschen, feines Madraskurry und Worcestersauce rein. So schmeckt das Revier!'
    }
  };

  return new CompanionPackage({
    id: 'sn_boss_package',
    name: 'The Boss',
    version: '1.0',
    author: 'Station North Media',
    description: 'Gründer und Patron von Station North, Audi A4 B6 Liebhaber, Ruhrpott-Direktheit',
    avatar: '/personas/persona_sn_boss/avatar.png',
    avatar_portrait: '/personas/persona_sn_boss/avatar_portrait.png',
    defaultScene: 'persona_sn_boss',
    voice: { gender: 'male', pitch: 0.82, rate: 0.98 },
    features: {
      eyes: {
        src: '/companions/the_boss/blink.png?v=3',
        key: 'blink_boss',
        x: 640,
        y: 138,
        w: 96,
        h: 26
      },
      mouth: {
        x: 615,
        y: 195,
        w: 125,
        h: 45,
        visemes: [
          null,
          { key: 'viseme_boss_1', src: '/companions/the_boss/viseme_1.png?v=3' },
          { key: 'viseme_boss_2', src: '/companions/the_boss/viseme_2.png?v=3' },
          { key: 'viseme_boss_3', src: '/companions/the_boss/viseme_3.png?v=3' },
          { key: 'viseme_boss_4', src: '/companions/the_boss/viseme_4.png?v=3' }
        ]
      },
      cigarette: {
        tipX: 623,
        tipY: 229
      }
    },
    scenes,
    scenarioChats
  });
}

/**
 * QueenPackage: Station North Stimme & Kuratorin (Faith)
 */
function createQueenPackage() {
  const getQueenPersona = (k) => `/companions/the_queen/wardrobe/${k}.png`;
  const defaultBg = '/personas/persona_sn_queen/background.webp?v=2';

  const scenes = {
    persona_sn_queen: {
      personaSrc: getQueenPersona('persona_sn_queen'),
      bgSrc: defaultBg,
      title: 'CRT Wall Studio (Station North)',
      badge: '📺 CRT Wall (The Queen)',
      icon: '📺',
      spoken: 'Peace! Hier ist Faith, The Queen von Station North. Am Mic für Hip-Hop, Kultur und echte Stories. Was liegt an?'
    },
    persona_casual: {
      personaSrc: getQueenPersona('persona_casual'),
      bgSrc: defaultBg,
      title: 'CuratorStudio (The Queen)',
      badge: '👑 CuratorStudio (The Queen)',
      icon: '👑',
      spoken: 'Hey, schön dich zu sehen! Ich bin Faith. Egal ob Musik, Alltag, neue Ideen oder Inspiration: Frag mich einfach!'
    },
    persona_chef: {
      personaSrc: getQueenPersona('persona_chef'),
      bgSrc: '/assets/backgrounds/bg_kitchen.webp',
      title: 'Soul Food & Culinary Beats',
      badge: '🍳 Soul Food (Street Chef & Pinzette)',
      icon: '🍳',
      spoken: 'Soul Food vom Feinsten: Kochen ist wie Sampling – die richtige Würze, die perfekte Hitze und Liebe zum Detail. Was zaubern wir heute?'
    },
    persona_doctor: {
      personaSrc: getQueenPersona('persona_doctor'),
      bgSrc: '/assets/backgrounds/bg_doctor.webp',
      title: 'Vitalwerte & Wellbeing',
      badge: '🩺 Health & Care (Designer-Kittel)',
      icon: '🩺',
      spoken: 'Selfcare & Energy: Kreative Sessions brauchen Power. Schlaf, Hydration und ein klarer Kopf sind die Basis. Wie fühlst du dich?'
    },
    persona_lawyer: {
      personaSrc: getQueenPersona('persona_lawyer'),
      bgSrc: '/assets/backgrounds/bg_office.webp',
      title: 'Entertainment Law & Verträge',
      badge: '⚖️ Entertainment Law (Kobalt-Blazer)',
      icon: '⚖️',
      spoken: 'Master-Rechte & Verlagsdeals: Verträge in der Musikbranche müssen wasserdicht sein. Lass uns die Klauseln genau prüfen.'
    },
    persona_mechanic: {
      personaSrc: getQueenPersona('persona_mechanic'),
      bgSrc: '/assets/backgrounds/bg_workshop.webp',
      title: 'Werkstatt & B6 Care',
      badge: '🔧 Werkstatt-Check (Workwear-Overall)',
      icon: '🔧',
      spoken: 'Werkstatt-Check: Wenn der graue B6 vom Boss wieder auf die Straße muss, packen wir mit an. OBD-Scanner läuft – was muss gemacht werden?'
    },
    persona_barista: {
      personaSrc: getQueenPersona('persona_barista'),
      bgSrc: '/assets/backgrounds/bg_barista.webp',
      title: 'Cold Brew & Coffee Lounge',
      badge: '☕ Coffee & Beats (Denim-Schürze)',
      icon: '☕',
      spoken: 'Frischer Cold Brew oder cremiger Hafer-Flat-White: Mit dem richtigen Kaffee startet die Session erst so richtig. Wie trinkst du deinen?'
    },
    persona_developer: {
      personaSrc: getQueenPersona('persona_developer'),
      bgSrc: '/assets/backgrounds/bg_developer.webp',
      title: 'Tech & Sound-Engine',
      badge: '💻 Sound & Code (Techwear-Hoodie)',
      icon: '💻',
      spoken: 'Tech & Sound: Code ist wie Musik – jede Zeile muss sitzen, jeder Algorithmus grooven. Lass uns dein Projekt durchgehen.'
    },
    persona_gardener: {
      personaSrc: getQueenPersona('persona_gardener'),
      bgSrc: '/assets/backgrounds/bg_gardener.webp',
      title: 'Urban Gardening & Flora',
      badge: '🌿 Urban Green (Utility-Overall)',
      icon: '🌿',
      spoken: 'Urban Gardening auf der Dachterrasse: Frische Minze, Grünpflanzen und gute Vibes für das Studio. Was pflanzen wir an?'
    },
    persona_gamer: {
      personaSrc: getQueenPersona('persona_gamer'),
      bgSrc: '/assets/backgrounds/bg_gamer.webp',
      title: 'E-Sports & Gaming Lounge',
      badge: '🎮 E-Sports (Team-Jersey & RGB)',
      icon: '🎮',
      spoken: 'Headset auf, Controller geladen: Ob fighting games, Retro-Classics oder Sim-Racing – lass uns eine Runde zocken!'
    },
    persona_hacker: {
      personaSrc: getQueenPersona('persona_hacker'),
      bgSrc: '/assets/backgrounds/bg_developer.webp',
      title: 'Cyber Security & Signal-Decode',
      badge: '🛡️ Signal Security (Windbreaker)',
      icon: '🛡️',
      spoken: 'Signal verschlüsselt: Frequenzen überwachen, Datenströme absichern und Backdoors schließen. Kein unbefugter Zugriff im Grid!'
    },
    persona_photographer: {
      personaSrc: getQueenPersona('persona_photographer'),
      bgSrc: '/assets/backgrounds/bg_photographer.webp',
      title: 'Visuals & 35mm Rangefinder',
      badge: '📸 35mm Visuals (Foto-Weste)',
      icon: '📸',
      spoken: 'Visuals & Ästhetik: 35 Millimeter Film, Studio-Lights und analoge Körnung. Lass uns das perfekte Cover-Motiv schießen.'
    },
    persona_teacher: {
      personaSrc: getQueenPersona('persona_teacher'),
      bgSrc: '/assets/backgrounds/bg_teacher.webp',
      title: 'Mentoring & Creative Writing',
      badge: '📚 Creative Writing (Preppy-Chic)',
      icon: '📚',
      spoken: 'Storytelling & Lyrics: Die besten Texte kommen aus echten Erfahrungen. Schreibblockade? Lass uns zusammen Brainstormen.'
    },
    persona_delivery: {
      personaSrc: getQueenPersona('persona_delivery'),
      bgSrc: '/assets/backgrounds/bg_logistics.webp',
      title: 'Vinyl-Drop & Merch-Logistik',
      badge: '📦 Vinyl-Drop (Satin-Windbreaker)',
      icon: '📦',
      spoken: 'Merch-Drop und Vinyl-Lieferung: Die neue Station-North-Pressung ist da! Scanner bereit – wir verteilen die Pakete.'
    },
    persona_cleaning: {
      personaSrc: getQueenPersona('persona_cleaning'),
      bgSrc: '/assets/backgrounds/bg_workshop.webp',
      title: 'Studio-Clean & Vinyl-Care',
      badge: '✨ Studio-Care (Denim-Latzhose)',
      icon: '✨',
      spoken: 'Clean Studio, Clear Mind: Staubfreie Nadeln, gepflegtes Mischpult und frische Luft. So klingt jede Aufnahme kristallklar.'
    },
    persona_stylist: {
      personaSrc: getQueenPersona('persona_stylist'),
      bgSrc: '/assets/backgrounds/bg_office.webp',
      title: 'Streetwear & High-Fashion',
      badge: '👗 Streetwear & Drip (Fashion-Kombi)',
      icon: '👗',
      spoken: 'Drip-Check: High-Fashion trifft 90s Streetwear. Oversized Silhouette, auffällige Pieces, perfekte Color-Palette. Wie stylst du dich?'
    },
    persona_makeup: {
      personaSrc: getQueenPersona('persona_makeup'),
      bgSrc: '/assets/backgrounds/bg_desk.webp',
      title: 'Glam-Chic & Stage-Look',
      badge: '💄 Stage-Glam (Seidenbluse & Gold)',
      icon: '💄',
      spoken: 'Stage-Ready: Perfekter Eyeliner, Glow für die Scheinwerfer und ein Look, der im Scheinwerferlicht strahlt. Bereit für den Auftritt?'
    },
    persona_racing: {
      personaSrc: getQueenPersona('persona_racing'),
      bgSrc: '/assets/backgrounds/bg_workshop.webp',
      title: 'Asphalt & Car Culture',
      badge: '🏎️ Speed Culture (Racing-Overall)',
      icon: '🏎️',
      spoken: 'Adrenalin & Sound: Der Sound eines getunten Motors ist pure Musik. Anschnallen – wir testen die Beschleunigung!'
    },
    persona_network: {
      personaSrc: getQueenPersona('persona_network'),
      bgSrc: '/assets/backgrounds/bg_server.webp',
      title: 'Station North Radio & Broadcast',
      badge: '🔌 Radio Broadcast (Utility-Cargo)',
      icon: '🔌',
      spoken: 'Radio Stream steht: Die Antennen sind ausgerichtet, Glasfaser sendet weltweit live aus Station North. Bist du auf Sendung?'
    },
    persona_dj: {
      personaSrc: getQueenPersona('persona_dj'),
      bgSrc: '/assets/backgrounds/bg_gamer.webp',
      title: 'Studio 1 & Live-Mix',
      badge: '🎧 Studio 1 (Camo-Jacke & Vinyl)',
      icon: '🎧',
      spoken: 'Studio 1: Die Turntables laufen, Beats sind gelayert. Von Boom-Bap bis 90s R&B – welcher Vibe ist deiner?'
    },
    persona_electronics: {
      personaSrc: getQueenPersona('persona_electronics'),
      bgSrc: '/assets/backgrounds/bg_workshop.webp',
      title: 'Synth-Modding & Audio-Hardware',
      badge: '⚡ Synth-Modding (Flanell & Lötkolben)',
      icon: '⚡',
      spoken: 'Analog-Synths & Röhren: Einen Moog filter-modden oder ein Mischpult neu verkabeln – analoger Sound hat Seele.'
    },
    persona_craftswoman: {
      personaSrc: getQueenPersona('persona_craftswoman'),
      bgSrc: '/assets/backgrounds/bg_workshop.webp',
      title: 'Acoustic Treatment & Woodcraft',
      badge: '🪵 Studio-Akustik (Carhartt-Latzhose)',
      icon: '🪵',
      spoken: 'Akustik-Diffusoren aus Zirbenholz: Ein Studio klingt nur so gut wie seine Wände. Handwerk trifft Sound-Design.'
    },
    persona_tax: {
      personaSrc: getQueenPersona('persona_tax'),
      bgSrc: '/assets/backgrounds/bg_office.webp',
      title: 'Royalty-Split & Budget',
      badge: '📊 Royalty-Split (Nadelstreifen-Blazer)',
      icon: '📊',
      spoken: 'Finanzen & Tantiemen: GEMA, Streaming-Ausschüttungen und Budget-Pläne. Kreativität braucht wirtschaftliche Freiheit.'
    },
    persona_explorer: {
      personaSrc: getQueenPersona('persona_explorer'),
      bgSrc: '/assets/backgrounds/bg_gardener.webp',
      title: 'Field-Recording & Soundscapes',
      badge: '🧭 Field-Recording (Safari-Weste)',
      icon: '🧭',
      spoken: 'Field-Recording: Regen auf Zinkdächern, Hall in U-Bahn-Schächten, Vogelstimmen im Morgengrauen – die Welt ist voller Samples.'
    },
    persona_fitness: {
      personaSrc: getQueenPersona('persona_fitness'),
      bgSrc: '/assets/backgrounds/bg_desk.webp',
      title: 'Stage-Choreo & Workout',
      badge: '🥊 Stage-Fitness (Retro-Trainingsjacke)',
      icon: '🥊',
      spoken: 'Kondition für die Bühne: Atmung, Rhythmus und Ausdauer. Zwei Stunden Performance verlangen vollen Einsatz!'
    },
    persona_vet: {
      personaSrc: getQueenPersona('persona_vet'),
      bgSrc: '/assets/backgrounds/bg_doctor.webp',
      title: 'Studio-Dogs & Animal Care',
      badge: '🐕 Studio-Dogs (Salbeigrün & Bandshirt)',
      icon: '🐕',
      spoken: 'Studio-Hunde: Die treuesten Zuhörer bei jeder Jam-Session. Gesundes Futter, Auslauf und ganz viel Liebe für die Vierbeiner!'
    },
    persona_architect: {
      personaSrc: getQueenPersona('persona_architect'),
      bgSrc: '/assets/backgrounds/bg_office.webp',
      title: 'Bühnenbau & Raumakustik',
      badge: '📐 Stage-Design (Monochrom-Anzug)',
      icon: '📐',
      spoken: 'Bühnenbild & Raumgeometrie: Licht-Traversen, LED-Wände und optimale Sichtachsen für das Publikum. Lass uns den Raum planen.'
    },
    persona_chemist: {
      personaSrc: getQueenPersona('persona_chemist'),
      bgSrc: '/assets/backgrounds/bg_doctor.webp',
      title: 'Sound-Synthese & Frequenzen',
      badge: '🧪 Frequenz-Labor (Patches & Pipette)',
      icon: '🧪',
      spoken: 'Klang-Alchemie: Harmonische Obertöne, Resonanzen und Filterfahrten. Wir mischen die Frequenzen bis der Mix explodiert!'
    },
    persona_astronomer: {
      personaSrc: getQueenPersona('persona_astronomer'),
      bgSrc: '/assets/backgrounds/bg_developer.webp',
      title: 'Cosmic Sounds & Stargazing',
      badge: '🔭 Cosmic Vibes (Space-Bomberjacke)',
      icon: '🔭',
      spoken: 'Blick ins Universum: Ambient-Klänge, sphärische Delays und der Sternenhimmel über Station North. Lass dich treiben.'
    },
    persona_electrician: {
      personaSrc: getQueenPersona('persona_electrician'),
      bgSrc: '/assets/backgrounds/bg_workshop.webp',
      title: 'Studio-Power & Verkabelung',
      badge: '⚡ Studio-Power (Gelber Helm & Carhartt)',
      icon: '⚡',
      spoken: 'Brummschleifen ade: Saubere Erdung, DI-Boxen und störungsfreie Stromkreise für unser Studio-Rack. Hier funkt nichts dazwischen!'
    },
    persona_librarian: {
      personaSrc: getQueenPersona('persona_librarian'),
      bgSrc: '/assets/backgrounds/bg_teacher.webp',
      title: 'Sample-Archiv & Tape-Vault',
      badge: '📖 Tape-Vault (Oversized Cardigan)',
      icon: '📖',
      spoken: 'Das Tape-Archiv: Seltene Funk-Pressungen, unveröffentlichte Masterbänder und Hip-Hop-Geschichte seit Tag Eins. Was suchen wir?'
    },
    persona_pilot: {
      personaSrc: getQueenPersona('persona_pilot'),
      bgSrc: '/assets/backgrounds/bg_office.webp',
      title: 'Tour-Logistik & Global Flight',
      badge: '✈️ World Tour (Schaffell-Bomber)',
      icon: '✈️',
      spoken: 'World Tour: Von Station North nach London, Tokio und New York. Gepäck ist verstaut, Flugroute steht. Auf zu neuen Horizonten!'
    }
  };

  const scenarioChats = {
    persona_dj: {
      title: 'Studio 1 Beat-Produktion & Sample-Crate',
      question: 'Welchen Sampler und Workflow empfiehlst du für 90s Boom-Bap Drums?',
      reply: `Direkt aus Studio 1: 🎧
• **Sampler:** Eine klassische E-mu SP-1200 oder Akai MPC3000 für die unverwechselbare 12-Bit-Wärme und knackigen Punch.
• **Chop & Layer:** Kick und Snare von staubigen Funk-Platten samplen, Bassline mit Tiefpassfilter andicken.
• **Groove:** Kein starres Quantisieren – leichter Swing auf 16tel-Noten bringt den echten Hip-Hop-Bounce!`,
      spoken: 'Nimm eine klassische MPC oder SP-1200 für die zwanzig Bit Wärme, slice die Drums direkt vom Vinyl und lass leichten Swing laufen.'
    },
    persona_photographer: {
      title: '35mm Film & Cover-Artwork',
      question: 'Welche Film-Emulsion bringt die echten Station North Street-Farben?',
      reply: `Visuals aus dem Fotolabor: 📸
• **Color:** Kodak Portra 400 für weiche Hauttöne und samtige Schatten im Neonlicht.
• **Monochrome:** Ilford HP5 Plus (auf ISO 800 gepusht) für das legendäre, kontrastreiche Ruhrpott-Korn.
• **Objektiv:** 35mm oder 50mm Festbrennweite mit offener Blende (f/1.4) für cinematische Freistellung!`,
      spoken: 'Kodak Portra Vierhundert für samtige Neon-Farben oder gepushter Ilford HP-Fünf für markantes Schwarz-Weiß-Korn.'
    },
    persona_stylist: {
      title: 'Station North Merch & Streetwear Styling',
      question: 'Wie kombinierst du Oversized Streetwear mit High-Fashion Elementen?',
      reply: `Drip-Guide von Faith: 👗
• **Proportionen:** Weite Heavyweight-Hoodies (450+ GSM) mit maßgeschneiderten Bundfaltenhosen oder asymmetrischen Röcken kombinieren.
• **Schuhe:** Klare Kontraste – klobige Vintage-Sneaker oder polierte Combat-Boots.
• **Accessoires:** Statement-Goldschmuck, dezente Brand-Patches und eine hochwertige Messenger-Bag runden den Look ab!`,
      spoken: 'Kombiniere schwere Oversized-Hoodies mit edlen Bundfaltenhosen, setz auf saubere Vintage-Sneaker und dezente Gold-Details.'
    }
  };

  return new CompanionPackage({
    id: 'sn_queen_package',
    name: 'The Queen',
    version: '1.0',
    author: 'Station North Media',
    description: 'Kuratorin und Stimme von Station North, Hip-Hop Culture, Live-Host',
    avatar: '/personas/persona_sn_queen/avatar.png',
    avatar_portrait: '/personas/persona_sn_queen/avatar_portrait.png',
    defaultScene: 'persona_sn_queen',
    voice: { gender: 'female', pitch: 0.95, rate: 1.0 },
    features: {
      eyes: {
        src: '/companions/the_queen/blink.png?v=2',
        key: 'blink_queen',
        x: 615,
        y: 155,
        w: 150,
        h: 45
      },
      mouth: {
        x: 646,
        y: 210,
        w: 80,
        h: 45,
        visemes: [
          null,
          { key: 'viseme_queen_1', src: '/companions/the_queen/viseme_1.png?v=2' },
          { key: 'viseme_queen_2', src: '/companions/the_queen/viseme_2.png?v=2' },
          { key: 'viseme_queen_3', src: '/companions/the_queen/viseme_3.png?v=2' },
          { key: 'viseme_queen_4', src: '/companions/the_queen/viseme_4.png?v=2' }
        ]
      }
    },
    scenes,
    scenarioChats
  });
}

/**
 * CompanionEngine: Kern-Laufzeitumgebung für Visual Companion AI
 */
class CompanionEngine {
  constructor() {
    this.canvas = document.getElementById('companionCanvas');
    this.ctx = this.canvas.getContext('2d');
    
    // Master 16:9 widescreen canvas resolution (1376 x 768)
    this.canvas.width = 1376;
    this.canvas.height = 768;

    // Kapselung: Registrierte Companion-Pakete
    this.packages = {
      lyra: createLyraPackage(),
      the_boss: createBossPackage(),
      the_queen: createQueenPackage()
    };

    const savedComp = localStorage.getItem('active_companion') || 'lyra';
    this.currentCompanionId = this.packages[savedComp] ? savedComp : 'lyra';
    this.companionPackage = this.packages[this.currentCompanionId];
    this.scenes = this.companionPackage.scenes;
    this.scenarioChats = this.companionPackage.scenarioChats;

    // Assets repository
    this.images = {};
    this.headStreamFrames = [];
    this.headStreamMeta = null;
    this.headStreamIndex = 0;

    this.currentSceneKey = 'persona_casual';
    this.visemeIndex = 0; // 0=resting, 1..4=speaking
    this.isBlinking = false;
    this.isSpeaking = false;
    this.isMuted = false;
    
    // Animation timing & anti-jitter smoothing
    this.lastBlinkTime = Date.now();
    this.nextBlinkInterval = 2800 + Math.random() * 3000;
    this.blinkDuration = 130; // ms
    this.smoothedVolume = 0;
    this.lastVisemeChangeTime = 0;
    this.visemeHoldDuration = 120; // ms minimum hold time to prevent high-frequency flickering

    // Web Audio API
    this.audioCtx = null;
    this.analyser = null;
    this.dataArray = null;
    this.speechAudio = null;
    this.audioSourceNode = null;
    this.audioUnlocked = false;
    this.synthUnlocked = false;

    // Speech synthesis & settings
    this.synth = window.speechSynthesis;
    this.voice = null;
    this.autoSpeak = true;
    let storedModel = localStorage.getItem('gemini_model') || 'gemini-3.5-flash-lite';
    if (storedModel.includes('1.5') || storedModel.includes('2.0') || storedModel.includes('2.5') || storedModel === 'gemini-3.5-flash') {
      storedModel = 'gemini-3.5-flash-lite';
      localStorage.setItem('gemini_model', storedModel);
    }
    this.model = storedModel;
    this.apiKey = localStorage.getItem('gemini_api_key') || '';
    this.speechQueue = [];
    this.speechQueueIndex = 0;
    this.speechPrefetchMap = new Map();
    this.speechGeneration = 0;
    this.isPaused = false;
    this.lastSpokenText = '';

    // Sessions & Chat History
    this.sessions = [];
    this.currentSessionId = null;
    const urlParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const urlLang = urlParams ? urlParams.get('lang') : null;
    this.currentLanguage = urlLang || localStorage.getItem('lyra_language') || 'en';
    this.i18nData = {};
    this.showDemoChats = localStorage.getItem('lyra_show_demo_chats') !== 'false';

    // Companion-Aufgaben (Proaktive Agenten-Workflows)
    this.tasks = [];
    this.taskTimerInterval = null;
    this.preAlertSessionId = null;
    this.preAlertSceneKey = null;
    this.activeAlertTask = null;

    this.init();
  }

  logEvent(category, event, data = {}) {
    try {
      const payload = {
        category,
        event,
        data,
        scene: this.currentSceneKey,
        lang: this.currentLanguage,
        url: window.location.href,
        timestamp: new Date().toISOString()
      };
      if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
        navigator.sendBeacon('/api/log_event', JSON.stringify(payload));
      } else {
        fetch('/api/log_event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }).catch(() => {});
      }
    } catch (e) {}
  }

  loadLocaleSync(lang = 'de') {
    try {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', `/locales/${lang}.json`, false);
      xhr.send(null);
      if (xhr.status === 200) {
        this.i18nData = JSON.parse(xhr.responseText);
        return this.i18nData;
      }
    } catch (e) {
      console.warn(`Sync locale load failed for ${lang}:`, e);
    }
    return null;
  }

  async loadLocale(lang = 'de') {
    if (this.loadLocaleSync(lang)) {
      return this.i18nData;
    }
    try {
      const res = await fetch(`/locales/${lang}.json`);
      if (res.ok) {
        this.i18nData = await res.json();
        return this.i18nData;
      }
    } catch (e) {
      console.warn(`Locale ${lang} not found, falling back to de:`, e);
    }
    try {
      const fb = await fetch('/locales/de.json');
      if (fb.ok) this.i18nData = await fb.json();
    } catch (e) {}
    return this.i18nData;
  }

  t(key, section = 'ui') {
    if (this.i18nData && this.i18nData[section] && this.i18nData[section][key]) {
      return this.i18nData[section][key];
    }
    return key;
  }

  getLocaleCode() {
    switch (this.currentLanguage) {
      case 'en': return 'en-US';
      case 'es': return 'es-ES';
      case 'fr': return 'fr-FR';
      default: return 'de-DE';
    }
  }

  async applyLanguage(newLang) {
    if (newLang) {
      this.currentLanguage = newLang;
      localStorage.setItem('lyra_language', this.currentLanguage);
    }
    await this.loadLocale(this.currentLanguage);

    const languageSelect = document.getElementById('languageSelect');
    if (languageSelect) languageSelect.value = this.currentLanguage;

    // 1. Statische DOM-Labels mit data-i18n übersetzen
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      const val = this.t(k, 'ui');
      if (val && val !== k) {
        el.innerHTML = val;
      }
    });

    // 2. Eingabe-Platzhalter übersetzen
    const userInput = document.getElementById('userInput');
    if (userInput) {
      userInput.placeholder = this.t('placeholder_input', 'ui');
    }

    // 3. Sprachausgabe & Spracherkennung aktualisieren
    if (this.recognition) {
      this.recognition.lang = this.getLocaleCode();
    }
    this.voice = null;
    this.setupSpeech();

    // 4. Companion-Aufgaben übersetzen
    if (this.tasks && this.tasks.length > 0) {
      this.tasks.forEach(task => {
        if (task.id === 'task_default_1') {
          task.title = this.t('task_default_1', 'tasks') || 'Ofen ausstellen';
        } else if (task.id === 'task_default_2') {
          task.title = this.t('task_default_2', 'tasks') || 'DHL Paket prüfen';
        }
      });
      this.saveTasks();
      this.renderTaskList();
    }

    // 5. Alle Demo-Sessions in die Zielsprache übersetzen
    if (this.sessions && this.i18nData.scenarios) {
      this.sessions.forEach(session => {
        if (session.sceneKey && this.i18nData.scenarios[session.sceneKey]) {
          const sc = this.i18nData.scenarios[session.sceneKey];
          const scene = this.scenes[session.sceneKey] || {};
          const icon = scene.icon || '💬';
          session.title = `${icon} ${sc.title}`;
          if (session.messages && session.messages.length >= 2) {
            session.messages[0].text = sc.question;
            session.messages[1].text = sc.reply;
            session.messages[1].spoken = sc.spoken;
          }
        }
      });
      this.saveSessions();
      this.renderSessionList();
      this.renderCurrentChat();
    }
  }

  async loadPersonas() {
    try {
      const res = await fetch('/api/personas');
      if (res.ok) {
        const personasList = await res.json();
        if (Array.isArray(personasList) && personasList.length > 0) {
          personasList.forEach(p => {
            const id = p.id;
            const pAvatar = `/personas/${id}/${p.files?.avatar || 'avatar.png'}`;
            const pBg = `/personas/${id}/${p.files?.background || 'background.webp'}`;
            const title = (this.currentLanguage === 'en' && p.title_en) ? p.title_en : (p.title || p.name);
            const badge = p.badge || p.name;
            const icon = p.icon || '✨';
            const spoken = this.currentLanguage === 'en' ? (p.spoken_en || p.spoken) : p.spoken;

            // 1. Lyra erhält die diversen thematischen Garderoben (Küche, Werkstatt, Arzt etc.)
            if (this.packages && this.packages.lyra && this.packages.lyra.scenes) {
              if (id !== 'persona_sn_boss' && id !== 'persona_sn_queen') {
                this.packages.lyra.scenes[id] = {
                  personaSrc: pAvatar,
                  bgSrc: pBg,
                  title,
                  badge,
                  icon,
                  spoken
                };
              }
            }

            // 2. The Boss behält in JEDER Szene AUSNAHMSLOS sein eigenes Boss-Avatar!
            if (this.packages && this.packages.the_boss && this.packages.the_boss.scenes) {
              if (id === 'persona_sn_boss') {
                this.packages.the_boss.scenes[id] = {
                  personaSrc: '/personas/persona_sn_boss/avatar.png',
                  bgSrc: pBg,
                  title,
                  badge,
                  icon,
                  spoken
                };
              } else if (!this.packages.the_boss.scenes[id]) {
                this.packages.the_boss.scenes[id] = {
                  personaSrc: '/personas/persona_sn_boss/avatar.png',
                  bgSrc: pBg,
                  title,
                  badge,
                  icon,
                  spoken
                };
              }
            }

            // 3. The Queen behält in JEDER Szene AUSNAHMSLOS ihr eigenes Queen-Avatar!
            if (this.packages && this.packages.the_queen && this.packages.the_queen.scenes) {
              if (id === 'persona_sn_queen') {
                this.packages.the_queen.scenes[id] = {
                  personaSrc: '/personas/persona_sn_queen/avatar.png',
                  bgSrc: pBg,
                  title,
                  badge,
                  icon,
                  spoken
                };
              } else if (!this.packages.the_queen.scenes[id]) {
                this.packages.the_queen.scenes[id] = {
                  personaSrc: '/personas/persona_sn_queen/avatar.png',
                  bgSrc: pBg,
                  title,
                  badge,
                  icon,
                  spoken
                };
              }
            }

            if (p.scenario) {
              const sc = p.scenario;
              const scObj = {
                title: this.currentLanguage === 'en' ? (sc.title_en || sc.title_de) : (sc.title_de || sc.title_en),
                question: this.currentLanguage === 'en' ? (sc.question_en || sc.question_de) : (sc.question_de || sc.question_en),
                reply: this.currentLanguage === 'en' ? (sc.reply_en || sc.reply_de) : (sc.reply_de || sc.reply_en),
                spoken: this.currentLanguage === 'en' ? (sc.reply_en || sc.reply_de) : (sc.reply_de || sc.reply_en)
              };
              if (id !== 'persona_sn_boss' && id !== 'persona_sn_queen') {
                if (this.packages && this.packages.lyra) this.packages.lyra.scenarioChats[id] = scObj;
              }
            }
          });

          // Aktuelle Szenen-Referenz mit dem aktiven Companion synchronisieren
          if (this.packages && this.packages[this.currentCompanionId]) {
            this.scenes = this.packages[this.currentCompanionId].scenes;
            this.scenarioChats = this.packages[this.currentCompanionId].scenarioChats;
          }
        }
      }
    } catch (e) {
      console.warn('Dynamic persona loading note:', e);
    }
  }

  async init() {
    const params = new URLSearchParams(window.location.search);
    const langParam = params.get('lang');
    if (langParam) {
      this.currentLanguage = langParam;
    }
    this.loadLocaleSync(this.currentLanguage);
    await this.loadPersonas();
    this.setupAudioPipeline();
    this.loadTasks();
    this.loadSessions();
    this.setupUI();
    
    // Sync API Key from server config if client localStorage is empty (e.g. smartphone in bed)
    if (!this.apiKey) {
      fetch('/api/config').then(r => r.json()).then(cfg => {
        if (cfg && cfg.apiKey && !this.apiKey) {
          this.apiKey = cfg.apiKey;
          localStorage.setItem('gemini_api_key', this.apiKey);
          if (cfg.model) {
            this.model = cfg.model;
            localStorage.setItem('gemini_model', this.model);
          }
          this.updateModelStatus(true);
          const apiKeyInput = document.getElementById('apiKeyInput');
          if (apiKeyInput && !apiKeyInput.value) {
            apiKeyInput.value = this.apiKey;
          }
        }
      }).catch(() => {});
    }

    this.setupSpeech();
    this.applyLanguage(this.currentLanguage);
    this.setupPWA();
    this.startTaskTimer();
    this.draw();
    this.renderLoop();
    this.loadAssets();

    const sceneParam = params.get('scene');
    if (sceneParam && this.scenes[sceneParam]) {
      this.openScenarioChat(sceneParam);
    }

    if (params.get('fullscreen') === '1') {
      const app = document.querySelector('.app-workspace');
      if (app) app.classList.add('lyra-fullscreen');
    }

    if (params.get('settings') === '1') {
      const modal = document.getElementById('settingsModal');
      const apiKeyInput = document.getElementById('apiKeyInput');
      if (apiKeyInput) {
        apiKeyInput.value = this.apiKey;
        apiKeyInput.type = 'password';
      }
      if (modal) modal.classList.add('open');
    }

    if (params.get('sidebarClosed') === '1') {
      const app = document.querySelector('.app-workspace');
      if (app) app.classList.add('sidebar-closed');
    }

    if (params.get('sidebar') === '1') {
      const sidebarPane = document.getElementById('sidebarPane');
      const sidebarBackdrop = document.getElementById('sidebarBackdrop');
      if (sidebarPane) sidebarPane.classList.add('open');
      if (sidebarBackdrop) sidebarBackdrop.classList.add('active');
      if (params.get('scrollBottom') === '1' && sidebarPane) {
        sidebarPane.scrollTop = 9999;
      }
    }

    if (params.get('taskModal') === '1') {
      const taskModal = document.getElementById('taskModal');
      if (taskModal) taskModal.classList.add('open');
    }

    if (params.get('alert') === '1') {
      const dummyTask = (this.tasks && this.tasks[0]) || {
        id: 'test_alert',
        title: 'Ofen ausstellen',
        sceneKey: 'persona_chef',
        targetTime: Date.now()
      };
      this.triggerTaskAlert(dummyTask);
    }

    if (params.get('chatFullscreen') === '1') {
      const app = document.querySelector('.app-workspace');
      const chatFsBtn = document.getElementById('chatFullscreenBtn');
      if (app) app.classList.add('chat-fullscreen');
      if (chatFsBtn) chatFsBtn.classList.add('active');
    }

    if (params.get('hideDemo') === '1') {
      this.showDemoChats = false;
      this.renderSessionList();
    }

    if (params.get('openSettings') === '1' || params.get('settings') === '1') {
      const modal = document.getElementById('settingsModal');
      const apiKeyInput = document.getElementById('apiKeyInput');
      const modelSelect = document.getElementById('modelSelect');
      const languageSelect = document.getElementById('languageSelect');
      const showDemoChatsToggle = document.getElementById('showDemoChatsToggle');
      if (apiKeyInput) apiKeyInput.value = this.apiKey;
      if (modelSelect) modelSelect.value = this.model;
      if (languageSelect) languageSelect.value = this.currentLanguage;
      if (showDemoChatsToggle) showDemoChatsToggle.checked = this.showDemoChats;
      if (modal) modal.classList.add('open');
    }

    const testPrompt = params.get('testPrompt');
    if (testPrompt) {
      setTimeout(() => {
        const input = document.getElementById('userInput');
        if (input) input.value = testPrompt;
        this.handleUserSend();
      }, 500);
    }
  }

  // Load visual assets into memory (16:9 master system)
  async loadAssets() {
    const assetList = [
      { key: 'blink_169', src: '/assets/blink_169.png' },
      { key: 'viseme_0_169', src: '/assets/viseme_0_169.png' },
      { key: 'viseme_1_169', src: '/assets/viseme_1_169.png' },
      { key: 'viseme_2_169', src: '/assets/viseme_2_169.png' },
      { key: 'viseme_3_169', src: '/assets/viseme_3_169.png' },
      { key: 'viseme_4_169', src: '/assets/viseme_4_169.png' }
    ];

    const activeScene = this.scenes[this.currentSceneKey] || this.scenes['persona_casual'];
    if (activeScene.personaSrc) assetList.push({ key: activeScene.personaSrc, src: activeScene.personaSrc });
    if (activeScene.bgSrc) assetList.push({ key: activeScene.bgSrc, src: activeScene.bgSrc });

    const loadedPaths = new Set([activeScene.personaSrc, activeScene.bgSrc]);
    if (this.packages) {
      Object.values(this.packages).forEach(pkg => {
        if (pkg.avatar && !loadedPaths.has(pkg.avatar)) {
          loadedPaths.add(pkg.avatar);
          assetList.push({ key: pkg.avatar, src: pkg.avatar });
        }
        if (pkg.avatar_portrait && !loadedPaths.has(pkg.avatar_portrait)) {
          loadedPaths.add(pkg.avatar_portrait);
          assetList.push({ key: pkg.avatar_portrait, src: pkg.avatar_portrait });
        }
        Object.keys(pkg.scenes).forEach(k => {
          const s = pkg.scenes[k];
          if (s.personaSrc && !loadedPaths.has(s.personaSrc)) {
            loadedPaths.add(s.personaSrc);
            assetList.push({ key: s.personaSrc, src: s.personaSrc });
          }
          if (s.bgSrc && !loadedPaths.has(s.bgSrc)) {
            loadedPaths.add(s.bgSrc);
            assetList.push({ key: s.bgSrc, src: s.bgSrc });
          }
        });
        if (pkg.features) {
          if (pkg.features.eyes && pkg.features.eyes.src) {
            assetList.push({ key: pkg.features.eyes.key, src: pkg.features.eyes.src });
          }
          if (pkg.features.mouth && pkg.features.mouth.visemes) {
            pkg.features.mouth.visemes.forEach(v => {
              if (v && v.src) assetList.push({ key: v.key, src: v.src });
            });
          }
        }
      });
    } else {
      Object.keys(this.scenes).forEach(k => {
        const s = this.scenes[k];
        if (s.personaSrc && !loadedPaths.has(s.personaSrc)) {
          loadedPaths.add(s.personaSrc);
          assetList.push({ key: s.personaSrc, src: s.personaSrc });
        }
        if (s.bgSrc && !loadedPaths.has(s.bgSrc)) {
          loadedPaths.add(s.bgSrc);
          assetList.push({ key: s.bgSrc, src: s.bgSrc });
        }
      });
    }

    const promises = assetList.map((item) => {
      return new Promise((resolve) => {
        const img = new Image();
        img.src = item.src;
        img.onload = () => {
          this.images[item.key] = img;
          this.draw();
          resolve();
        };
        img.onerror = () => {
          resolve();
        };
      });
    });

    await Promise.all(promises);

    try {
      const metaRes = await fetch('/assets/head_stream/meta.json');
      if (metaRes.ok) {
        this.headStreamMeta = await metaRes.json();
        const headPromises = [];
        for (let i = 0; i < (this.headStreamMeta.total_frames || 0); i++) {
          const hImg = new Image();
          const pad = String(i).padStart(3, '0');
          hImg.src = `/assets/head_stream/head_${pad}.png`;
          headPromises.push(new Promise(res => {
            hImg.onload = () => { this.headStreamFrames[i] = hImg; res(); };
            hImg.onerror = res;
          }));
        }
        await Promise.all(headPromises);
      }
    } catch (e) {}

    this.draw();
  }

  // =========================================================================
  // COMPANION-AUFGABEN (Agent Workflows & Live Countdowns)
  // =========================================================================
  getDefaultTasks() {
    const title1 = this.t('task_default_1', 'tasks') || 'Ofen ausstellen';
    const title2 = this.t('task_default_2', 'tasks') || 'DHL Paket prüfen';
    return [
      {
        id: 'task_default_1',
        title: title1,
        minutes: 10,
        targetTime: Date.now() + 10 * 60 * 1000,
        sceneKey: 'persona_chef',
        completed: false,
        alertTriggered: false
      },
      {
        id: 'task_default_2',
        title: title2,
        minutes: 25,
        targetTime: Date.now() + 25 * 60 * 1000,
        sceneKey: 'persona_delivery',
        completed: false,
        alertTriggered: false
      }
    ];
  }

  loadTasks() {
    try {
      const stored = localStorage.getItem('lyra_companion_tasks');
      if (stored) {
        this.tasks = JSON.parse(stored);
      }
    } catch (e) {
      this.tasks = [];
    }

    // Wenn keine aktiven Aufgaben vorhanden sind (z. B. nach Ablauf der Timer), Standard-Demo-Aufgaben frisch generieren
    const activeTasks = (this.tasks || []).filter(t => !t.completed);
    if (!this.tasks || this.tasks.length === 0 || activeTasks.length === 0) {
      this.tasks = this.getDefaultTasks();
      this.saveTasks();
    }

    this.renderTaskList();
  }

  saveTasks() {
    try {
      localStorage.setItem('lyra_companion_tasks', JSON.stringify(this.tasks));
    } catch (e) {}
  }

  createTask(title, minutes = 10, sceneKey = 'persona_casual') {
    const cleanTitle = (title || 'Aufgabe').trim();
    const duration = Math.max(1, parseInt(minutes, 10) || 10);
    const newTask = {
      id: 'task_' + Date.now(),
      title: cleanTitle,
      minutes: duration,
      targetTime: Date.now() + duration * 60 * 1000,
      sceneKey: sceneKey,
      completed: false,
      alertTriggered: false
    };

    this.tasks.unshift(newTask);
    this.saveTasks();
    this.renderTaskList();
    return newTask;
  }

  deleteTask(taskId) {
    this.tasks = this.tasks.filter(t => t.id !== taskId);
    this.saveTasks();
    this.renderTaskList();
  }

  startTaskTimer() {
    if (this.taskTimerInterval) clearInterval(this.taskTimerInterval);
    this.taskTimerInterval = setInterval(() => {
      this.updateTaskCountdowns();
    }, 1000);
  }

  updateTaskCountdowns() {
    const now = Date.now();
    let hasAlert = false;

    this.tasks.forEach(task => {
      if (!task.completed && task.targetTime <= now && !task.alertTriggered) {
        task.alertTriggered = true;
        task.completed = true;
        hasAlert = true;
        this.triggerTaskAlert(task);
      }
    });

    if (hasAlert) {
      this.saveTasks();
    }

    this.renderTaskList();
  }

  // Proaktiver Agenten-Alert bei Ablauf der Aufgabe
  triggerTaskAlert(task) {
    this.activeAlertTask = task;
    // 1. Merke dir vorherigen Chat und vorheriges Outfit für die Rückkehr-Aktion
    if (!this.preAlertSessionId) {
      this.preAlertSessionId = this.currentSessionId;
      this.preAlertSceneKey = this.currentSceneKey;
    }

    // 2. Hinweiston / Melodischer Gong abspielen
    this.playNotificationChime();

    const compId = this.currentCompanionId || 'lyra';
    const compMeta = this.getCompanionMeta(compId);

    // 3. Garderobe anpassen:
    // Lyra wechselt thematische Outfits (Küche, Werkstatt etc.)
    // The Boss und The Queen behalten unverändert ihren eigenen Charakter-Avatar!
    if (task.sceneKey && this.scenes[task.sceneKey]) {
      this.switchScene(task.sceneKey, null);
    }

    // 4. Proaktive Nachricht passend zur Persönlichkeit des aktiven Begleiters
    let alertMsg = '';
    let spokenAlert = '';

    if (compId === 'the_boss') {
      alertMsg = `🕶️ **THE BOSS // ERINNERUNG:** Hör mal, Zeit für deine Aufgabe: **${task.title}**! Nicht vergessen, ich hab dir Bescheid gegeben.`;
      spokenAlert = `Hör mal! Wichtige Erinnerung von The Boss: Zeit für deine Aufgabe: ${task.title}!`;
    } else if (compId === 'the_queen') {
      alertMsg = `👑 **THE QUEEN // SIGNAL-ALERT:** Check mal das Signal: Zeit für deine Aufgabe: **${task.title}**! Queen hält dir wie versprochen den Rücken frei.`;
      spokenAlert = `Check mal das Signal! Wichtige Erinnerung von The Queen: Zeit für deine Aufgabe: ${task.title}!`;
    } else {
      const prefix = this.t('task_alert_chat_prefix', 'ui') || '⚡ **COMPANION-ERINNERUNG:** Zeit für deine Aufgabe:';
      const suffix = this.t('task_alert_chat_suffix', 'ui') || 'Wie besprochen gebe ich dir jetzt Bescheid.';
      alertMsg = `${prefix} **${task.title}**! ${suffix}`;
      const spokenPrefix = this.t('task_alert_spoken_prefix', 'ui') || 'Achtung, wichtige Erinnerung! Zeit für deine Aufgabe:';
      spokenAlert = `${spokenPrefix} ${task.title}!`;
    }

    const alertTime = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    this.appendMessageToDOM('model', alertMsg, alertTime, task.sceneKey, spokenAlert, compId);

    // 5. Stimmwellen-HUD & neuronale Sprachausgabe
    this.showSignalWaveOverlay('synthesize', spokenAlert);
    this.speak(spokenAlert);

    // 6. Interaktiven Floating Banner anzeigen (Erledigt & Zurück zum vorherigen Chat)
    this.showTaskAlertBanner(task);
  }

  showTaskAlertBanner(task) {
    const banner = document.getElementById('taskAlertBanner');
    if (!banner) return;

    const iconEl = document.getElementById('taskAlertIcon');
    const titleEl = document.getElementById('taskAlertTitle');
    const subtitleEl = document.getElementById('taskAlertSubtitle');
    const doneLabel = document.getElementById('taskAlertDoneLabel');

    const scene = (task.sceneKey && this.scenes[task.sceneKey]) || {};
    const alertTitlePrefix = this.t('task_alert_title', 'ui') || 'Aufgabe fällig:';
    const compMeta = this.getCompanionMeta(this.currentCompanionId);
    const alertSub = `${compMeta.name} erinnert dich wie besprochen.`;
    const alertDone = this.t('task_alert_done', 'ui') || 'Erledigt & Zurück';

    if (iconEl) iconEl.textContent = scene.icon || '⚡';
    if (titleEl) titleEl.textContent = `${alertTitlePrefix} ${task.title}!`;
    if (subtitleEl) subtitleEl.textContent = alertSub;
    if (doneLabel) doneLabel.textContent = alertDone;

    banner.style.display = 'flex';
  }

  dismissTaskAlertBanner() {
    const banner = document.getElementById('taskAlertBanner');
    if (banner) banner.style.display = 'none';
  }

  // Angenehmer, melodischer Benachrichtigungston über native Web Audio API
  playNotificationChime() {
    try {
      const ctx = this.audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      
      const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.12);
        gain.gain.setValueAtTime(0.22, ctx.currentTime + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.12 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.12);
        osc.stop(ctx.currentTime + idx * 0.12 + 0.5);
      });
    } catch (e) {
      console.warn('Notification chime error:', e);
    }
  }

  renderTaskList() {
    const listEl = document.getElementById('taskList');
    const headerBadge = document.getElementById('taskCountText');
    const sectionBadge = document.getElementById('taskSectionCount');

    const activeTasks = this.tasks.filter(t => !t.completed);
    if (headerBadge) headerBadge.textContent = activeTasks.length;
    if (sectionBadge) sectionBadge.textContent = activeTasks.length;

    if (!listEl) return;
    listEl.innerHTML = '';

    if (activeTasks.length === 0) {
      listEl.innerHTML = `
        <div style="font-size:0.8rem; color:var(--nord4); opacity:0.8; padding:8px 4px; text-align:center;">
          ${this.t('no_active_tasks', 'ui')}
          <div style="margin-top:8px;">
            <button id="resetDemoTasksBtn" class="mini-btn" style="padding:4px 10px; font-size:0.75rem; border-radius:6px; cursor:pointer;">⟲ Demo-Aufgaben erneuern</button>
          </div>
        </div>
      `;
      const resetBtn = document.getElementById('resetDemoTasksBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          this.tasks = this.getDefaultTasks();
          this.saveTasks();
          this.renderTaskList();
        });
      }
      return;
    }

    const now = Date.now();
    activeTasks.forEach(task => {
      const diff = Math.max(0, task.targetTime - now);
      const totalSec = Math.floor(diff / 1000);
      const mins = Math.floor(totalSec / 60);
      const secs = totalSec % 60;
      const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      const isUrgent = diff < 60000;

      const item = document.createElement('div');
      item.className = 'task-item';
      
      const icon = (this.scenes[task.sceneKey] && this.scenes[task.sceneKey].icon) || '⏱️';

      item.innerHTML = `
        <div class="task-info">
          <span class="task-icon">${icon}</span>
          <div class="task-text-group">
            <span class="task-title">${this.escapeHtml(task.title)}</span>
            <span class="task-timer ${isUrgent ? 'urgent' : ''}">${timeStr}</span>
          </div>
        </div>
        <button class="task-del-btn" title="Aufgabe löschen">✕</button>
      `;

      item.querySelector('.task-info').addEventListener('click', () => {
        if (task.sceneKey && this.scenes[task.sceneKey]) {
          this.switchScene(task.sceneKey, null);
        }
      });

      item.querySelector('.task-del-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        this.deleteTask(task.id);
      });

      listEl.appendChild(item);
    });
  }

  // Erkennung natürlicher Sprache für Timer und Erinnerungen
  parseTaskCommand(text) {
    if (!text) return null;
    const lower = text.toLowerCase().trim();

    // Regex für natürliche deutsche Formulierungen:
    // "Erinnere mich in 10 Minuten an den Ofen"
    // "Sag mir in 5 Min Bescheid, dass ich den Ofen ausstellen muss"
    // "Stell einen Timer auf 15 Minuten für die Pizza"
    // "Timer 10 Minuten Ofen"
    const pattern = /(?:erinner(?:e|n)?\s+(?:mich\s+)?|sag\s+(?:mir\s+)?|stell(?:e)?\s+(?:einen?\s+)?timer\s+(?:auf\s+)?|timer\s+)(?:in\s+|auf\s+)?(\d+)\s*(?:minuten?|min|m|stunden?|h|sekunden?|sek|s)?\s*(?:bescheid,?\s*(?:dass\s+ich\s+)?)?(?:an|für|wegen|dass)?\s*(.*)/i;
    const match = lower.match(pattern);

    if (match) {
      let minutes = parseInt(match[1], 10);
      const unitMatch = lower.match(/(\d+)\s*(minuten?|min|m|stunden?|h|sekunden?|sek|s)/i);
      if (unitMatch) {
        const unit = unitMatch[2].toLowerCase();
        if (unit.startsWith('h') || unit.startsWith('stunde')) {
          minutes = minutes * 60;
        } else if (unit.startsWith('s')) {
          minutes = Math.max(1, Math.round(minutes / 60));
        }
      }
      if (!minutes || isNaN(minutes)) minutes = 10;

      let title = (match[2] || '').trim();
      title = title.replace(/^(den|das|die|ein|eine|einen|dem|meine?|mein)\s+/i, '');
      title = title.replace(/\s+(ausstellen|ausschalten|abschalten|abstellen)\s+muss$/i, ' $1');
      if (!title) title = 'Erinnerung';
      title = title.charAt(0).toUpperCase() + title.slice(1);

      // Passendes Outfit automatisch erraten
      let sceneKey = 'persona_casual';
      const combined = (title + ' ' + lower);
      if (/ofen|kochen|pizza|nudeln|kuchen|essen|tee|kaffee|suppe|herd|backen/i.test(combined)) {
        sceneKey = 'persona_chef';
      } else if (/paket|päckchen|dhl|lieferung|kurier|post/i.test(combined)) {
        sceneKey = 'persona_delivery';
      } else if (/auto|werkstatt|öl|reifen|motor|p0300|bremse/i.test(combined)) {
        sceneKey = 'persona_mechanic';
      } else if (/arzt|medizin|tablette|pille|termin|gesundheit|kopfschmerz/i.test(combined)) {
        sceneKey = 'persona_doctor';
      } else if (/code|bug|server|terminal|deploy|git/i.test(combined)) {
        sceneKey = 'persona_developer';
      }

      return { title, minutes, sceneKey };
    }

    return null;
  }

  // =========================================================================
  // MULTI-SESSION CHATS & THEMEN
  // =========================================================================
  loadSessions() {
    let hasStored = false;
    try {
      const stored = localStorage.getItem('lyra_chat_sessions');
      if (stored !== null) {
        this.sessions = JSON.parse(stored);
        hasStored = true;
      }
    } catch (e) {
      this.sessions = [];
    }

    if (!hasStored) {
      this.initDefaultSessions();
    } else if (!this.sessions || this.sessions.length === 0) {
      this.createNewSession('Neuer Chat');
      return;
    }

    if (!this.currentSessionId || !this.sessions.some(s => s.id === this.currentSessionId)) {
      this.currentSessionId = this.sessions[0].id;
    }

    this.renderSessionList();
    this.renderCurrentChat();
    const cur = this.sessions.find(s => s.id === this.currentSessionId);
    if (cur && cur.sceneKey && this.scenes[cur.sceneKey]) {
      this.switchScene(cur.sceneKey, null);
    } else {
      this.switchScene('persona_casual', null);
    }
  }

  getCompanionGreeting(companionId = this.currentCompanionId) {
    if (companionId === 'the_boss') {
      return {
        text: 'Mahlzeit! Hier ist The Boss von Station North. Was gibt es heute zu regeln?',
        spoken: 'Mahlzeit! Hier ist The Boss von Station North. Was gibt es heute zu regeln?',
        sceneKey: 'persona_sn_boss'
      };
    }
    if (companionId === 'the_queen') {
      return {
        text: 'Peace! Hier ist Faith, The Queen von Station North. Am Mic für Musik, Kultur und echte Stories. Wie kann ich dir heute helfen?',
        spoken: 'Peace! Hier ist Faith, The Queen von Station North. Wie kann ich dir heute helfen?',
        sceneKey: 'persona_sn_queen'
      };
    }
    return {
      text: 'Hallo! Ich bin deine Visual Companion Begleiterin Lyra. Wie kann ich dir heute helfen? Frag mich einfach alles, was du wissen möchtest!',
      spoken: 'Hallo! Ich bin deine Visual Companion Begleiterin Lyra. Wie kann ich dir heute helfen?',
      sceneKey: 'persona_casual'
    };
  }

  getCompanionMeta(companionId) {
    if (companionId === 'the_boss') {
      return { id: 'the_boss', name: 'The Boss', icon: '🕶️', badgeClass: 'comp-boss' };
    }
    if (companionId === 'the_queen') {
      return { id: 'the_queen', name: 'The Queen', icon: '👑', badgeClass: 'comp-queen' };
    }
    return { id: 'lyra', name: 'Lyra', icon: '👱‍♀️', badgeClass: 'comp-lyra' };
  }

  initDefaultSessions() {
    this.sessions = [];
    const greeting = this.getCompanionGreeting();
    // 1. Initialer Standard-Chat für den aktiven Begleiter ganz oben als aktiver Chat
    const initialSession = {
      id: 'session_' + Date.now(),
      title: 'Neuer Chat',
      sceneKey: greeting.sceneKey,
      companionId: this.currentCompanionId,
      isDemo: false,
      createdAt: new Date().toISOString(),
      messages: [
        {
          role: 'model',
          text: greeting.text,
          spoken: greeting.spoken,
          sceneKey: greeting.sceneKey,
          companionId: this.currentCompanionId,
          time: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
        }
      ]
    };
    this.sessions.push(initialSession);

    // 2. Demo-Szenarien
    const keys = Object.keys(this.scenarioChats);
    keys.forEach(k => {
      const sc = (this.i18nData && this.i18nData.scenarios && this.i18nData.scenarios[k]) || this.scenarioChats[k];
      const scene = this.scenes[k] || {};
      const icon = scene.icon || '💬';
      this.sessions.push({
        id: 'session_' + k,
        sceneKey: k,
        companionId: 'lyra',
        isDemo: true,
        title: `${icon} ${sc.title}`,
        createdAt: new Date().toISOString(),
        messages: [
          {
            role: 'user',
            text: sc.question,
            sceneKey: k,
            companionId: 'lyra',
            time: '10:00'
          },
          {
            role: 'model',
            text: sc.reply,
            spoken: sc.spoken,
            sceneKey: k,
            companionId: 'lyra',
            time: '10:01'
          }
        ]
      });
    });

    this.currentSessionId = initialSession.id;
    this.saveSessions();
  }

  saveSessions() {
    try {
      localStorage.setItem('lyra_chat_sessions', JSON.stringify(this.sessions));
    } catch (e) {}
  }

  createNewSession(title = 'Neuer Chat') {
    const greeting = this.getCompanionGreeting();
    const newSession = {
      id: 'session_' + Date.now(),
      title: title,
      sceneKey: greeting.sceneKey,
      companionId: this.currentCompanionId,
      isDemo: false,
      createdAt: new Date().toISOString(),
      messages: [
        {
          role: 'model',
          text: greeting.text,
          spoken: greeting.spoken,
          sceneKey: greeting.sceneKey,
          companionId: this.currentCompanionId,
          time: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
        }
      ]
    };
    this.sessions.unshift(newSession);
    this.currentSessionId = newSession.id;
    this.saveSessions();
    this.renderSessionList();
    this.renderCurrentChat();
    this.switchScene(greeting.sceneKey, null);
  }

  openScenarioChat(sceneKey) {
    if (!this.scenes[sceneKey]) return;
    const scenario = this.scenarioChats[sceneKey] || {
      title: this.scenes[sceneKey].title,
      question: this.scenes[sceneKey].title,
      reply: this.scenes[sceneKey].spoken,
      spoken: this.scenes[sceneKey].spoken
    };

    let session = this.sessions.find(s => s.sceneKey === sceneKey);
    if (!session) {
      session = {
        id: 'session_' + sceneKey,
        sceneKey: sceneKey,
        title: `${this.scenes[sceneKey].icon || '💬'} ${scenario.title}`,
        createdAt: new Date().toISOString(),
        messages: [
          {
            role: 'user',
            text: scenario.question,
            companionId: 'lyra',
            time: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
          },
          {
            role: 'model',
            text: scenario.reply,
            companionId: 'lyra',
            time: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
          }
        ]
      };
      this.sessions.unshift(session);
      this.saveSessions();
    }

    this.currentSessionId = session.id;
    this.renderSessionList();
    this.renderCurrentChat();
    this.switchScene(sceneKey, null);

    // Kompletten Text vorlesen (Codeboxen werden automatisch übersprungen)
    if (scenario.reply) {
      this.speak(scenario.reply);
    } else if (scenario.spoken) {
      this.speak(scenario.spoken);
    }

    // Close sidebar drawer if open
    const sidebarPane = document.getElementById('sidebarPane');
    const sidebarBackdrop = document.getElementById('sidebarBackdrop');
    const toggleSidebarBtn = document.getElementById('toggleSidebarBtn');
    if (sidebarPane && sidebarPane.classList.contains('open')) {
      sidebarPane.classList.remove('open');
      if (sidebarBackdrop) sidebarBackdrop.classList.remove('active');
      if (toggleSidebarBtn) {
        toggleSidebarBtn.textContent = '☰';
        toggleSidebarBtn.classList.remove('active');
      }
    }
  }

  renderSessionList() {
    const listEl = document.getElementById('sessionList');
    if (!listEl) return;
    listEl.innerHTML = '';

    const visibleSessions = this.sessions.filter(s => {
      if (!this.showDemoChats) {
        return !s.sceneKey;
      }
      return true;
    });

    if (visibleSessions.length === 0) {
      const emptyDiv = document.createElement('div');
      emptyDiv.className = 'session-empty-hint';
      emptyDiv.style.cssText = 'padding: 14px 10px; font-size: 11.5px; color: var(--text-dim); text-align: center; line-height: 1.45;';
      emptyDiv.innerHTML = 'Keine eigenen Unterhaltungen.<br><span style="color:var(--nord8);">Klicke auf ＋ Neuer Chat</span>';
      listEl.appendChild(emptyDiv);
      return;
    }

    visibleSessions.forEach((s) => {
      const item = document.createElement('div');
      item.className = `session-item ${s.id === this.currentSessionId ? 'active' : ''}`;
      item.setAttribute('role', 'button');
      item.setAttribute('tabindex', '0');
      item.innerHTML = `
        <span class="session-title-text" title="${this.escapeHtml(s.title)}">${this.escapeHtml(s.title)}</span>
        <button class="session-delete-btn" title="Chat löschen" aria-label="Chat löschen">✕</button>
      `;

      // Chat löschen
      const deleteBtn = item.querySelector('.session-delete-btn');
      if (deleteBtn) {
        deleteBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.deleteSession(s.id);
        });
      }

      item.addEventListener('click', () => {
        this.currentSessionId = s.id;
        this.renderSessionList();
        this.renderCurrentChat();
        if (s.sceneKey && this.scenes[s.sceneKey]) {
          this.switchScene(s.sceneKey, null);
        }
        // Kompletten letzten Antworttext vorlesen (ohne Codeboxen)!
        const lastModelMsg = [...s.messages].reverse().find(m => m.role === 'model');
        if (lastModelMsg && (lastModelMsg.spoken || lastModelMsg.text)) {
          this.speak(lastModelMsg.spoken || lastModelMsg.text);
        }
        // Mobile / Fullscreen Drawer schließen
        const sidebarPane = document.getElementById('sidebarPane');
        const sidebarBackdrop = document.getElementById('sidebarBackdrop');
        const toggleSidebarBtn = document.getElementById('toggleSidebarBtn');
        if (sidebarPane && sidebarPane.classList.contains('open')) {
          sidebarPane.classList.remove('open');
          if (sidebarBackdrop) sidebarBackdrop.classList.remove('active');
          if (toggleSidebarBtn) {
            toggleSidebarBtn.textContent = '☰';
            toggleSidebarBtn.classList.remove('active');
          }
        }
      });
      listEl.appendChild(item);
    });
  }

  deleteSession(sessionId) {
    const targetSession = this.sessions.find(s => s.id === sessionId);
    const title = targetSession ? targetSession.title : 'diesen Chat';
    if (!confirm(`Möchtest du die Unterhaltung "${title}" wirklich löschen?`)) {
      return;
    }

    this.sessions = this.sessions.filter(s => s.id !== sessionId);
    this.saveSessions();
    this.logEvent('user', 'delete_session', { sessionId, title });

    if (this.currentSessionId === sessionId) {
      const visibleSessions = this.sessions.filter(s => this.showDemoChats ? true : !s.sceneKey);
      if (visibleSessions.length > 0) {
        this.currentSessionId = visibleSessions[0].id;
        const newActive = this.sessions.find(s => s.id === this.currentSessionId);
        if (newActive && newActive.sceneKey && this.scenes[newActive.sceneKey]) {
          this.switchScene(newActive.sceneKey, null);
        }
      } else {
        this.createNewSession('Neuer Chat');
        return;
      }
    }

    this.renderSessionList();
    this.renderCurrentChat();
  }

  detectSceneFromText(text) {
    if (!text) return 'persona_casual';
    // Begrüßungen und Willkommenstexte bleiben IMMER persona_casual (Pullover)
    if (text.includes('Visual Companion') || text.includes('Wie kann ich dir heute helfen?') || text.includes('Hallo!') || text.includes('Guten Tag') || text.includes('Guten Morgen')) {
      return 'persona_casual';
    }
    const t = text.toLowerCase();
    // Nur bei eindeutigen, spezifischen Fachfragen Spezial-Personas aktivieren:
    if (t.includes('zündkerze') || t.includes('motoröl') || t.includes('audi a6') || t.includes('ölwechsel') || t.includes('bremsscheibe') || t.includes('zündspule') || t.includes('p0300')) return 'persona_mechanic';
    if (t.includes('pfannkuchen') || t.includes('kuchen backen') || t.includes('backrezept') || t.includes('kochtipp')) return 'persona_chef';
    if (t.includes('stethoskop') || t.includes('krankheit') || t.includes('blutdruck') || t.includes('symptom')) return 'persona_doctor';
    if (t.includes('steuererklärung') || t.includes('finanzamt') || t.includes('werbungskosten')) return 'persona_tax';
    if (t.includes('rechtsanwalt') || t.includes('kündigungsfrist') || t.includes('paragraf')) return 'persona_lawyer';
    if (t.includes('formel 1') || t.includes('motorsport') || t.includes('rennstrecke')) return 'persona_racing';
    return 'persona_casual';
  }

  renderCurrentChat() {
    const current = this.sessions.find(s => s.id === this.currentSessionId);
    if (!current) return;

    const titleEl = document.getElementById('currentChatTitle');
    if (titleEl) titleEl.textContent = current.title;

    const chatFeed = document.getElementById('chatFeed');
    if (!chatFeed) return;
    chatFeed.innerHTML = '';

    for (let i = 0; i < current.messages.length; i++) {
      const msg = current.messages[i];
      let sceneKey = msg.sceneKey;
      let replyToSpeak = msg.spoken || msg.text;

      if (msg.role === 'user') {
        const nextModel = current.messages.slice(i + 1).find(m => m.role === 'model');
        if (nextModel) {
          sceneKey = msg.sceneKey || nextModel.sceneKey;
          replyToSpeak = nextModel.spoken || nextModel.text;
        } else {
          sceneKey = msg.sceneKey || current.sceneKey || 'persona_casual';
        }
      }

      if (!sceneKey) {
        sceneKey = (msg.role === 'model' && i === 0) ? 'persona_casual' : (this.detectSceneFromText(msg.text) || current.sceneKey || 'persona_casual');
      }

      this.appendMessageToDOM(msg.role, msg.text, msg.time, sceneKey, replyToSpeak, msg.companionId);
    }

    chatFeed.scrollTop = chatFeed.scrollHeight;
  }

  getPersonaBadgeLabel(sceneData) {
    if (!sceneData) return '';
    const badgeText = (sceneData.badge || sceneData.title || sceneData.name || '').trim();
    const icon = (sceneData.icon || '').trim();
    if (!icon) return badgeText || '✨ Persona';
    // If the badge string already starts with the icon, do not duplicate it!
    if (badgeText.startsWith(icon)) {
      return badgeText;
    }
    return `${icon} ${badgeText}`;
  }

  appendMessageToDOM(role, text, timeStr, sceneKey, spokenText, companionId = this.currentCompanionId) {
    const chatFeed = document.getElementById('chatFeed');
    if (!chatFeed) return;

    const compMeta = this.getCompanionMeta(companionId || this.currentCompanionId);
    const compPkg = (this.packages && this.packages[compMeta.id]) ? this.packages[compMeta.id] : this.companionPackage;
    const scenesPool = (compPkg && compPkg.scenes) ? compPkg.scenes : this.scenes;

    const isSpecialist = sceneKey && sceneKey !== 'persona_casual';
    const sceneData = isSpecialist ? (scenesPool[sceneKey] || this.scenes[sceneKey]) : null;

    if (role === 'user') {
      const msg = document.createElement('div');
      msg.className = 'chat-message user-message clickable-replay';
      if (sceneKey) msg.dataset.sceneKey = sceneKey;
      msg.dataset.companionId = compMeta.id;
      const userAuthor = this.t('author_user', 'ui') || 'Du';
      const personaPill = sceneData ? `<span class="user-msg-persona-tag" title="Zu dieser Persona (${sceneData.title}) wechseln">${this.getPersonaBadgeLabel(sceneData)}</span>` : '';
      msg.innerHTML = `
        <div class="msg-author">${userAuthor} ${personaPill}</div>
        <div class="msg-text">${this.escapeHtml(text)}</div>
      `;

      // Klick auf die Frage: Zur passenden Persona wechseln & Antwort vorlesen
      msg.addEventListener('click', () => {
        const sel = window.getSelection();
        if (sel && sel.toString().length > 0) return;
        const targetComp = msg.dataset.companionId;
        if (targetComp && targetComp !== this.currentCompanionId && this.packages && this.packages[targetComp]) {
          this.setCompanion(targetComp);
        }
        const targetScene = msg.dataset.sceneKey || sceneKey || 'persona_casual';
        if (targetScene && this.scenes[targetScene]) {
          this.switchScene(targetScene, null);
          const cur = this.sessions.find(s => s.id === this.currentSessionId);
          if (cur) cur.sceneKey = targetScene;
        }
        if (spokenText) {
          this.speak(spokenText);
        }
      });

      chatFeed.appendChild(msg);
      chatFeed.scrollTop = chatFeed.scrollHeight;
      return msg;
    } else {
      const msg = document.createElement('div');
      msg.className = 'chat-message ai-message clickable-replay';
      if (sceneKey) msg.dataset.sceneKey = sceneKey;
      msg.dataset.companionId = compMeta.id;
      const aiTag = this.t('tag_ai', 'ui') || 'KI-Antwort';
      const speakAgainTitle = this.t('speak_again', 'ui') || 'Nochmal vorlesen';
      const personaBadgeHtml = sceneData ? `<span class="msg-persona-badge" title="Zu dieser Persona (${sceneData.title}) wechseln">${this.getPersonaBadgeLabel(sceneData)}</span>` : '';
      const compBadgeHtml = `<span class="msg-companion-tag ${compMeta.badgeClass}" title="Zu ${compMeta.name} wechseln & vorlesen">${compMeta.icon} ${compMeta.name}</span>`;

      msg.innerHTML = `
        <div class="msg-header">
          <div class="msg-author-group">
            ${compBadgeHtml}
            ${personaBadgeHtml}
            <span class="msg-tag">${aiTag}</span>
          </div>
          <div class="msg-actions">
            <button class="msg-action-btn speak-again-btn" title="${speakAgainTitle}">🔊</button>
          </div>
        </div>
        <div class="msg-body">${this.formatMarkdown(text)}</div>
      `;

      // 1. Klick auf den Begleiter-Badge: Sofort zu diesem Begleiter wechseln
      const compBadgeEl = msg.querySelector('.msg-companion-tag');
      if (compBadgeEl) {
        compBadgeEl.addEventListener('click', (e) => {
          e.stopPropagation();
          const targetComp = msg.dataset.companionId || compMeta.id;
          if (targetComp && targetComp !== this.currentCompanionId && this.packages && this.packages[targetComp]) {
            this.setCompanion(targetComp);
          }
          const targetScene = msg.dataset.sceneKey || sceneKey;
          if (targetScene && this.scenes[targetScene]) {
            this.switchScene(targetScene, null);
          }
        });
      }

      // 2. Klick auf den Persona-Badge: Outfit und Szene sofort anziehen
      const badgeEl = msg.querySelector('.msg-persona-badge');
      if (badgeEl) {
        badgeEl.addEventListener('click', (e) => {
          e.stopPropagation();
          const targetComp = msg.dataset.companionId || compMeta.id;
          if (targetComp && targetComp !== this.currentCompanionId && this.packages && this.packages[targetComp]) {
            this.setCompanion(targetComp);
          }
          const targetScene = msg.dataset.sceneKey || sceneKey;
          if (targetScene && this.scenes[targetScene]) {
            this.switchScene(targetScene, null);
            const cur = this.sessions.find(s => s.id === this.currentSessionId);
            if (cur) cur.sceneKey = targetScene;
          }
        });
      }

      // 3. Replay-Aktion: Zu Begleiter & Persona wechseln UND laut vorlesen!
      const replayAction = () => {
        const targetComp = msg.dataset.companionId || compMeta.id;
        if (targetComp && targetComp !== this.currentCompanionId && this.packages && this.packages[targetComp]) {
          this.setCompanion(targetComp);
        }
        const targetScene = msg.dataset.sceneKey || sceneKey;
        if (targetScene && this.scenes[targetScene]) {
          this.switchScene(targetScene, null);
          const cur = this.sessions.find(s => s.id === this.currentSessionId);
          if (cur) cur.sceneKey = targetScene;
        }
        this.showSignalWaveOverlay('synthesize', spokenText || text);
        this.speak(spokenText || text);
      };

      msg.querySelector('.speak-again-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        replayAction();
      });

      // 4. Klick auf Antwortkarte: Replay auslösen
      msg.addEventListener('click', (e) => {
        const sel = window.getSelection();
        if (sel && sel.toString().length > 0) return;
        if (e.target.tagName === 'A' || e.target.tagName === 'BUTTON' || e.target.closest('button') || e.target.closest('.msg-companion-tag') || e.target.closest('.msg-persona-badge')) return;
        replayAction();
      });

      chatFeed.appendChild(msg);
      chatFeed.scrollTop = chatFeed.scrollHeight;
      return msg;
    }
  }

  formatMarkdown(str) {
    if (!str) return '';
    let html = this.escapeHtml(str);
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/^\s*•\s+(.*$)/gim, '<li>$1</li>');
    html = html.replace(/^\s*-\s+(.*$)/gim, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');
    html = html.replace(/\n\n/g, '<p></p>');
    html = html.replace(/\n/g, '<br>');
    return html;
  }

  escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // =========================================================================
  // SETUP DOM, HEADER, FOOTER & WORKSPACE EVENTS
  // =========================================================================
  setupUI() {
    const appWorkspace = document.getElementById('appWorkspace') || document.querySelector('.app-workspace');
    const sidebarPane = document.getElementById('sidebarPane');
    const sidebarBackdrop = document.getElementById('sidebarBackdrop');
    const closeSidebarBtn = document.getElementById('closeSidebarBtn');

    // 1. FOOTER: Hamburger-Menü (Immer unten links!)
    const toggleSidebarBtn = document.getElementById('toggleSidebarBtn');
    const updateMenuButtonIcon = (isOpen) => {
      if (toggleSidebarBtn) {
        toggleSidebarBtn.textContent = isOpen ? '✕' : '☰';
        toggleSidebarBtn.classList.toggle('active', isOpen);
      }
    };

    if (toggleSidebarBtn) {
      toggleSidebarBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isFullscreen = appWorkspace && appWorkspace.classList.contains('lyra-fullscreen');
        const isMobile = window.innerWidth <= 850;
        if (isMobile || isFullscreen) {
          if (sidebarPane) {
            const isOpen = sidebarPane.classList.toggle('open');
            if (sidebarBackdrop) sidebarBackdrop.classList.toggle('active', isOpen);
            updateMenuButtonIcon(isOpen);
          }
        } else {
          if (appWorkspace) {
            const isClosed = appWorkspace.classList.toggle('sidebar-closed');
            toggleSidebarBtn.classList.toggle('active', isClosed);
          }
        }
      });
    }

    const closeSidebarDrawer = () => {
      if (sidebarPane) sidebarPane.classList.remove('open');
      if (sidebarBackdrop) sidebarBackdrop.classList.remove('active');
      updateMenuButtonIcon(false);
    };

    if (closeSidebarBtn) closeSidebarBtn.addEventListener('click', closeSidebarDrawer);
    if (sidebarBackdrop) sidebarBackdrop.addEventListener('click', closeSidebarDrawer);

    // 2. HEADER: Play / Pause / Repeat Sprachsteuerung & Fullscreen Toggle
    const speechControlBtn = document.getElementById('speechControlBtn') || document.getElementById('replayBtn');
    if (speechControlBtn) {
      speechControlBtn.addEventListener('click', () => {
        this.togglePlayPauseSpeech();
      });
    }

    // Click on Lyra's canvas directly to toggle speech / replay
    if (this.canvas) {
      this.canvas.addEventListener('click', () => {
        this.togglePlayPauseSpeech();
      });
    }

    const appFullscreenBtn = document.getElementById('appFullscreenBtn');
    const chatFullscreenBtn = document.getElementById('chatFullscreenBtn');

    if (chatFullscreenBtn) {
      chatFullscreenBtn.addEventListener('click', () => {
        if (appWorkspace) {
          const isChatFs = appWorkspace.classList.toggle('chat-fullscreen');
          chatFullscreenBtn.classList.toggle('active', isChatFs);
          if (isChatFs) {
            appWorkspace.classList.remove('lyra-fullscreen');
            if (appFullscreenBtn) appFullscreenBtn.classList.remove('active');
          }
        }
      });
    }

    if (appFullscreenBtn) {
      appFullscreenBtn.addEventListener('click', () => {
        if (appWorkspace) {
          if (appWorkspace.classList.contains('chat-fullscreen')) {
            appWorkspace.classList.remove('chat-fullscreen');
            if (chatFullscreenBtn) chatFullscreenBtn.classList.remove('active');
          }
          const isFull = appWorkspace.classList.toggle('lyra-fullscreen');
          appFullscreenBtn.classList.toggle('active', isFull);
          if (isFull) {
            if (document.documentElement.requestFullscreen) {
              document.documentElement.requestFullscreen().catch(() => {});
            }
          } else {
            if (document.fullscreenElement) {
              document.exitFullscreen().catch(() => {});
            }
          }
        }
      });
    }

    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && appWorkspace) {
        appWorkspace.classList.remove('lyra-fullscreen');
        if (appFullscreenBtn) appFullscreenBtn.classList.remove('active');
      }
    });

    // Multi-Companion Switcher Cards in Settings Modal & Brand Toggle
    document.querySelectorAll('.companion-btn, .companion-choice-card').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const compId = el.getAttribute('data-companion');
        if (compId) {
          this.setCompanion(compId);
        }
      });
    });

    const brandToggle = document.getElementById('brandPackageToggle');
    if (brandToggle) {
      brandToggle.addEventListener('click', () => {
        const settingsModal = document.getElementById('settingsModal');
        if (settingsModal) {
          settingsModal.classList.add('open');
        }
      });
    }

    this.updateCompanionUI();

    // 3. COMPANION-AUFGABEN MODAL & CONTROLS
    const newTaskBtn = document.getElementById('newTaskBtn');
    const headerTaskBadge = document.getElementById('headerTaskBadge');
    const taskModal = document.getElementById('taskModal');
    const closeTaskModalBtn = document.getElementById('closeTaskModalBtn');
    const saveTaskBtn = document.getElementById('saveTaskBtn');
    const taskTitleInput = document.getElementById('taskTitleInput');
    const taskCustomMinutes = document.getElementById('taskCustomMinutes');
    const taskContextSelect = document.getElementById('taskContextSelect');
    const presetBtns = document.querySelectorAll('.task-preset-row .preset-btn');

    const openTaskModal = () => {
      if (taskTitleInput) taskTitleInput.value = '';
      if (taskCustomMinutes) taskCustomMinutes.value = 10;
      presetBtns.forEach(b => b.classList.toggle('active', b.getAttribute('data-min') === '10'));
      if (taskModal) taskModal.classList.add('open');
      if (taskTitleInput) setTimeout(() => taskTitleInput.focus(), 100);
    };

    if (newTaskBtn) newTaskBtn.addEventListener('click', openTaskModal);
    if (headerTaskBadge) headerTaskBadge.addEventListener('click', openTaskModal);

    if (closeTaskModalBtn && taskModal) {
      closeTaskModalBtn.addEventListener('click', () => taskModal.classList.remove('open'));
    }

    presetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        presetBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const min = btn.getAttribute('data-min');
        if (taskCustomMinutes) taskCustomMinutes.value = min;
      });
    });

    if (saveTaskBtn) {
      saveTaskBtn.addEventListener('click', () => {
        const title = (taskTitleInput ? taskTitleInput.value : '').trim();
        if (!title) {
          alert('Bitte gib an, woran Lyra dich erinnern soll (z.B. Ofen ausstellen).');
          return;
        }
        const minutes = parseInt(taskCustomMinutes ? taskCustomMinutes.value : '10', 10) || 10;
        const sceneKey = taskContextSelect ? taskContextSelect.value : 'persona_casual';

        this.createTask(title, minutes, sceneKey);
        if (taskModal) taskModal.classList.remove('open');

        // Bestätigung im Chat und per Audio
        const compPkg = (this.packages && this.packages[this.currentCompanionId]) ? this.packages[this.currentCompanionId] : this.companionPackage;
        const compName = (compPkg && compPkg.name) ? compPkg.name : 'Dein Begleiter';
        const confirmSpoken = `Alles klar! Ich stelle den Timer auf ${minutes} Minuten für ${title}. Ich gebe dir rechtzeitig Bescheid!`;
        this.appendMessageToDOM('model', `⏱️ **Aufgabe gestartet:** "${this.escapeHtml(title)}" (${minutes} Min.)\n${compName} gibt dir Bescheid, sobald die Zeit um ist!`, null, null, null, this.currentCompanionId);
        this.speak(confirmSpoken);
      });
    }

    // 3.1 TASK ALERT BANNER ACTIONS (Erledigt & Zurück zum vorherigen Chat)
    const taskAlertDoneBtn = document.getElementById('taskAlertDoneBtn');
    if (taskAlertDoneBtn) {
      taskAlertDoneBtn.addEventListener('click', () => {
        const task = this.activeAlertTask;
        if (task) {
          task.completed = true;
          this.saveTasks();
          this.renderTaskList();
        }
        this.dismissTaskAlertBanner();

        // Zurück zum vorherigen Chat und Outfit springen!
        if (this.preAlertSessionId) {
          this.currentSessionId = this.preAlertSessionId;
          this.renderSessionList();
          this.renderCurrentChat();
        }
        if (this.preAlertSceneKey && this.scenes[this.preAlertSceneKey]) {
          this.switchScene(this.preAlertSceneKey, null);
        }

        const taskTitle = task ? task.title : 'Aufgabe';
        const doneNote = `✅ **Aufgabe erledigt:** "${taskTitle}". Wir sind zurück im Chat!`;
        this.appendMessageToDOM('model', doneNote, null, null, null, this.currentCompanionId);

        const cur = this.sessions.find(s => s.id === this.currentSessionId);
        if (cur) {
          cur.messages.push({
            role: 'model',
            text: doneNote,
            companionId: this.currentCompanionId,
            time: new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
          });
          this.saveSessions();
        }

        this.speak('Super, Aufgabe erledigt! Zurück zu unserem vorherigen Gespräch.');
        this.preAlertSessionId = null;
        this.preAlertSceneKey = null;
        this.activeAlertTask = null;
      });
    }

    const taskAlertSnoozeBtn = document.getElementById('taskAlertSnoozeBtn');
    if (taskAlertSnoozeBtn) {
      taskAlertSnoozeBtn.addEventListener('click', () => {
        const task = this.activeAlertTask;
        if (task) {
          task.targetTime = Date.now() + 5 * 60 * 1000;
          task.completed = false;
          task.notified = false;
          this.saveTasks();
          this.renderTaskList();
        }
        this.dismissTaskAlertBanner();

        // Zurück zum vorherigen Chat und Outfit
        if (this.preAlertSessionId) {
          this.currentSessionId = this.preAlertSessionId;
          this.renderSessionList();
          this.renderCurrentChat();
        }
        if (this.preAlertSceneKey && this.scenes[this.preAlertSceneKey]) {
          this.switchScene(this.preAlertSceneKey, null);
        }

        this.speak('Alles klar! Ich erinnere dich in fünf Minuten noch einmal.');
        this.preAlertSessionId = null;
        this.preAlertSceneKey = null;
        this.activeAlertTask = null;
      });
    }

    // 4. CHAT ACTIONS
    const newChatBtn = document.getElementById('newChatBtn');
    if (newChatBtn) {
      newChatBtn.addEventListener('click', () => {
        this.createNewSession();
      });
    }

    const clearHistoryBtn = document.getElementById('clearHistoryBtn');
    if (clearHistoryBtn) {
      clearHistoryBtn.addEventListener('click', () => {
        if (confirm('Möchtest du alle bisherigen Unterhaltungen wirklich löschen und von vorne beginnen?')) {
          this.sessions = [];
          localStorage.removeItem('lyra_chat_sessions');
          this.createNewSession('Neuer Chat');
          this.switchScene('persona_casual', null);
        }
      });
    }

    // 5. SEND BUTTON & INPUT
    const sendBtn = document.getElementById('sendBtn');
    const userInput = document.getElementById('userInput');

    if (sendBtn && userInput) {
      sendBtn.addEventListener('click', () => this.handleUserSend());
      userInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          this.handleUserSend();
        }
      });
    }

    // 6. SPRACHEINGABE (Reinschnacken)
    const micBtn = document.getElementById('micBtn');
    if (userInput) {
      this.setupSpeechRecognition([micBtn], userInput, () => this.handleUserSend());
    }

    // 7. MUTE BUTTON
    const voiceMuteBtn = document.getElementById('voiceMuteBtn');
    if (voiceMuteBtn) {
      voiceMuteBtn.addEventListener('click', () => {
        this.isMuted = !this.isMuted;
        voiceMuteBtn.textContent = this.isMuted ? '🔇' : '🔊';
        voiceMuteBtn.classList.toggle('muted', this.isMuted);
        voiceMuteBtn.title = this.isMuted ? 'Ton aktivieren' : 'Ton stummschalten';
        if (this.isMuted) this.stopSpeech();
      });
    }



    // 9. SETTINGS MODAL
    const openSettingsBtn = document.getElementById('openSettingsBtn');
    const headerSettingsBtn = document.getElementById('headerSettingsBtn');
    const closeSettingsModalBtn = document.getElementById('closeSettingsModalBtn');
    const settingsModal = document.getElementById('settingsModal');
    const saveSettingsBtn = document.getElementById('saveSettingsBtn');
    const apiKeyInput = document.getElementById('apiKeyInput');
    const modelSelect = document.getElementById('modelSelect');
    const languageSelect = document.getElementById('languageSelect');
    const showDemoChatsToggle = document.getElementById('showDemoChatsToggle');
    const toggleApiKeyVisibilityBtn = document.getElementById('toggleApiKeyVisibilityBtn');
    const testApiKeyBtn = document.getElementById('testApiKeyBtn');
    const apiKeyTestResult = document.getElementById('apiKeyTestResult');

    if (toggleApiKeyVisibilityBtn && apiKeyInput) {
      toggleApiKeyVisibilityBtn.addEventListener('click', () => {
        const isPass = apiKeyInput.type === 'password';
        apiKeyInput.type = isPass ? 'text' : 'password';
        toggleApiKeyVisibilityBtn.textContent = isPass ? '🔒' : '👁️';
      });
    }

    const testApiKey = async (silent = false) => {
      const key = apiKeyInput ? apiKeyInput.value.trim() : '';
      const chosenModel = modelSelect ? modelSelect.value : (this.model || 'gemini-3.5-flash-lite');

      if (!key) {
        if (!silent && apiKeyTestResult) {
          apiKeyTestResult.className = 'api-key-test-feedback testing';
          apiKeyTestResult.textContent = this.t('key_empty', 'ui') || 'Kein Key eingetragen – Lyra nutzt Offline-Modus.';
          apiKeyTestResult.style.display = 'block';
        }
        return false;
      }

      if (apiKeyTestResult) {
        apiKeyTestResult.className = 'api-key-test-feedback testing';
        apiKeyTestResult.textContent = this.t('testing_key', 'ui') || '⏳ Prüfe Verbindung zu Google Gemini...';
        apiKeyTestResult.style.display = 'block';
      }
      if (testApiKeyBtn) testApiKeyBtn.disabled = true;

      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 12000);
        const res = await fetch('/api/verify_key', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ apiKey: key, model: chosenModel }),
          signal: controller.signal
        });
        clearTimeout(timeoutId);
        const data = await res.json();
        if (data.valid) {
          this.apiKey = key;
          this.model = data.model || chosenModel;
          if (modelSelect && data.model) {
            modelSelect.value = data.model;
          }
          localStorage.setItem('gemini_api_key', this.apiKey);
          localStorage.setItem('gemini_model', this.model);
          fetch('/api/save_config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ apiKey: this.apiKey, model: this.model })
          }).catch(() => {});

          if (apiKeyTestResult) {
            apiKeyTestResult.className = 'api-key-test-feedback success';
            apiKeyTestResult.textContent = `✅ ${data.message || 'API-Key gültig! Google Gemini verbunden.'}`;
          }
          this.updateModelStatus(true);
          return true;
        } else {
          if (apiKeyTestResult) {
            apiKeyTestResult.className = 'api-key-test-feedback error';
            apiKeyTestResult.textContent = `❌ ${data.message || 'Verbindung fehlgeschlagen.'}`;
          }
          this.updateModelStatus(false);
          return false;
        }
      } catch (err) {
        if (apiKeyTestResult) {
          apiKeyTestResult.className = 'api-key-test-feedback error';
          const isAbort = err.name === 'AbortError';
          apiKeyTestResult.textContent = isAbort
            ? '❌ Zeitüberschreitung: Google antwortet derzeit zu langsam. Bitte "Gemini 3.5 Flash Lite" wählen.'
            : `❌ Netzwerkfehler: ${err.message}`;
        }
        this.updateModelStatus(false);
        return false;
      } finally {
        if (testApiKeyBtn) testApiKeyBtn.disabled = false;
      }
    };

    if (testApiKeyBtn) {
      testApiKeyBtn.addEventListener('click', () => testApiKey(false));
    }

    if (apiKeyInput) {
      apiKeyInput.addEventListener('input', () => {
        const val = apiKeyInput.value.trim();
        if (val) {
          this.apiKey = val;
          localStorage.setItem('gemini_api_key', this.apiKey);
        }
      });
    }

    const openModal = () => {
      if (apiKeyInput) {
        apiKeyInput.value = this.apiKey || localStorage.getItem('gemini_api_key') || '';
        apiKeyInput.type = 'password';
      }
      if (toggleApiKeyVisibilityBtn) toggleApiKeyVisibilityBtn.textContent = '👁️';
      if (apiKeyTestResult) {
        apiKeyTestResult.style.display = 'none';
        apiKeyTestResult.className = 'api-key-test-feedback';
      }
      if (modelSelect) modelSelect.value = this.model || 'gemini-3.5-flash-lite';
      if (languageSelect) languageSelect.value = this.currentLanguage;
      if (showDemoChatsToggle) showDemoChatsToggle.checked = this.showDemoChats;
      if (settingsModal) settingsModal.classList.add('open');
    };

    if (openSettingsBtn) openSettingsBtn.addEventListener('click', openModal);
    if (headerSettingsBtn) headerSettingsBtn.addEventListener('click', openModal);
    if (closeSettingsModalBtn && settingsModal) {
      closeSettingsModalBtn.addEventListener('click', () => settingsModal.classList.remove('open'));
    }

    if (saveSettingsBtn) {
      saveSettingsBtn.addEventListener('click', async () => {
        this.apiKey = apiKeyInput ? apiKeyInput.value.trim() : '';
        this.model = modelSelect ? modelSelect.value : (this.model || 'gemini-3.5-flash-lite');
        localStorage.setItem('gemini_api_key', this.apiKey);
        localStorage.setItem('gemini_model', this.model);
        fetch('/api/save_config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ apiKey: this.apiKey, model: this.model })
        }).catch(() => {});

        if (languageSelect && languageSelect.value !== this.currentLanguage) {
          this.currentLanguage = languageSelect.value;
          localStorage.setItem('lyra_language', this.currentLanguage);
          await this.applyLanguage();
        }

        if (showDemoChatsToggle) {
          const newShow = showDemoChatsToggle.checked;
          if (newShow !== this.showDemoChats) {
            this.showDemoChats = newShow;
            localStorage.setItem('lyra_show_demo_chats', this.showDemoChats ? 'true' : 'false');
            this.renderSessionList();
            if (!this.showDemoChats) {
              const current = this.sessions.find(s => s.id === this.currentSessionId);
              if (current && current.sceneKey) {
                const userSession = this.sessions.find(s => !s.sceneKey);
                if (userSession) {
                  this.currentSessionId = userSession.id;
                } else {
                  this.createNewSession('Neuer Chat');
                }
                this.renderCurrentChat();
              }
            }
          }
        }

        this.updateModelStatus();
        if (settingsModal) settingsModal.classList.remove('open');
      });
    }

    this.updateModelStatus();
  }

  updateModelStatus(isValid = null) {
    const statusText = document.getElementById('apiKeyStatusText');
    if (!statusText) return;
    if (this.apiKey) {
      if (isValid === false) {
        statusText.textContent = `API Key prüfen 🔴 (${this.model})`;
      } else {
        statusText.textContent = `Gemini aktiv 🟢 (${this.model})`;
      }
    } else {
      statusText.textContent = 'Gemini API Key hinterlegen';
    }
  }

  // =========================================================================
  // BENUTZER-EINGABE & ANTWORT-VERARBEITUNG
  // =========================================================================
  async handleUserSend() {
    const input = document.getElementById('userInput');
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;
    input.value = '';

    const timeStr = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    const current = this.sessions.find(s => s.id === this.currentSessionId);
    let userMsgObj = null;
    if (current) {
      userMsgObj = {
        role: 'user',
        text: text,
        companionId: this.currentCompanionId,
        time: timeStr
      };
      current.messages.push(userMsgObj);
      if (current.messages.length === 2) {
        current.title = text.slice(0, 28) + (text.length > 28 ? '...' : '');
        const titleEl = document.getElementById('currentChatTitle');
        if (titleEl) titleEl.textContent = current.title;
        this.renderSessionList();
      }
      this.saveSessions();
    }

    const userDomEl = this.appendMessageToDOM('user', text, timeStr, null, null, this.currentCompanionId);
    this.logEvent('user', 'send_message', { text, sessionId: this.currentSessionId });

    // 0. SIGNAL & WAVE HUD OVERLAY AKTIVIEREN
    this.showSignalWaveOverlay('transmit');

    // Mini-Wave Placeholder im Chat anzeigen
    const chatFeed = document.getElementById('chatFeed');
    if (chatFeed && !document.getElementById('signalChatPlaceholder')) {
      const ph = document.createElement('div');
      ph.id = 'signalChatPlaceholder';
      ph.className = 'chat-message ai-message signal-chat-placeholder';
      const compMeta = this.getCompanionMeta(this.currentCompanionId);
      ph.innerHTML = `
        <div class="msg-header">
          <div class="msg-author-group">
            <span class="msg-companion-tag ${compMeta.badgeClass}">
              ${compMeta.icon} ${compMeta.name}
            </span>
            <span class="msg-tag">Signal</span>
          </div>
        </div>
        <div class="signal-chat-body">
          <div class="signal-chat-mini-wave">
            <span></span><span></span><span></span><span></span><span></span>
          </div>
          <span class="signal-chat-label">Signal wird empfangen...</span>
        </div>
      `;
      chatFeed.appendChild(ph);
      chatFeed.scrollTop = chatFeed.scrollHeight;
    }

    // 1. Prüfen auf proaktiven Task-Befehl (z. B. "Erinnere mich in 10 Min an den Ofen")
    const taskInfo = this.parseTaskCommand(text);
    if (taskInfo) {
      this.createTask(taskInfo.title, taskInfo.minutes, taskInfo.sceneKey);
      if (taskInfo.sceneKey && this.scenes[taskInfo.sceneKey]) {
        this.switchScene(taskInfo.sceneKey, null);
      }
      const replyText = `⏱️ **Aufgabe notiert:** "${taskInfo.title}" in **${taskInfo.minutes} Minuten**.\nIch gebe dir lautstark Bescheid, sobald der Timer abgelaufen ist!`;
      const spokenText = `Alles klar! Ich habe mir die Aufgabe notiert: ${taskInfo.title} in ${taskInfo.minutes} Minuten. Ich gebe dir Bescheid!`;
      const taskTime = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

      if (userMsgObj) userMsgObj.sceneKey = taskInfo.sceneKey;
      if (userDomEl) {
        userDomEl.dataset.sceneKey = taskInfo.sceneKey;
        const sceneData = this.scenes[taskInfo.sceneKey];
        if (sceneData) {
          const authorEl = userDomEl.querySelector('.msg-author');
          if (authorEl && !authorEl.querySelector('.user-msg-persona-tag')) {
            const tagSpan = document.createElement('span');
            tagSpan.className = 'user-msg-persona-tag';
            tagSpan.title = `Zu dieser Persona (${sceneData.title}) wechseln`;
            tagSpan.innerHTML = this.getPersonaBadgeLabel(sceneData);
            authorEl.appendChild(tagSpan);
          }
        }
      }

      if (current) {
        current.messages.push({
          role: 'model',
          text: replyText,
          spoken: spokenText,
          sceneKey: taskInfo.sceneKey,
          companionId: this.currentCompanionId,
          time: taskTime
        });
        this.saveSessions();
      }

      const ph = document.getElementById('signalChatPlaceholder');
      if (ph) ph.remove();

      this.appendMessageToDOM('model', replyText, taskTime, taskInfo.sceneKey, spokenText, this.currentCompanionId);
      this.showSignalWaveOverlay('synthesize', spokenText);
      this.speak(spokenText);
      return;
    }

    // 2. Reguläre KI-Antwort über Node Backend /api/chat
    try {
      const history = current ? current.messages.slice(-6) : [];
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: text,
          history: history,
          apiKey: this.apiKey,
          model: this.model,
          companion: this.currentCompanionId
        })
      });

      const data = await res.json();
      const reply = data.reply || (data.error ? `⚠️ API-Fehler: ${data.error}` : 'Entschuldigung, ich konnte keine Antwort verarbeiten.');
      const spokenText = data.spoken || reply;
      const targetScene = data.scene || 'persona_casual';
      const replyTime = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

      // Verknüpfe die Frage mit der erkannten Persona
      if (userMsgObj) {
        userMsgObj.sceneKey = targetScene;
      }
      if (userDomEl) {
        userDomEl.dataset.sceneKey = targetScene;
        if (targetScene !== 'persona_casual' && this.scenes[targetScene]) {
          const sceneData = this.scenes[targetScene];
          const authorEl = userDomEl.querySelector('.msg-author');
          if (authorEl && !authorEl.querySelector('.user-msg-persona-tag')) {
            const tagSpan = document.createElement('span');
            tagSpan.className = 'user-msg-persona-tag';
            tagSpan.title = `Zu dieser Persona (${sceneData.title}) wechseln`;
            tagSpan.innerHTML = this.getPersonaBadgeLabel(sceneData);
            authorEl.appendChild(tagSpan);
          }
        }
      }

      if (current) {
        current.messages.push({
          role: 'model',
          text: reply,
          spoken: spokenText,
          sceneKey: targetScene,
          companionId: this.currentCompanionId,
          time: replyTime
        });

        // Automatische Thementitel-Generierung & Garderoben-Speicherung für neue Chats!
        if (current.title === 'Neuer Chat' || current.title.startsWith('Neuer Chat')) {
          const sceneData = targetScene !== 'persona_casual' ? (this.scenes[targetScene] || {}) : {};
          const icon = sceneData.icon || '💬';
          const cleanPrompt = text.replace(/[*_#`]/g, '').trim();
          const shortTitle = cleanPrompt.length > 25 ? cleanPrompt.slice(0, 23).trim() + '...' : cleanPrompt;
          current.title = `${icon} ${shortTitle}`;
        }
        current.sceneKey = targetScene;
        this.saveSessions();
        this.renderSessionList();
        const chatTitleEl = document.getElementById('currentChatTitle');
        if (chatTitleEl) chatTitleEl.textContent = current.title;
      }

      const ph = document.getElementById('signalChatPlaceholder');
      if (ph) ph.remove();

      this.appendMessageToDOM('model', reply, replyTime, targetScene, spokenText, this.currentCompanionId);

      // Passende Garderobe auswählen
      this.switchScene(targetScene, null);

      // Stimmwellen-Generierung signalisieren
      this.showSignalWaveOverlay('synthesize', spokenText);

      // Immer laut vorlesen! (Hands-free Voice-First)
      this.speak(spokenText);

    } catch (err) {
      console.error('Chat API Error:', err);
      const ph = document.getElementById('signalChatPlaceholder');
      if (ph) ph.remove();
      this.hideSignalWaveOverlay();
      const fallbackReply = 'Entschuldigung, es gab ein Verbindungsproblem zum Server.';
      const errTime = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
      this.appendMessageToDOM('model', fallbackReply, errTime, 'persona_casual', fallbackReply, this.currentCompanionId);
      this.speak(fallbackReply);
    }
  }

  // =========================================================================
  // SPRACHEINGABE (Microphone & Mobile Fallback)
  // =========================================================================
  setupSpeechRecognition(micBtns, userInput, onSend) {
    const btns = Array.isArray(micBtns) ? micBtns.filter(Boolean) : (micBtns ? [micBtns] : []);
    const toast = document.getElementById('speechStatusToast');
    const toastText = document.getElementById('speechStatusText');

    const showToast = (text, duration = 3000) => {
      if (!toast) return;
      if (toastText) toastText.textContent = text;
      toast.classList.add('visible');
      if (this.toastTimer) clearTimeout(this.toastTimer);
      if (duration > 0) {
        this.toastTimer = setTimeout(() => {
          toast.classList.remove('visible');
        }, duration);
      }
    };

    const hideToast = () => {
      if (toast) toast.classList.remove('visible');
    };

    const triggerFallbackInput = () => {
      const isHttpOnLan = location.protocol === 'http:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1';
      if (isHttpOnLan) {
        const httpsUrl = `https://${location.hostname}:3443`;
        const proceed = confirm(`🎙️ Spracheingabe auf Mobilgeräten:\nChrome & Safari sperren das Mikrofon über unverschlüsseltes HTTP im Heimnetzwerk.\n\nMöchtest du zur sicheren HTTPS-Version (${httpsUrl}) wechseln, um dein Mikrofon direkt freizuschalten?`);
        if (proceed) {
          location.href = httpsUrl;
          return;
        }
      }

      const spokenText = prompt("🎙️ Reinschnacken:\nSprich jetzt deine Nachricht über das Mikrofon-Symbol deiner Handytastatur ein (oder tippe sie hier ein):", "");
      if (spokenText && spokenText.trim()) {
        userInput.value = spokenText.trim();
        showToast(`✓ Verstanden: "${spokenText.trim()}"`, 2000);
        onSend();
      }
    };

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      btns.forEach(btn => {
        btn.addEventListener('click', triggerFallbackInput);
      });
      return;
    }

    let recognition;
    try {
      recognition = new SpeechRecognition();
      recognition.lang = this.getLocaleCode();
      recognition.continuous = false;
      recognition.interimResults = false;
      this.recognition = recognition;
    } catch (err) {
      btns.forEach(btn => btn.addEventListener('click', triggerFallbackInput));
      return;
    }

    let isRecording = false;

    const setRecordingState = (rec) => {
      isRecording = rec;
      btns.forEach(b => {
        if (rec) b.classList.add('recording');
        else b.classList.remove('recording');
      });
    };

    btns.forEach(btn => {
      btn.addEventListener('click', () => {
        if (!isRecording) {
          try {
            recognition.start();
            setRecordingState(true);
            showToast('🎙️ Ich höre dir zu... sprich jetzt!', 0);
          } catch (e) {
            console.warn('SpeechRecognition start failed, fallback:', e);
            setRecordingState(false);
            triggerFallbackInput();
          }
        } else {
          try { recognition.stop(); } catch (e) {}
          setRecordingState(false);
          hideToast();
        }
      });
    });

    recognition.onresult = (e) => {
      const transcript = e.results && e.results[0] && e.results[0][0] && e.results[0][0].transcript;
      setRecordingState(false);
      if (transcript) {
        userInput.value = transcript;
        showToast(`✓ Verstanden: "${transcript}"`, 2200);
        this.showSignalWaveOverlay('voice');
        onSend();
      }
    };

    recognition.onerror = (e) => {
      console.warn('SpeechRecognition error:', e.error);
      setRecordingState(false);
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        showToast('⚠️ Mikrofon-Zugriff im Browser blockiert (in Adressleiste freigeben)', 4000);
        setTimeout(triggerFallbackInput, 1500);
      } else if (e.error === 'no-speech') {
        showToast('Kein Ton erkannt – bitte noch einmal versuchen', 2500);
      } else {
        hideToast();
      }
    };

    recognition.onend = () => {
      setRecordingState(false);
      hideToast();
    };
  }

  // =========================================================================
  // SIGNAL & WAVE HUD OVERLAY (Visualisiert Übertragung & Stimmwellen)
  // =========================================================================
  showSignalWaveOverlay(stage = 'transmit', textSnippet = '') {
    const overlay = document.getElementById('signalWaveOverlay');
    if (!overlay) return;

    const compId = this.currentCompanionId || 'lyra';
    overlay.className = `signal-wave-overlay active ${compId}`;

    const channelNameEl = document.getElementById('signalChannelName');
    const freqBadgeEl = document.getElementById('signalFreqBadge');
    const statusIconEl = document.getElementById('signalStatusIcon');
    const statusTextEl = document.getElementById('signalStatusText');
    const previewQuoteEl = document.getElementById('signalPreviewQuote');

    let channelText = 'STATION NORTH // SIGNAL';
    let freqText = '98.4 MHz';
    let statusMsg = 'Empfange Signal...';
    let icon = '⚡';

    if (compId === 'the_boss') {
      channelText = 'THE BRICKS // 104.2 FM • THE BOSS';
      freqText = '104.2 MHz';
      if (stage === 'voice') {
        icon = '🎙️';
        statusMsg = 'Sprachsignal empfangen • Grid kalkuliert...';
      } else if (stage === 'synthesize') {
        icon = '🕶️';
        statusMsg = 'The Boss schaltet auf Sendung...';
      } else {
        icon = '⚡';
        statusMsg = 'Signal empfangen • Grid verarbeitet Antwort...';
      }
    } else if (compId === 'the_queen') {
      channelText = 'STATION NORTH // 98.4 FM • THE QUEEN';
      freqText = '98.4 MHz';
      if (stage === 'voice') {
        icon = '🎙️';
        statusMsg = 'Stimme empfangen • Queen stimmt sich ein...';
      } else if (stage === 'synthesize') {
        icon = '👑';
        statusMsg = 'The Queen übernimmt das Mikrofon...';
      } else {
        icon = '⚡';
        statusMsg = 'Suche Radio-Frequenz • Signal vibriert...';
      }
    } else { // lyra
      channelText = 'NEURAL FREQUENCY // LYRA';
      freqText = '88.5 MHz';
      if (stage === 'voice') {
        icon = '🎙️';
        statusMsg = 'Sprachimpuls erfasst • Neurale Synapsen aktiv...';
      } else if (stage === 'synthesize') {
        icon = '〰️';
        statusMsg = 'Stimmwelle formt sich...';
      } else {
        icon = '⚡';
        statusMsg = 'Empfange Neurale Welle...';
      }
    }

    if (channelNameEl) channelNameEl.textContent = channelText;
    if (freqBadgeEl) freqBadgeEl.textContent = freqText;
    if (statusIconEl) statusIconEl.textContent = icon;
    if (statusTextEl) statusTextEl.textContent = statusMsg;

    if (previewQuoteEl) {
      if (textSnippet && textSnippet.trim()) {
        const cleanSnippet = textSnippet.replace(/[*_#`\[\]]/g, '').trim();
        const short = cleanSnippet.length > 85 ? cleanSnippet.slice(0, 82).trim() + '...' : cleanSnippet;
        previewQuoteEl.textContent = `„${short}“`;
        previewQuoteEl.style.display = 'block';
      } else {
        previewQuoteEl.textContent = '';
        previewQuoteEl.style.display = 'none';
      }
    }

    if (this.signalWaveTimeout) clearTimeout(this.signalWaveTimeout);
    this.signalWaveTimeout = setTimeout(() => {
      this.hideSignalWaveOverlay();
    }, 30000); // 30s safety timeout
  }

  hideSignalWaveOverlay() {
    const overlay = document.getElementById('signalWaveOverlay');
    if (overlay) {
      overlay.classList.remove('active');
    }
    if (this.signalWaveTimeout) {
      clearTimeout(this.signalWaveTimeout);
      this.signalWaveTimeout = null;
    }
    const ph = document.getElementById('signalChatPlaceholder');
    if (ph) {
      ph.remove();
    }
  }

  // =========================================================================
  // AUDIO PIPELINE & SYNTHESIS
  // =========================================================================
  setupAudioPipeline() {
    this.speechAudio = new Audio();
    this.speechAudio.crossOrigin = 'anonymous';

    this.speechAudio.addEventListener('play', () => {
      // Audio-Abfrage gestartet, buffert aber noch über das Netzwerk!
      this.isSpeaking = true;
      this.isPaused = false;
      this.updateSpeechButtonState('playing');
      const dot = document.querySelector('.status-dot');
      if (dot) dot.classList.add('speaking');
    });

    this.speechAudio.addEventListener('playing', () => {
      // ERST HIER: Ton kommt wirklich aus den Boxen! Jetzt Overlay sanft ausblenden!
      this.hideSignalWaveOverlay();
    });

    this.speechAudio.addEventListener('error', () => {
      this.hideSignalWaveOverlay();
    });

    this.speechAudio.addEventListener('ended', () => {
      this.visemeIndex = 0;
      this.smoothedVolume = 0;
      if (this.speechMode === 'cloud') {
        this.speechQueueIndex++;
        if (this.speechQueueIndex < this.speechQueue.length) {
          this.playNextChunkInQueue();
        } else {
          this.stopSpeech();
        }
      }
    });

    this.speechAudio.addEventListener('waiting', () => {
      this.visemeIndex = 0;
      this.smoothedVolume = 0;
      // Falls Audio puffert: Signal Wave wieder anzeigen
      if (this.speechMode === 'cloud' && this.isSpeaking) {
        this.showSignalWaveOverlay('synthesize');
      }
    });

    this.speechAudio.addEventListener('pause', () => {
      this.visemeIndex = 0;
      this.smoothedVolume = 0;
      if (this.isPaused) {
        this.isSpeaking = false;
        this.updateSpeechButtonState('paused');
        const dot = document.querySelector('.status-dot');
        if (dot) dot.classList.remove('speaking');
      }
    });

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      this.audioCtx = new AudioContextClass();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.25;
      this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);

      if (this.speechAudio) {
        try {
          this.audioSourceNode = this.audioCtx.createMediaElementSource(this.speechAudio);
          this.audioSourceNode.connect(this.analyser);
          this.analyser.connect(this.audioCtx.destination);
        } catch (e) {
          console.warn('createMediaElementSource note:', e);
        }
      }
    }

    // Global Audio Unlocker: Stellt sicher, dass AudioContext bei Klick/Touch sofort aktiv ist
    const unlockAudio = () => {
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      if (this.speechAudio && !this.audioUnlocked) {
        this.speechAudio.load();
        this.audioUnlocked = true;
      }
      if (!this.useCloudVoice && window.speechSynthesis && !this.synthUnlocked) {
        try {
          const dummy = new SpeechSynthesisUtterance(' ');
          dummy.volume = 0.01;
          window.speechSynthesis.speak(dummy);
          this.synthUnlocked = true;
        } catch (e) {}
      }
    };
    document.addEventListener('touchstart', unlockAudio, { passive: true });
    document.addEventListener('touchend', unlockAudio, { passive: true });
    document.addEventListener('pointerdown', unlockAudio, { passive: true });
    document.addEventListener('click', unlockAudio, { passive: true });
  }

  setupSpeech() {
    this.useCloudVoice = true;
    this.chosenCloudVoice = 'auto';
    const voiceSelect = document.getElementById('voiceSelect');
    if (!voiceSelect) return;

    const renderVoiceOptions = () => {
      const currentVal = voiceSelect.value || 'auto';
      let autoText = '✨ Automatisch passend zum Companion (Empfohlen)';
      if (this.currentCompanionId === 'the_boss') {
        autoText = '✨ The Boss (Charon - Tief & Souverän)';
      } else if (this.currentCompanionId === 'the_queen') {
        autoText = '✨ The Queen (Kore - Soul & Warm)';
      } else {
        autoText = '✨ Lyra (Aoede - Natürlich & Warm)';
      }

      let html = `
        <optgroup label="🌟 Google Neural Stimmen (Studio-Qualität für Handy & Desktop)">
          <option value="auto">${autoText}</option>
          <option value="Charon">🕶️ The Boss: Charon (Tief, ruhig & souverän)</option>
          <option value="Fenrir">🕶️ The Boss: Fenrir (Rau & markant)</option>
          <option value="Aoede">🌟 Lyra: Aoede (Natürlich, warm & klar)</option>
          <option value="Kore">👑 The Queen: Kore (Soul & ausdrucksstark)</option>
          <option value="Puck">⚡ Puck (Dynamisch & frisch)</option>
        </optgroup>
      `;

      if (this.synth) {
        const voices = this.synth.getVoices();
        if (voices && voices.length > 0) {
          html += `<optgroup label="🌐 Lokale Browser-Stimmen (System)">`;
          voices.forEach(v => {
            const isFemale = /(female|weiblich|anna|hedda|zira|samantha|monica|amelie|katja|victoria|helena|laura|karen|alice|susan|fiona|veena|tessa|yuna|mei|elena|clara)/i.test(v.name);
            const isMale = /(male|männlich|david|stefan|george|yannick|daniel|markus|martin|alex|fred|thomas|jorge|juan|diego|reed|rishi|oliver)/i.test(v.name);
            const genderBadge = isFemale ? '👩 Weiblich' : (isMale ? '👨 Männlich' : '🗣️ Stimme');
            html += `<option value="native:${v.name}">${genderBadge}: ${v.name} (${v.lang})</option>`;
          });
          html += `</optgroup>`;
        }
      }

      voiceSelect.innerHTML = html;
      voiceSelect.value = currentVal;
    };

    renderVoiceOptions();
    if (this.synth && this.synth.onvoiceschanged !== undefined) {
      this.synth.onvoiceschanged = renderVoiceOptions;
    }

    voiceSelect.addEventListener('change', (e) => {
      const val = e.target.value;
      if (val.startsWith('native:')) {
        this.useCloudVoice = false;
        const vName = val.replace('native:', '');
        this.voice = this.synth ? this.synth.getVoices().find(v => v.name === vName) || null : null;
      } else {
        this.useCloudVoice = true;
        this.chosenCloudVoice = val;
      }
    });
  }

  // Filtert Text für natürliche Sprachausgabe: Codeboxen werden VOLLSTÄNDIG übersprungen!
  cleanTextForSpeech(text) {
    if (!text) return '';
    let cleaned = text;

    // 1. Code-Blöcke (```...```) restlos überspringen (kein Quelltext vorlesen!)
    cleaned = cleaned.replace(/```[\s\S]*?```/g, '');

    // 2. Szenen-Tags [SCENE:...] entfernen
    cleaned = cleaned.replace(/\[SCENE:[^\]]*\]/g, '');

    // 3. Inline-Code (`...`) Backticks entfernen
    cleaned = cleaned.replace(/`([^`]+)`/g, '$1');

    // 4. Markdown Links [Text](url) -> Text
    cleaned = cleaned.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

    // 5. Markdown Formatierungen: fett, kursiv, Überschriften
    cleaned = cleaned.replace(/^#+\s+/gm, '');
    cleaned = cleaned.replace(/[*_~]{1,3}/g, '');

    // 6. Emojis und grafische Symbole entfernen für flüssige Aussprache
    cleaned = cleaned.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F000}-\u{1F2FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}]/gu, '');

    // 7. Aufzählungspunkte bereinigen
    cleaned = cleaned.replace(/^[•\-\*]\s+/gm, '');

    // 8. Mehrfache Leerzeilen normalisieren
    cleaned = cleaned.replace(/\n{2,}/g, '\n').trim();

    return cleaned;
  }

  // Bereitet Sprachblöcke optimal vor:
  // - Für Google Neural Cloud TTS: Zusammenhängende Absätze (bis ~1400 Zeichen) in einem Guss ohne Pausen!
  // - Für Native Browser TTS: Kürzere Sätze (bis ~180 Zeichen), um Chrome-Abbrüche zu verhindern.
  prepareSpeechChunks(text) {
    if (!text) return [];

    if (this.useCloudVoice) {
      const trimmed = text.trim();
      // Wenn der Text unter 1400 Zeichen ist (99% aller Antworten), als EIN einziger flüssiger Block!
      if (trimmed.length <= 1400) {
        return [trimmed];
      }

      // Bei sehr langen Texten: Nach Absätzen oder Satzenden trennen (~1000 Zeichen pro Block)
      const rawParagraphs = trimmed.split(/\n{2,}|\n(?=[A-ZÄÖÜ])/);
      const chunks = [];
      let currentChunk = '';

      for (let p of rawParagraphs) {
        p = p.trim();
        if (!p) continue;

        if ((currentChunk.length + p.length + 1) <= 1200) {
          currentChunk = currentChunk ? (currentChunk + '\n' + p) : p;
        } else {
          if (currentChunk) chunks.push(currentChunk);

          if (p.length <= 1200) {
            currentChunk = p;
          } else {
            // Absätze über 1200 Zeichen nach Sätzen trennen
            const sents = p.split(/(?<=[.!?])\s+/);
            let subChunk = '';
            for (let s of sents) {
              s = s.trim();
              if (!s) continue;
              if ((subChunk.length + s.length + 1) <= 1200) {
                subChunk = subChunk ? (subChunk + ' ' + s) : s;
              } else {
                if (subChunk) chunks.push(subChunk);
                subChunk = s;
              }
            }
            if (subChunk) currentChunk = subChunk;
            else currentChunk = '';
          }
        }
      }
      if (currentChunk) chunks.push(currentChunk);
      return chunks.filter(c => c && c.trim().length > 0);
    } else {
      return this.splitIntoSentences(text);
    }
  }

  // Teilt lange Antworten in gut portionierte Sätze (max ~180 Zeichen) für flüssiges Vorlesen (Fallback)
  splitIntoSentences(text) {
    if (!text) return [];
    const rawParts = text.split(/(?<=[.!?])\s+|\n+/);
    const sentences = [];

    for (let part of rawParts) {
      let p = part.trim();
      if (!p) continue;

      while (p.length > 180) {
        let splitIdx = p.lastIndexOf(' ', 180);
        if (splitIdx === -1) splitIdx = 180;
        const sub = p.slice(0, splitIdx).trim();
        if (sub) sentences.push(sub);
        p = p.slice(splitIdx).trim();
      }
      if (p.length > 0) {
        sentences.push(p);
      }
    }

    return sentences;
  }

  // Aktualisiert das Aussehen des Play / Pause / Repeat Buttons
  updateSpeechButtonState(state) {
    const btn = document.getElementById('speechControlBtn') || document.getElementById('replayBtn');
    if (!btn) return;

    if (state === 'playing') {
      btn.textContent = '⏸';
      btn.title = 'Vorlesen anhalten (Pause)';
      btn.classList.add('playing');
    } else if (state === 'paused') {
      btn.textContent = '▶';
      btn.title = 'Vorlesen fortsetzen (Play)';
      btn.classList.remove('playing');
    } else { // idle / repeat
      btn.textContent = this.lastSpokenText ? '⟲' : '▶';
      btn.title = this.lastSpokenText ? 'Erneut vorlesen (Repeat)' : 'Vorlesen starten';
      btn.classList.remove('playing');
    }
  }

  // Zentrale Steuerung: Play / Pause / Repeat
  togglePlayPauseSpeech() {
    if (this.isSpeaking && !this.isPaused) {
      this.pauseSpeech();
    } else if (this.isPaused) {
      this.resumeSpeech();
    } else {
      if (this.lastSpokenText) {
        this.speak(this.lastSpokenText);
      } else if (this.currentSessionId) {
        const cur = this.sessions.find(s => s.id === this.currentSessionId);
        if (cur && cur.messages) {
          const lastModelMsg = [...cur.messages].reverse().find(m => m.role === 'model');
          if (lastModelMsg) {
            this.speak(lastModelMsg.spoken || lastModelMsg.text);
          }
        }
      }
    }
  }

  pauseSpeech() {
    this.hideSignalWaveOverlay();
    this.isPaused = true;
    this.isSpeaking = false;
    this.visemeIndex = 0;
    this.smoothedVolume = 0;

    if (this.speechMode === 'cloud' && this.speechAudio) {
      this.speechAudio.pause();
    } else if (this.speechMode === 'native' && window.speechSynthesis) {
      window.speechSynthesis.pause();
    }

    const dot = document.querySelector('.status-dot');
    if (dot) dot.classList.remove('speaking');
    this.updateSpeechButtonState('paused');
  }

  resumeSpeech() {
    if (!this.isPaused) return;
    this.isPaused = false;
    this.isSpeaking = true;

    if (this.speechMode === 'cloud' && this.speechAudio) {
      this.speechAudio.play().catch(() => {
        this.playNextSentenceInQueue();
      });
    } else if (this.speechMode === 'native' && window.speechSynthesis) {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      } else {
        this.playNextSentenceInQueue();
      }
    }

    const dot = document.querySelector('.status-dot');
    if (dot) dot.classList.add('speaking');
    this.updateSpeechButtonState('playing');
  }

  getCloudTTSUrl(text) {
    const voiceParam = (this.chosenCloudVoice && this.chosenCloudVoice !== 'auto') ? this.chosenCloudVoice : '';
    const compParam = this.currentCompanionId || 'lyra';
    const keyParam = this.apiKey || '';
    return `/api/tts?text=${encodeURIComponent(text)}&lang=${encodeURIComponent(this.currentLanguage || 'de')}&companion=${encodeURIComponent(compParam)}&voice=${encodeURIComponent(voiceParam)}&apiKey=${encodeURIComponent(keyParam)}`;
  }

  prefetchNextChunk(nextIndex, genId) {
    if (!this.useCloudVoice || nextIndex >= this.speechQueue.length) return;
    if (this.speechPrefetchMap.has(nextIndex)) return;

    const nextChunk = this.speechQueue[nextIndex];
    if (!nextChunk) return;

    const url = this.getCloudTTSUrl(nextChunk);
    const p = fetch(url)
      .then(r => {
        if (!r.ok) throw new Error('TTS fetch status ' + r.status);
        return r.blob();
      })
      .then(blob => {
        if (this.speechGeneration !== genId) return null;
        return URL.createObjectURL(blob);
      })
      .catch(err => {
        console.warn('TTS prefetch warning:', err.message);
        return null;
      });

    this.speechPrefetchMap.set(nextIndex, p);
  }

  playNextChunkInQueue() {
    if (this.speechQueueIndex >= this.speechQueue.length) {
      this.stopSpeech();
      return;
    }

    const chunk = this.speechQueue[this.speechQueueIndex];
    if (!chunk) {
      this.speechQueueIndex++;
      this.playNextChunkInQueue();
      return;
    }

    if (this.useCloudVoice) {
      this.speechMode = 'cloud';
      // Verhindert verlässlich jede Überschneidung mit der alten Browser-Stimme!
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }

      const myGen = ++this.speechGeneration;

      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }

      // Signal Wave Overlay aktiv halten während Cloud-TTS abruft/puffert
      this.showSignalWaveOverlay('synthesize', chunk);

      const playAudioUrl = (url) => {
        if (this.speechGeneration !== myGen) return;
        this.speechAudio.pause();
        this.speechAudio.currentTime = 0;
        this.speechAudio.src = url;
        const playPromise = this.speechAudio.play();
        if (playPromise !== undefined) {
          playPromise.catch((err) => {
            // Beabsichtigte Abbrüche (neuer Klick, Pause etc.) ignorieren
            if (this.speechGeneration !== myGen || err.name === 'AbortError') return;
            console.warn('Cloud TTS playback warning:', err);
            this.hideSignalWaveOverlay();
          });
        }
        // Pipeline: Nächsten Absatz sofort im Hintergrund laden (0ms Latenz zwischen Absätzen!)
        this.prefetchNextChunk(this.speechQueueIndex + 1, myGen);
      };

      // Prüfen, ob der Block schon im Speicher bereitliegt
      if (this.speechPrefetchMap && this.speechPrefetchMap.has(this.speechQueueIndex)) {
        const prefetchedPromise = this.speechPrefetchMap.get(this.speechQueueIndex);
        this.speechPrefetchMap.delete(this.speechQueueIndex);
        prefetchedPromise.then((url) => {
          if (url) {
            playAudioUrl(url);
          } else {
            playAudioUrl(this.getCloudTTSUrl(chunk));
          }
        }).catch(() => {
          playAudioUrl(this.getCloudTTSUrl(chunk));
        });
      } else {
        playAudioUrl(this.getCloudTTSUrl(chunk));
      }
    } else {
      this.speechMode = 'native';
      this.speakSentenceNative(chunk);
    }
  }

  playNextSentenceInQueue() {
    this.playNextChunkInQueue();
  }

  speakSentenceNative(sentence) {
    if (!window.speechSynthesis) {
      this.stopSpeech();
      return;
    }

    try {
      const utt = new SpeechSynthesisUtterance(sentence);
      const langPrefix = this.currentLanguage || 'de';
      const voiceConfig = (this.companionPackage && this.companionPackage.voice) ? this.companionPackage.voice : { gender: 'female', pitch: 1.05, rate: 1.0 };
      const voices = window.speechSynthesis.getVoices();
      
      if (voiceConfig.gender === 'male') {
        const maleVoice = voices.find(v => v.lang.startsWith(langPrefix) && (v.name.includes('Male') || v.name.includes('Stefan') || v.name.includes('Martin') || v.name.includes('Yannick') || v.name.includes('Markus'))) || voices.find(v => v.lang.startsWith(langPrefix));
        if (maleVoice) utt.voice = maleVoice;
      } else {
        const femaleVoice = voices.find(v => v.lang.startsWith(langPrefix) && (v.name.includes('Female') || v.name.includes('Anna') || v.name.includes('Samantha') || v.name.includes('Monica') || v.name.includes('Amelie') || v.name.includes('Google') || v.name.includes('Natural'))) || voices.find(v => v.lang.startsWith(langPrefix));
        if (femaleVoice) utt.voice = femaleVoice;
      }

      utt.lang = this.getLocaleCode();
      utt.rate = voiceConfig.rate || 1.0;
      utt.pitch = voiceConfig.pitch || 1.0;

      utt.onstart = () => {
        this.hideSignalWaveOverlay();
        this.isSpeaking = true;
        this.isPaused = false;
        this.updateSpeechButtonState('playing');
        const dot = document.querySelector('.status-dot');
        if (dot) dot.classList.add('speaking');
      };

      utt.onend = () => {
        if (this.speechMode === 'native' && !this.isPaused) {
          this.speechQueueIndex++;
          if (this.speechQueueIndex < this.speechQueue.length) {
            this.playNextChunkInQueue();
          } else {
            this.stopSpeech();
          }
        }
      };

      utt.onerror = (e) => {
        console.warn('SpeechSynthesis error:', e);
        if (this.speechMode === 'native' && !this.isPaused) {
          this.speechQueueIndex++;
          if (this.speechQueueIndex < this.speechQueue.length) {
            this.playNextChunkInQueue();
          } else {
            this.stopSpeech();
          }
        }
      };

      window.speechSynthesis.speak(utt);
    } catch (e) {
      console.warn('speakSentenceNative exception:', e);
      this.stopSpeech();
    }
  }

  speak(text) {
    if (!this.autoSpeak || this.isMuted || !text) {
      this.hideSignalWaveOverlay();
      return;
    }
    this.lastSpokenText = text;

    // keepOverlay = true verhindert vorzeitiges Ausblenden des Overlays beim Vorbereiten der Sprache
    this.stopSpeech(true);

    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }

    const cleaned = this.cleanTextForSpeech(text);
    if (!cleaned) {
      this.hideSignalWaveOverlay();
      return;
    }

    // Zeige das Overlay mit Voransichts-Zitat an, bis der Ton aus den Boxen schallt
    this.showSignalWaveOverlay('synthesize', cleaned);

    this.speechQueue = this.prepareSpeechChunks(cleaned);
    this.speechQueueIndex = 0;
    this.isPaused = false;

    if (this.speechQueue.length > 0) {
      this.playNextChunkInQueue();
    } else {
      this.hideSignalWaveOverlay();
    }
  }

  stopSpeech(keepOverlay = false) {
    if (!keepOverlay) {
      this.hideSignalWaveOverlay();
    }
    this.speechGeneration = (this.speechGeneration || 0) + 1;
    this.isSpeaking = false;
    this.isPaused = false;
    this.speechQueue = [];
    this.speechQueueIndex = 0;
    this.visemeIndex = 0;
    this.smoothedVolume = 0;

    // Prefetch Blob-URLs freigeben gegen Speicherlecks
    if (this.speechPrefetchMap) {
      this.speechPrefetchMap.forEach(p => {
        if (p && typeof p.then === 'function') {
          p.then(url => {
            if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
          }).catch(() => {});
        }
      });
      this.speechPrefetchMap.clear();
    }

    if (this.speechAudio) {
      this.speechAudio.pause();
      this.speechAudio.currentTime = 0;
      this.speechAudio.removeAttribute('src');
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    const dot = document.querySelector('.status-dot');
    if (dot) dot.classList.remove('speaking');
    this.updateSpeechButtonState('idle');
  }

  // =========================================================================
  // MUNDBEWEGUNG & VISEME-MODULATION (Mit Smartphone-Audio-Fix!)
  // =========================================================================
  updateAudioViseme() {
    if (!this.isSpeaking) {
      this.visemeIndex = 0;
      this.smoothedVolume = 0;
      return;
    }

    const now = Date.now();

    // 1. ECHTE CLOUD-STIMME MIT WEB AUDIO ANALYSER
    if (this.speechMode === 'cloud' && this.analyser && this.dataArray) {
      // Wenn der Audioplayer pausiert ist, puffert oder zwischen Sätzen lädt: Mund SOFORT zu!
      if (!this.speechAudio || this.speechAudio.paused || this.speechAudio.ended || this.speechAudio.readyState < 2) {
        this.visemeIndex = 0;
        this.smoothedVolume = 0;
        return;
      }

      this.analyser.getByteFrequencyData(this.dataArray);
      let sum = 0;
      let count = 0;
      // Bei fftSize=256 decken Bins 1 bis 20 genau 172 Hz bis 3440 Hz ab (Stimm-Grundton & Formanten F1/F2)
      for (let i = 1; i < 20; i++) {
        sum += this.dataArray[i];
        count++;
      }
      const rawVolume = count > 0 ? (sum / count) : 0;

      // Echte Sprechpause / Stille zwischen Wörtern (Pegel unter Rauschgrenze)
      if (rawVolume < 5) {
        this.smoothedVolume = this.smoothedVolume * 0.25;
        // Sofort Mund schließen, ohne künstliche Verzögerung!
        if (this.smoothedVolume < 6) {
          this.visemeIndex = 0;
          this.lastVisemeChangeTime = now;
        }
        return;
      }

      // Echte Sprachaktivität: Reaktive Glättung
      this.smoothedVolume = this.smoothedVolume * 0.35 + rawVolume * 0.65;

      if (now - this.lastVisemeChangeTime > 65) {
        let targetIndex = 1;
        if (this.smoothedVolume < 16) {
          targetIndex = 1; // Konsonant / leichte Lippenöffnung
        } else if (this.smoothedVolume < 45) {
          targetIndex = 2; // Mittlere Vokalöffnung
        } else if (this.smoothedVolume < 75) {
          targetIndex = 4; // Gerundetes O/U
        } else {
          targetIndex = 3; // Weit geöffnetes A/E
        }

        if (targetIndex !== this.visemeIndex) {
          this.visemeIndex = targetIndex;
          this.lastVisemeChangeTime = now;
        }
      }
      return;
    }

    // 2. NATIVE SPRACHAUSGABE (SpeechSynthesis Fallback ohne rohen Web-Audio-Stream)
    if (now - this.lastVisemeChangeTime > 90) {
      const syllableCadence = [1, 2, 0, 3, 2, 1, 0, 4, 2, 0, 3, 1];
      const step = Math.floor(now / 90) % syllableCadence.length;
      this.visemeIndex = syllableCadence[step];
      this.lastVisemeChangeTime = now;
    }
  }

  // =========================================================================
  // MULTI-COMPANION WECHSELN (Lyra / The Boss / The Queen)
  // =========================================================================
  setCompanion(companionId) {
    if (!this.packages || !this.packages[companionId]) return;
    this.currentCompanionId = companionId;
    localStorage.setItem('active_companion', companionId);
    this.companionPackage = this.packages[companionId];
    this.scenes = this.companionPackage.scenes;
    this.scenarioChats = this.companionPackage.scenarioChats;

    // Preload missing images for newly selected companion
    Object.keys(this.scenes).forEach(k => {
      const s = this.scenes[k];
      if (s.personaSrc && !this.images[s.personaSrc]) {
        const img = new Image();
        img.src = s.personaSrc;
        img.onload = () => { this.images[s.personaSrc] = img; };
      }
      if (s.bgSrc && !this.images[s.bgSrc]) {
        const img = new Image();
        img.src = s.bgSrc;
        img.onload = () => { this.images[s.bgSrc] = img; };
      }
    });

    // Preload companion facial feature overlays (eyes / mouth)
    if (this.companionPackage.features) {
      const feat = this.companionPackage.features;
      if (feat.eyes && feat.eyes.src && !this.images[feat.eyes.key]) {
        const img = new Image();
        img.src = feat.eyes.src;
        img.onload = () => { this.images[feat.eyes.key] = img; };
      }
      if (feat.mouth && feat.mouth.visemes) {
        feat.mouth.visemes.forEach(v => {
          if (v && v.src && !this.images[v.key]) {
            const img = new Image();
            img.src = v.src;
            img.onload = () => { this.images[v.key] = img; };
          }
        });
      }
    }

    this.updateCompanionUI();

    // Scene anpassen: Beim Wechsel sofort den passenden Default-Look des Begleiters aktivieren!
    const targetScene = (this.companionPackage && this.companionPackage.defaultScene) ? this.companionPackage.defaultScene : 'persona_casual';
    this.switchScene(targetScene);

    // Falls die aktuelle Unterhaltung ein unberührter neuer Chat ist, Begrüßung sofort anpassen
    const current = this.sessions.find(s => s.id === this.currentSessionId);
    if (current && current.messages && current.messages.length === 1 && current.messages[0].role === 'model') {
      const greeting = this.getCompanionGreeting(companionId);
      current.messages[0].text = greeting.text;
      current.messages[0].spoken = greeting.spoken;
      current.messages[0].sceneKey = greeting.sceneKey;
      current.messages[0].companionId = companionId;
      current.sceneKey = greeting.sceneKey;
      current.companionId = companionId;
      this.saveSessions();
      this.renderCurrentChat();
    }

    this.logEvent('engine', 'switch_companion', { companionId, name: this.companionPackage.name });
  }

  updateCompanionUI() {
    const pkg = this.companionPackage;
    if (!pkg) return;
    const titleEl = document.getElementById('activeCompanionName');
    const roleEl = document.getElementById('activeCompanionRole');
    if (titleEl) titleEl.textContent = pkg.name;
    if (roleEl) {
      if (pkg.id === 'sn_boss_package') {
        roleEl.textContent = 'Station North Patron';
      } else if (pkg.id === 'sn_queen_package') {
        roleEl.textContent = 'Voice of Station North';
      } else {
        roleEl.textContent = 'Allround-Begleiterin';
      }
    }

    const userInput = document.getElementById('userInput');
    if (userInput) {
      userInput.placeholder = `Schreib oder sprich mit ${pkg.name}...`;
    }

    const voiceSelect = document.getElementById('voiceSelect');
    if (voiceSelect) {
      const autoOpt = voiceSelect.querySelector('option[value="auto"]');
      if (autoOpt) {
        if (this.currentCompanionId === 'the_boss') {
          autoOpt.textContent = '✨ Automatisch: The Boss (Charon - Tief & Souverän)';
        } else if (this.currentCompanionId === 'the_queen') {
          autoOpt.textContent = '✨ Automatisch: The Queen (Kore - Soul & Warm)';
        } else {
          autoOpt.textContent = '✨ Automatisch: Lyra (Aoede - Natürlich & Warm)';
        }
      }
    }

    document.querySelectorAll('.companion-btn, .companion-choice-card').forEach(el => {
      if (el.dataset.companion === this.currentCompanionId) {
        el.classList.add('active');
      } else {
        el.classList.remove('active');
      }
    });
  }

  // =========================================================================
  // SZENEN & GARDEROBE WECHSELN
  // =========================================================================
  switchScene(sceneKey, promptText) {
    if (!this.scenes[sceneKey]) return;
    this.currentSceneKey = sceneKey;
    const scene = this.scenes[sceneKey];
    this.logEvent('engine', 'switch_scene', { sceneKey, badge: scene.badge, promptText: promptText || null });

    const badge = document.getElementById('sceneBadge');
    if (badge) badge.textContent = `${scene.badge} ▾`;

    const video = document.getElementById('companionVideo');
    const canvas = document.getElementById('companionCanvas');

    if (scene.isVideo) {
      this.stopSpeech();
      if (video) {
        video.classList.add('active');
        video.currentTime = 0;
        video.play().catch(() => {});
      }
      if (canvas) canvas.style.opacity = '0';
    } else {
      if (video) {
        video.pause();
        video.classList.remove('active');
      }
      if (canvas) canvas.style.opacity = '1';
      this.draw();
      if (promptText) {
        this.speak(scene.spoken);
      }
    }
  }

  // =========================================================================
  // RENDER LOOP & CANVAS ZEICHNEN (16:9 Widescreen)
  // =========================================================================
  renderLoop() {
    const render = () => {
      this.draw();
      requestAnimationFrame(render);
    };
    requestAnimationFrame(render);
  }

  draw() {
    const ctx = this.ctx;
    const now = Date.now();

    ctx.clearRect(0, 0, 1376, 768);

    // 1. Sanfte, lebendige Atembewegung
    const breathOffset = Math.sin(now / 700) * 1.5;

    // 2. Aktuelle Szene & Garderobe
    const scene = this.scenes[this.currentSceneKey] || this.scenes['persona_casual'];
    
    // Hintergrund zeichnen mit Fallback
    const bgImg = (scene && scene.bgSrc && this.images[scene.bgSrc]) ||
                  (this.companionPackage && this.companionPackage.defaultBg && this.images[this.companionPackage.defaultBg]) ||
                  (this.currentCompanionId === 'the_boss' ? this.images['/personas/persona_sn_boss/background.webp?v=2'] :
                  (this.currentCompanionId === 'the_queen' ? this.images['/personas/persona_sn_queen/background.webp?v=2'] :
                  this.images['/assets/backgrounds/bg_casual.webp']));
    if (bgImg) {
      ctx.drawImage(bgImg, 0, 0, 1376, 768);
    }

    // Outfit zeichnen mit robustem Multi-Tier-Fallback
    const personaImg = (scene && scene.personaSrc && this.images[scene.personaSrc]) ||
                       (this.companionPackage && this.companionPackage.avatar && this.images[this.companionPackage.avatar]) ||
                       (this.currentCompanionId === 'the_boss' ? this.images['/personas/persona_sn_boss/avatar.png'] : 
                       (this.currentCompanionId === 'the_queen' ? this.images['/personas/persona_sn_queen/avatar.png'] : 
                       this.images['/assets/personas/persona_casual.png']));
    if (personaImg) {
      ctx.drawImage(personaImg, 0, breathOffset, 1376, 768);
    }

    // 3. Optionaler Veo Head Stream (falls Frames vorhanden)
    if (this.headStreamFrames && this.headStreamFrames.length > 0 && this.headStreamMeta) {
      const frameIdx = Math.floor((now / 1000) * (this.headStreamMeta.fps || 24)) % this.headStreamFrames.length;
      const headImg = this.headStreamFrames[frameIdx];
      if (headImg) {
        ctx.drawImage(
          headImg,
          this.headStreamMeta.anchor_x || 540,
          (this.headStreamMeta.anchor_y || 40) + breathOffset,
          this.headStreamMeta.width || 296,
          this.headStreamMeta.height || 300
        );
      }
      return;
    }

    // 4. Natürliches Augenblinzeln (Companion-spezifisch)
    const feat = (this.companionPackage && this.companionPackage.features) ? this.companionPackage.features : null;
    const eyeBox = (feat && feat.eyes) ? feat.eyes : { key: 'blink_169', x: 615, y: 130, w: 150, h: 45 };
    const mouthBox = (feat && feat.mouth) ? feat.mouth : { x: 650, y: 195, w: 80, h: 35 };

    if (!this.isBlinking && now - this.lastBlinkTime > this.nextBlinkInterval) {
      this.isBlinking = true;
      this.lastBlinkTime = now;
      this.nextBlinkInterval = 2800 + Math.random() * 3200;
      setTimeout(() => {
        this.isBlinking = false;
      }, this.blinkDuration);
    }

    if (this.isBlinking && eyeBox && this.images[eyeBox.key]) {
      ctx.drawImage(this.images[eyeBox.key], eyeBox.x, eyeBox.y + breathOffset, eyeBox.w, eyeBox.h);
    }

    // 5. Lippen-Animation (Companion-spezifisch)
    this.updateAudioViseme();

    if (this.visemeIndex > 0 && mouthBox) {
      let visemeImg = null;
      if (mouthBox.visemes && mouthBox.visemes[this.visemeIndex]) {
        visemeImg = this.images[mouthBox.visemes[this.visemeIndex].key];
      } else {
        visemeImg = this.images[`viseme_${this.visemeIndex}_169`];
      }
      if (visemeImg) {
        ctx.drawImage(visemeImg, mouthBox.x, mouthBox.y + breathOffset, mouthBox.w, mouthBox.h);
      }
    }

    // 6. Signature Feature: The Boss Cigarette Ember Glow & Live Pixel Smoke
    if (this.currentCompanionId === 'the_boss' && feat && feat.cigarette) {
      this.updateAndRenderBossCigarette(ctx, feat.cigarette, breathOffset, now);
    }
  }

  updateAndRenderBossCigarette(ctx, cigMeta, breathOffset, now) {
    if (!this.smokeParticles) this.smokeParticles = [];

    // Drop tip slightly if mouth opens wide (visemes)
    const jawDrop = (this.visemeIndex === 3 ? 2 : (this.visemeIndex === 2 ? 1 : (this.visemeIndex === 4 ? 1 : 0)));
    const tipX = cigMeta.tipX || 623;
    const tipY = (cigMeta.tipY || 229) + breathOffset + jawDrop;

    // 1. Glow intensity based on speech volume (dynamisch beim Reden!)
    // Im Ruhezustand sanftes Glimmen (0.20 .. 0.30)
    let glow = 0.22 + Math.sin(now / 380) * 0.08;
    if (this.isSpeaking && this.smoothedVolume > 4) {
      // Beim Sprechen helles Aufglimmen gekoppelt an die Audio-Amplitude!
      const audioBoost = Math.min(1.0, (this.smoothedVolume - 4) / 45);
      glow = 0.52 + audioBoost * 0.48; // Bis zu 1.0 intensiv!
    }

    // 2. Glut & Heißer Kern rendern (skaliert für die anatomisch kalibrierte Zigarette)
    ctx.save();
    const rad = 3.2 + glow * 6.0;
    const grad = ctx.createRadialGradient(tipX, tipY, 0.5, tipX, tipY, rad);
    grad.addColorStop(0, `rgba(255, 240, 170, ${0.9 * glow})`);
    grad.addColorStop(0.35, `rgba(255, 110, 20, ${0.7 * glow})`);
    grad.addColorStop(1, 'rgba(255, 40, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(tipX, tipY, rad, 0, Math.PI * 2);
    ctx.fill();

    // Heißer Pixel-Kern (4x4 Block passend zur 6px Zigarettendicke)
    ctx.fillStyle = glow > 0.65 ? '#FFF8DC' : '#FF6600';
    ctx.fillRect(Math.round(tipX - 2), Math.round(tipY - 2), 4, 4);
    ctx.restore();

    // 3. Aufsteigende, feine Zigaretten-Rauchschwaden (weich, rauchblau und ohne Schneegestöber!)
    const spawnChance = this.isSpeaking ? 0.42 : 0.22;
    if (Math.random() < spawnChance) {
      this.smokeParticles.push({
        id: Math.random(),
        x: tipX - 1 + (Math.random() - 0.5) * 1.5,
        y: tipY - 2,
        vx: -0.32 - Math.random() * 0.38, // Sanfter natürlicher Drift nach links weg vom Gesicht
        vy: -1.25 - Math.random() * 0.65, // Zügiger thermischer Auftrieb nach oben
        size: 1.4,
        maxSize: 4.8 + Math.random() * 2.8,
        alpha: 0.35 + (this.isSpeaking ? 0.15 : 0),
        life: 0,
        maxLife: 44 + Math.random() * 26
      });
    }

    // 4. Rauchpartikel bewegen & als weiche, durchscheinende Schwaden zeichnen
    ctx.save();
    for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
      const p = this.smokeParticles[i];
      p.life++;
      if (p.life >= p.maxLife) {
        this.smokeParticles.splice(i, 1);
        continue;
      }
      p.x += p.vx + Math.sin((now / 180) + (p.id * 10)) * 0.16;
      p.y += p.vy;
      p.vy *= 0.985; // Sanfte Ausdehnung in der Höhe

      const progress = p.life / p.maxLife;
      const curRadius = Math.max(0.8, (p.size + (p.maxSize - p.size) * progress) / 2);
      const curAlpha = p.alpha * (1 - progress);

      // Rauchiges Schieferblau / Aschgrau statt weißem Schneefall
      ctx.fillStyle = `rgba(160, 175, 196, ${curAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, curRadius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  setupPWA() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }
}

// Start Engine
window.addEventListener('DOMContentLoaded', () => {
  window.companionApp = new CompanionEngine();
});
