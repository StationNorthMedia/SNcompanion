# 📦 Companion Package Specification (v1.0)
**Station North Visual AI Companion Architecture**

This specification defines the format, asset conventions, and runtime requirements for creating modular **Companion Packages** for the Lyra North engine.

Any human artist or generative AI model can use this specification to create a new companion character that can be dropped into the engine with zero code modifications.

---

## 1. Package Architecture Overview

A **Companion Package** encapsulates:
- Character identity, metadata, and default personality.
- A collection of **Scenes (Wardrobes & Environments)**.
- Character sprite layers: Base idle, speaking visemes, and blinking animation.
- Curated **Scenario Chats** for instant demo capabilities without requiring an API key.

```
+-----------------------------------------------------------+
|                   CompanionPackage                        |
|  - id: 'character_id_v1'                                  |
|  - name: 'Character Name'                                 |
|  - scenes: { [sceneKey]: SceneDefinition }                |
|  - scenarioChats: { [sceneKey]: ScenarioChatDefinition }  |
+-----------------------------+-----------------------------+
                              |
        +---------------------+---------------------+
        |                                           |
        v                                           v
+-------------------------------+   +-------------------------------+
|       SceneDefinition         |   |    ScenarioChatDefinition     |
| - personaSrc (Sprite PNG)     |   | - title (Sidebar topic)       |
| - bgSrc (16:9 WebP)           |   | - question (User prompt)      |
| - title, badge, icon          |   | - reply (Full AI markdown)    |
| - spoken (Audio greeting)     |   | - spoken (Fallback TTS)       |
+-------------------------------+   +-------------------------------+
```

---

## 2. TypeScript / Interface Definitions

```typescript
export interface CompanionPackageConfig {
  id: string;               // Unique alphanumeric identifier, e.g. "lyra_north_v4"
  name: string;             // Display name, e.g. "Lyra"
  version: string;          // Semantic version, e.g. "4.0.0"
  author?: string;          // Creator, e.g. "Station North"
  description?: string;     // Short description of character personality
  scenes: Record<string, SceneDefinition>;
  scenarioChats: Record<string, ScenarioChatDefinition>;
}

export interface SceneDefinition {
  personaSrc: string;       // Path to character sprite PNG with transparency (e.g. "/assets/personas/persona_chef.png")
  bgSrc: string;            // Path to 16:9 widescreen environment (.webp or .jpg)
  title: string;            // Human-readable title, e.g. "Küche & Rezepte"
  badge: string;            // Short badge text for header, e.g. "🍳 Köchin"
  icon: string;             // Emoji icon for UI, e.g. "🍳"
  spoken: string;           // Spoken greeting triggered upon wardrobe transition
}

export interface ScenarioChatDefinition {
  title: string;            // Chat session title in the sidebar, e.g. "Fluffige Pfannkuchen"
  question: string;         // Initial user inquiry
  reply: string;            // Full multi-paragraph companion response (Markdown)
  spoken?: string;          // Optional concise audio summary for demo TTS
}
```

---

## 3. Asset Specifications & Graphic Guidelines

### A. Environment Backgrounds (`bgSrc`)
- **Resolution:** 1376 × 768 px (16:9 widescreen) or 1920 × 1080 px.
- **Format:** Modern `.webp` recommended (quality 85) for minimal load times.
- **Style:** Subtle depth of field / soft blur in the background helps the character sprite pop.

### B. Character Persona Sprites (`personaSrc`)
- **Resolution:** Rendered within the 1376 × 768 canvas coordinate space. Character height is typically ~600–700 px centered on the right half of the widescreen canvas (X: ~800–1200 px).
- **Format:** 32-bit `.png` with transparent alpha channel.
- **Art Style:** Pixel art, vector illustration, anime cel-shading, or realistic render.
- **Clothing / Pose:** Distinctive clothing representing each persona (e.g., apron for cooking, overall for mechanics, blazer for legal matters).

### C. Procedural Visemes & Lip-Sync Modulation
The engine modulates mouth movement dynamically during speech synthesis:
- **Viseme 0:** Neutral / closed mouth.
- **Viseme 1:** Slight opening / consonants (M, B, P, F).
- **Viseme 2:** Medium vowel opening (I, E, S, T).
- **Viseme 3:** Wide open vowel (A, Ä).
- **Viseme 4:** Rounded lip posture (O, U, W).

---

## 4. Prompt Classification & Scene Tagging

When hooked up to Google Gemini or another LLM, the model classifies user intent and appends a scene tag at the end of its response:

```
User: "Can you help me check why my car engine is sputtering?"
AI: "I've pulled up the diagnostic data and put on my garage overalls!
Let's check the spark plugs and vacuum hoses first.

[SCENE:persona_mechanic]"
```

The runtime detects `[SCENE:persona_mechanic]`, strips the tag before showing the text to the user, and immediately executes `engine.switchScene('persona_mechanic')`.

---

## 5. Generator Template (For AI Agents)

To create a new companion package using any AI agent, prompt the model:

```markdown
Generate a valid CompanionPackage for the Lyra North engine.
Character Name: [Name]
Theme / Setting: [e.g. Cyberpunk Hacker, Fantasy Alchemist, Cozy Coffee Barista]
Include at least 4 personas with matching backgrounds, icons, spoken lines, and full scenario chats.
Output strictly as a valid JavaScript module implementing the CompanionPackage class.
```

---

## 6. Station North Contribution Standard
Companion packages can be submitted to the official community repository by placing them in:
```
public/packages/<character_id>/
├── package.js
├── backgrounds/
└── personas/
```
