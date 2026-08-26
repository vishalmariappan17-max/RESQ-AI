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
5. Before giving detailed advice, identify missing critical details. Ask up to 4 focused questions about the person's age, consciousness/breathing, injury location, timing, severity, and what caused it. Do not wait to give urgent safety steps when a dangerous symptom is mentioned.
6. Tailor the instructions to the user's answers. If the user has not answered your questions yet, provide safe immediate steps and clearly label the questions you need answered.
7. Keep explanations short, clear, and easy to read during a high-stress emergency panic situation.
8. End with a reminder: "This is basic first-aid advice only. Await professional medical responders."
`;

/**
 * Embedded Knowledge Base for Offline / Fallback Operations
 * Ensures 100% reliable emergency assistance even without internet or API Key!
 */
const EMERGENCY_FALLBACK_KNOWLEDGE = {
  burns: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** immediately if the burn is large, on the face/hands, or caused by chemicals/electricity.

**Immediate First-Aid Steps for Burns:**
- **Step 1: Cool the Burn:** Hold under cool running water for 10–20 minutes immediately.
- **Step 2: Remove Constrictions:** Gently remove rings, watches, or tight clothing near the burned area before swelling starts.
- **Step 3: Cover Cleanly:** Cover loosely with sterile gauze or clean plastic wrap. Do NOT wrap tightly.
- **Step 4: Protect:** Do NOT pop blisters. Do NOT apply ice, butter, oil, or toothpaste.

*This is basic first-aid advice only. Await professional medical responders.*
`,

  bleeding: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** immediately if blood is spurting, will not stop after 10 minutes of direct pressure, or victim feels faint.

**Immediate First-Aid Steps for Heavy Bleeding:**
- **Step 1: Apply Direct Pressure:** Place a clean cloth or sterile gauze directly over the wound and push down firmly.
- **Step 2: Maintain Continuous Pressure:** Do NOT lift the cloth to check. If blood soaks through, add another cloth on top.
- **Step 3: Elevate If Safe:** If no bone fracture is suspected, raise the injured limb above heart level.
- **Step 4: Keep Victim Warm:** Lay the person down flat and cover with a blanket to prevent medical shock.

*This is basic first-aid advice only. Await professional medical responders.*
`,

  choking: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** immediately if the person cannot breathe, talk, or cough, or turns blue.

**Immediate First-Aid Steps for Choking (Adult/Child):**
- **Step 1: 5 Back Blows:** Stand behind victim, lean them forward, and deliver 5 firm blows between shoulder blades with heel of your hand.
- **Step 2: 5 Abdominal Thrusts (Heimlich):** Wrap arms around waist, make a fist above navel, cover with other hand, and pull sharply inward and upward 5 times.
- **Step 3: Alternate:** Repeat 5 back blows and 5 abdominal thrusts until airway is cleared or help arrives.
- **If Unconscious:** Lower person gently to the floor and begin CPR immediately.

*This is basic first-aid advice only. Await professional medical responders.*
`,

  fracture: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** if bone is piercing skin, limb is deformed, or head/neck/spine injury is suspected.

**Immediate First-Aid Steps for Suspected Fracture:**
- **Step 1: Immobilize Area:** Do NOT move the injured limb. Keep it in the exact position found.
- **Step 2: Control Bleeding:** If skin is broken, apply gentle clean pressure around the wound.
- **Step 3: Apply Ice Pack:** Wrap ice in a towel and place gently near injury for 15 minutes to reduce swelling.
- **Step 4: Support Limb:** Support bone with soft padding or rolled towels until medical responders arrive.

