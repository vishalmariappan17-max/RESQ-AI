/**
 * RESQ AI – Gemini API & Fallback Intelligent Medical First-Aid Engine
 */

// Local Storage Key for User API Key
const API_KEY_STORAGE_KEY = 'resq_ai_gemini_key';

// System prompt for strict First-Aid safety constraints
const SYSTEM_FIRST_AID_INSTRUCTION = `
You are RESQ AI, an intelligent, empathetic emergency first-aid assistant.
CRITICAL MANDATORY RULES:
1. Provide ONLY immediate, actionable FIRST-AID guidance.
2. NEVER attempt to diagnose any disease, illness, or medical condition.
3. If the situation sounds severe, life-threatening, or includes unconsciousness, chest pain, major trauma, severe burns, or heavy bleeding, ALWAYS start your response by strongly advising the user to CALL EMERGENCY SERVICES (108 / 911) IMMEDIATELY.
4. Format instructions in clear, bolded step-by-step bullet points (e.g. **Step 1: Check Safety**, **Step 2: Apply Pressure**).
5. Keep explanations short, clear, and easy to read during a high-stress emergency panic situation.
6. End with a reminder: "This is basic first-aid advice only. Await professional medical responders."
`;

/**
 * Embedded Knowledge Base for Offline / Fallback Operations
 * Ensures 100% reliable emergency assistance even without internet or API Key!
 */
const EMERGENCY_FALLBACK_KNOWLEDGE = {
  burns: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** immediately if the burn is large, on the face/hands, or caused by chemicals/electricity.

**Immediate First-Aid Steps for Burns:**
- **Step 1: Cool the Burn:** Hold under cool (not cold) running water for at least 10–20 minutes immediately.
- **Step 2: Remove Constrictions:** Gently remove rings, belts, or tight clothes near the burned area before swelling starts.
- **Step 3: Cover Cleanly:** Cover loose with sterile gauze or clean plastic wrap. Do NOT wrap tightly.
- **Step 4: Protect:** Do NOT pop blisters. Do NOT apply ice, butter, grease, or toothpaste.

*This is basic first-aid advice only. Seek professional medical care.*
`,

  bleeding: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** immediately if blood is spurting, will not stop after 10 minutes of direct pressure, or victim feels faint/dizzy.

**Immediate First-Aid Steps for Heavy Bleeding:**
- **Step 1: Apply Direct Pressure:** Place a clean cloth, bandage, or sterile gauze directly over the wound and push down firmly with both hands.
- **Step 2: Keep Pressing:** Do NOT lift the cloth to check. Keep continuous pressure. If blood soaks through, add another cloth on top.
- **Step 3: Elevate if Safe:** If no fracture is suspected, raise the injured limb above heart level.
- **Step 4: Keep Warm:** Lay the person down flat and cover with a blanket to prevent shock.

*This is basic first-aid advice only. Await professional medical responders.*
`,

  choking: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** immediately if the person cannot breathe, talk, or cough, or turns blue.

**Immediate First-Aid Steps for Choking (Adult/Child over 1 year):**
- **Step 1: Give 5 Back Blows:** Stand behind the person, lean them slightly forward, and deliver 5 firm blows between their shoulder blades with the heel of your hand.
- **Step 2: Give 5 Abdominal Thrusts (Heimlich):** Wrap your arms around their waist. Make a fist above their navel, cover with your other hand, and pull sharply inward and upward 5 times.
- **Step 3: Alternate:** Repeat 5 back blows and 5 abdominal thrusts until object is dislodged or help arrives.
- **If Unconscious:** Lower to floor and begin CPR immediately.

*This is basic first-aid advice only. Await professional medical responders.*
`,

  fracture: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** if the bone is piercing skin, limb is deformed, or head/neck/spine injury is suspected.

**Immediate First-Aid Steps for Suspected Fracture/Broken Bone:**
- **Step 1: Immobilize the Area:** Do NOT move the injured limb. Keep it in the exact position found.
- **Step 2: Control Bleeding:** If skin is broken, apply gentle pressure with a clean cloth around the wound.
- **Step 3: Apply Ice/Cold Pack:** Wrap ice in a towel and place gently near the injury for 15-20 minutes to reduce swelling.
- **Step 4: Splint (Only if trained):** Support the bone with padding or rolled newspapers above and below the joint.

*This is basic first-aid advice only. Await professional medical responders.*
`,

  electric: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** IMMEDIATELY for any high-voltage or electrical shock.

**Immediate First-Aid Steps for Electric Shock:**
- **Step 1: Do NOT Touch Victim Directly:** Ensure power source is TURNED OFF at circuit breaker before touching victim.
- **Step 2: Separate safely:** Use a dry wooden broomstick or non-conductive object to push victim away from wire if power cannot be cut.
- **Step 3: Check Breathing:** If victim is unresponsive and not breathing, start CPR immediately.
- **Step 4: Treat Burns:** Cover electrical entry/exit burn wounds with sterile gauze.

*This is basic first-aid advice only. Await professional medical responders.*
`,

  snake: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** IMMEDIATELY. All snake bites must be treated as potential medical emergencies.

**Immediate First-Aid Steps for Snake Bite:**
- **Step 1: Keep Calm & Still:** Restrict movement to prevent venom from spreading through the bloodstream.
- **Step 2: Position Below Heart:** Keep the bitten limb lower than heart level.
- **Step 3: Remove Constricting Items:** Remove rings, watches, or tight clothes before swelling occurs.
- **Step 4: Clean & Cover:** Gently wash wound with clean water and cover loosely with dry cloth.
- **DO NOT:** Do NOT cut the wound, do NOT suck venom out, do NOT apply ice, and do NOT apply tight tourniquets.

*This is basic first-aid advice only. Await professional medical responders.*
`,

  poisoning: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** or Poison Control Center IMMEDIATELY.

**Immediate First-Aid Steps for Poisoning:**
- **Step 1: Identify Poison:** Try to identify the container, chemical, or substance swallowed or inhaled.
- **Step 2: Swallowing:** Do NOT induce vomiting unless instructed by medical professionals. If conscious, rinse mouth with water.
- **Step 3: Inhaled Poison:** Move person into fresh air immediately.
- **Step 4: Skin Contact:** Flush skin with clean running water for 15 minutes.
- **Step 5: Unconscious Victim:** Turn onto left side (recovery position) to prevent choking.

*This is basic first-aid advice only. Await professional medical responders.*
`,

  cpr: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** IMMEDIATELY before starting CPR. Request an AED (Defibrillator) if available.

**Immediate Hands-Only CPR Steps:**
- **Step 1: Check Responsiveness:** Tap shoulders firmly and ask "Are you okay?". Check for breathing.
- **Step 2: Position Hands:** Place heel of one hand in the center of the chest. Interlock fingers of second hand on top.
- **Step 3: Push Hard & Fast:** Push down at least 2 inches (5 cm) at a rate of 100 to 120 compressions per minute (to the beat of "Staying Alive").
- **Step 4: Continue Compressions:** Keep pushing continuously until emergency paramedics take over or AED arrives.

*This is basic first-aid advice only. Await professional medical responders.*
`
};