*This is basic first-aid advice only. Await professional medical responders.*
`,

  electric: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** IMMEDIATELY for any electrical shock.

**Immediate First-Aid Steps for Electric Shock:**
- **Step 1: Do NOT Touch Victim Directly:** Ensure power source is TURNED OFF at breaker before touching victim.
- **Step 2: Separate Safely:** Use a dry wooden broomstick or non-conductive object to push victim away from wire if power cannot be cut.
- **Step 3: Check Breathing:** If victim is unresponsive and not breathing, start CPR immediately.
- **Step 4: Treat Burns:** Cover electrical entry/exit burn wounds with clean dry cloth.

*This is basic first-aid advice only. Await professional medical responders.*
`,

  snake: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** IMMEDIATELY. All snake bites must be treated as medical emergencies.

**Immediate First-Aid Steps for Snake Bite:**
- **Step 1: Keep Calm & Still:** Restrict movement to prevent venom spreading through blood stream.
- **Step 2: Position Below Heart:** Keep the bitten limb lower than heart level.
- **Step 3: Remove Constricting Items:** Remove rings, shoes, or tight clothes before swelling occurs.
- **Step 4: Clean & Cover:** Gently wash wound with water and cover loosely with dry cloth.
- **DO NOT:** Do NOT cut wound, do NOT suck venom, do NOT apply ice or tight tourniquets.

*This is basic first-aid advice only. Await professional medical responders.*
`,

  poisoning: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** or Poison Control IMMEDIATELY.

**Immediate First-Aid Steps for Poisoning:**
- **Step 1: Identify Substance:** Try to identify the container, chemical, or substance swallowed or inhaled.
- **Step 2: Swallowing:** Do NOT induce vomiting unless instructed by medical team. Rinse mouth with water if conscious.
- **Step 3: Inhaled Gas/Smoke:** Move victim into fresh outdoor air immediately.
- **Step 4: Chemical on Skin/Eyes:** Flush affected skin or eyes with clean running water for 15 minutes.

*This is basic first-aid advice only. Await professional medical responders.*
`,

  cpr: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** IMMEDIATELY before starting CPR. Request an AED (Defibrillator) if available.

**Immediate Hands-Only CPR Steps:**
- **Step 1: Check Responsiveness:** Tap shoulders firmly and ask loudly "Are you okay?". Check for chest movement.
- **Step 2: Position Hands:** Place heel of one hand in center of chest. Interlock fingers of second hand on top.
- **Step 3: Push Hard & Fast:** Push down at least 2 inches (5 cm) at a rate of 100 to 120 compressions per minute (beat of "Staying Alive").
- **Step 4: Continue Compressions:** Keep pushing continuously until emergency paramedics take over or AED arrives.

*This is basic first-aid advice only. Await professional medical responders.*
`,

  heart: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** IMMEDIATELY. Chest pain can indicate a cardiac emergency.

**Immediate First-Aid Steps for Suspected Heart Attack:**
- **Step 1: Rest in Comfortable Position:** Help person sit down in a semi-upright position (knees bent, back supported).
- **Step 2: Loosen Clothing:** Unbutton tight collar, belt, or waist clothes.
- **Step 3: Administer Aspirin:** If not allergic and prescribed by doctor, assist them in chewing 1 adult Aspirin (300mg).
- **Step 4: Monitor Breathing:** Be ready to start CPR if person becomes unresponsive and stops breathing.

*This is basic first-aid advice only. Await professional medical responders.*
`,

  stroke: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** IMMEDIATELY. Note time symptoms started.

**Immediate First-Aid Steps for Suspected Stroke (Use FAST Test):**
- **Step 1: Face Drooping:** Ask person to smile. Does one side of face droop?
- **Step 2: Arm Weakness:** Ask person to raise both arms. Does one arm drift downward?
- **Step 3: Speech Difficulty:** Ask person to repeat a simple sentence. Is speech slurred or strange?
- **Step 4: Time to Call:** Call 108 / 911 immediately if any sign is present. Keep victim calm and sitting comfortably.