export function getSavedApiKey() {
  return localStorage.getItem(API_KEY_STORAGE_KEY) || '';
}

export function saveApiKey(key) {
  if (key) {
    localStorage.setItem(API_KEY_STORAGE_KEY, key.trim());
  } else {
    localStorage.removeItem(API_KEY_STORAGE_KEY);
  }
}

/**
 * Match query to fallback knowledge base if Gemini API is offline or unconfigured
 */
function getFallbackResponse(promptText) {
  const text = promptText.toLowerCase();
  
  if (text.includes('burn')) return EMERGENCY_FALLBACK_KNOWLEDGE.burns;
  if (text.includes('bleed') || text.includes('blood') || text.includes('cut')) return EMERGENCY_FALLBACK_KNOWLEDGE.bleeding;
  if (text.includes('chok') || text.includes('swallow')) return EMERGENCY_FALLBACK_KNOWLEDGE.choking;
  if (text.includes('fractur') || text.includes('bone') || text.includes('break')) return EMERGENCY_FALLBACK_KNOWLEDGE.fracture;
  if (text.includes('electric') || text.includes('shock') || text.includes('current')) return EMERGENCY_FALLBACK_KNOWLEDGE.electric;
  if (text.includes('snake') || text.includes('bite') || text.includes('venom')) return EMERGENCY_FALLBACK_KNOWLEDGE.snake;
  if (text.includes('poison') || text.includes('chemical') || text.includes('swallowed acid')) return EMERGENCY_FALLBACK_KNOWLEDGE.poisoning;
  if (text.includes('cpr') || text.includes('heart') || text.includes('unconscious') || text.includes('breathing')) return EMERGENCY_FALLBACK_KNOWLEDGE.cpr;

  // General Emergency Response
  return `
🚨 **If this is a life-threatening medical emergency, call 108 / 911 immediately.**

**General Emergency First-Aid Guidelines:**
- **Step 1: Ensure Scene Safety:** Make sure the environment is safe for you and the victim before approaching.
- **Step 2: Check Responsiveness:** Tap victim and check if they are breathing normally.
- **Step 3: Call Emergency Services:** Dial **108 / 911** or delegate someone nearby to call while you assist.
- **Step 4: Keep Victim Calm:** Keep them still, lying flat, and warm with a coat or blanket.
- **Step 5: Provide Specific Care:** For bleeding apply direct pressure; for burns use cool running water; for choking give back blows/thrusts.

*This chatbot provides first-aid information only and is not a substitute for professional medical care.*
`;
}

/**
 * Ask Google Gemini API or Fallback AI Engine
 */
export async function askGeminiFirstAid(userPrompt) {
  const apiKey = getSavedApiKey();

  // If no user API key, return fallback immediately
  if (!apiKey) {
    // Artificial small delay for realistic assistant feel
    await new Promise(resolve => setTimeout(resolve, 600));
    return getFallbackResponse(userPrompt);
  }

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: `${SYSTEM_FIRST_AID_INSTRUCTION}\n\nUSER EMERGENCY QUESTION: ${userPrompt}` }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 600
        }
      })
    });

    if (!response.ok) {
      console.warn('Gemini API call failed, falling back to local medical engine.', response.statusText);
      return getFallbackResponse(userPrompt);
    }

    const data = await response.json();
    const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (candidateText) {
      return candidateText;
    } else {
      return getFallbackResponse(userPrompt);
    }
  } catch (err) {
    console.error('Error contacting Gemini API:', err);
    return getFallbackResponse(userPrompt);
  }
}