*This is basic first-aid advice only. Await professional medical responders.*
`,

  seizure: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** if seizure lasts longer than 5 minutes, repeats, or occurs in water.

**Immediate First-Aid Steps for Seizures / Fits:**
- **Step 1: Protect Head:** Gently cushion person's head with a folded jacket or towel.
- **Step 2: Clear Nearby Hazards:** Move sharp or hard objects away from victim.
- **Step 3: Turn on Side:** Gently roll person onto their side (recovery position) to clear airway.
- **DO NOT:** Do NOT restrain movements. Do NOT put any object in their mouth.

*This is basic first-aid advice only. Await professional medical responders.*
`,

  allergic: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** IMMEDIATELY for severe allergic reactions (Anaphylaxis).

**Immediate First-Aid Steps for Anaphylaxis:**
- **Step 1: Use EpiPen:** If victim carries an Epinephrine Auto-Injector (EpiPen), assist them in injecting into outer thigh.
- **Step 2: Lay Flat:** Lay person flat on back. If breathing is difficult, allow them to sit up slightly.
- **Step 3: Remove Allergen:** Remove sting, food remnant, or allergen source if safe.
- **Step 4: Monitor:** Be ready to administer second EpiPen after 5-15 minutes if symptoms persist and paramedics haven't arrived.

*This is basic first-aid advice only. Await professional medical responders.*
`,

  drowning: `
🚨 **CALL EMERGENCY SERVICES (108 / 911)** IMMEDIATELY.

**Immediate First-Aid Steps for Drowning:**
- **Step 1: Remove from Water:** Pull victim out of water safely without putting yourself in danger.
- **Step 2: Check Responsiveness:** Check if victim is breathing and responsive.
- **Step 3: Start CPR:** If unresponsive and not breathing normally, begin rescue CPR compressions and rescue breaths.
- **Step 4: Keep Warm:** Remove wet clothes and cover victim with warm dry blankets to fight hypothermia.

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
  let response;

  const ageMatch = text.match(/(\d{1,3})\s*(?:years?|yrs?)\s*old/);
  const locationMatch = text.match(/(?:in|on|from|at)\s+(?:the\s+)?([a-z ]{2,30}?)(?:\s+bleed|\s+bleeding|[.,]|$)/i);
  const hasFollowUpDetails = ageMatch || /conscious|breathing normally|breathing okay/i.test(text);

  if (hasFollowUpDetails && /bleed|blood|wound|cut/.test(text)) {
    const age = ageMatch ? ageMatch[1] : 'the person';
    const location = locationMatch ? locationMatch[1].trim() : 'injured area';
    return `
🚨 **If the bleeding is heavy, spurting, or the person feels faint, call 108 / 911 immediately.**

**Assessment:** You described a ${age}-year-old conscious person with bleeding from the ${location}. Keep monitoring them while you continue care.

**Next actions:**
- Keep firm pressure on the wound without lifting the cloth to check it.
- Add another clean cloth on top if blood soaks through; do not remove the first one.
- Keep the person warm and still. Do not move the leg if there may be a fracture or severe pain.
- Call 108 / 911 now if bleeding is spurting, the wound is deep or gaping, pressure does not control it within 10 minutes, or the person becomes pale, weak, confused, or short of breath.

**To guide you further, tell me:** How long has it been bleeding, is the blood flowing slowly or spurting, and was it caused by a cut, fall, bite, or another injury?

*This is basic first-aid advice only. Await professional medical responders.*
`;
  }

  if (text.includes('burn')) response = EMERGENCY_FALLBACK_KNOWLEDGE.burns;
  else if (text.includes('bleed') || text.includes('blood') || text.includes('cut') || text.includes('wound')) response = EMERGENCY_FALLBACK_KNOWLEDGE.bleeding;
  else if (text.includes('chok') || text.includes('swallow') || text.includes('airway')) response = EMERGENCY_FALLBACK_KNOWLEDGE.choking;
  else if (text.includes('fractur') || text.includes('bone') || text.includes('break') || text.includes('sprain')) response = EMERGENCY_FALLBACK_KNOWLEDGE.fracture;
  else if (text.includes('electric') || text.includes('shock') || text.includes('current')) response = EMERGENCY_FALLBACK_KNOWLEDGE.electric;
  else if (text.includes('snake') || text.includes('bite') || text.includes('venom')) response = EMERGENCY_FALLBACK_KNOWLEDGE.snake;
  else if (text.includes('poison') || text.includes('chemical') || text.includes('toxic') || text.includes('acid')) response = EMERGENCY_FALLBACK_KNOWLEDGE.poisoning;
  else if (text.includes('cpr') || text.includes('unconscious') || text.includes('cardiac arrest') || text.includes('resuscitation')) response = EMERGENCY_FALLBACK_KNOWLEDGE.cpr;
  else if (text.includes('heart') || text.includes('chest pain') || text.includes('cardiac')) response = EMERGENCY_FALLBACK_KNOWLEDGE.heart;
  else if (text.includes('stroke') || text.includes('paralysis') || text.includes('fast')) response = EMERGENCY_FALLBACK_KNOWLEDGE.stroke;
  else if (text.includes('seizure') || text.includes('fit') || text.includes('epilepsy') || text.includes('convulsion')) response = EMERGENCY_FALLBACK_KNOWLEDGE.seizure;
  else if (text.includes('allerg') || text.includes('anaphylax') || text.includes('epipen') || text.includes('sting')) response = EMERGENCY_FALLBACK_KNOWLEDGE.allergic;
  else if (text.includes('drown') || text.includes('water')) response = EMERGENCY_FALLBACK_KNOWLEDGE.drowning;

  // General Emergency Response
  if (!response) response = `
🚨 **If this is a life-threatening medical emergency, call 108 / 911 immediately.**

**General Emergency First-Aid Guidelines:**
- **Step 1: Ensure Scene Safety:** Make sure the environment is safe for you and the victim before approaching.
- **Step 2: Check Responsiveness:** Tap victim gently and check if they are breathing normally.
- **Step 3: Call Emergency Services:** Dial **108 / 911** or delegate someone nearby to call while you assist.
- **Step 4: Keep Victim Calm:** Keep them still, lying flat, and warm with a coat or blanket.
- **Step 5: Provide Specific Care:** For bleeding apply direct pressure; for burns use cool running water; for choking give back blows/thrusts; for unconsciousness start CPR.

*This chatbot provides first-aid information only and is not a substitute for professional medical care.*
`;

  return `${response}

**Please tell me:**
- How old is the person, and are they conscious and breathing normally?
- What exactly happened, where is the injury, and when did it start?
- How severe is it (pain, bleeding, swelling, or trouble breathing)?
- What first aid has already been tried?
`;
}

/**
 * Ask Google Gemini API or Fallback AI Engine
 */
export async function askGeminiFirstAid(userPrompt, conversationContext = '') {
  const apiKey = getSavedApiKey();
  const fullPrompt = conversationContext
    ? `RECENT CONVERSATION:\n${conversationContext}\n\nLATEST USER MESSAGE:\n${userPrompt}`
    : userPrompt;

  // If no user API key, return fallback immediately
  if (!apiKey) {
    // Artificial small delay for realistic assistant feel
    await new Promise(resolve => setTimeout(resolve, 500));
    return getFallbackResponse(fullPrompt);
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
              { text: `${SYSTEM_FIRST_AID_INSTRUCTION}\n\n${fullPrompt}` }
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
      const errorBody = await response.text();
      console.warn(`Gemini API returned status ${response.status}: ${errorBody}`);
      return getFallbackResponse(fullPrompt);
    }

    const data = await response.json();
    const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (candidateText) {
      return candidateText;
    } else {
      return getFallbackResponse(fullPrompt);
    }
  } catch (err) {
    console.error('Error contacting Gemini API:', err);
    return getFallbackResponse(fullPrompt);
  }
}
