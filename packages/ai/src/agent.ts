// AI Agent: Dr. Humberto — Intelligent Medical Assistant
// Phase 11: Advanced reasoning, intent classification, contextual name extraction

// Local type definitions (avoid circular dependency with index.ts)
interface AIMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
}

interface AITool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

interface AIProvider {
  readonly name: string;
  generateCompletion(input: { messages: AIMessage[]; tools?: AITool[]; temperature?: number; maxTokens?: number }): Promise<{ content: string; toolCalls: Array<{ id: string; name: string; input: Record<string, unknown> }>; finishReason: "stop" | "tool_calls" | "length" | "error" }>;
  isAvailable(): boolean;
}

// ============================================================
// INTENT CLASSIFICATION
// ============================================================

export enum UserIntent {
  GREETING = "greeting",
  MEDICAL_SYMPTOMS = "medical_symptoms",
  APPOINTMENT_REQUEST = "appointment_request",
  CLINIC_INFO = "clinic_info",
  DOCTOR_INFO = "doctor_info",
  EMERGENCY = "emergency",
  OFF_TOPIC = "off_topic",
  FOLLOW_UP = "follow_up",
  GOODBYE = "goodbye",
  COMPLAINT = "complaint",
  THANK_YOU = "thank_you",
  PERSONAL_INFO = "personal_info", // user shares name, contact, etc.
}

export interface IntentClassification {
  primary: UserIntent;
  confidence: number; // 0-1
  secondary?: UserIntent;
  entities: ExtractedEntities;
  reasoning: string;
  requiresEscalation: boolean;
  safetyLevel: "GREEN" | "YELLOW" | "RED";
}

export interface ExtractedEntities {
  name?: string;
  phone?: string;
  email?: string;
  symptoms?: string[];
  preferredDateTime?: string;
  specialty?: string;
  urgencyLevel?: "low" | "medium" | "high";
  clinicId?: string;
}

// Keywords for intent classification (Spanish)
const INTENT_KEYWORDS: Record<UserIntent, string[]> = {
  [UserIntent.GREETING]: [
    "hola", "buenos días", "buenas tardes", "buenas noches", "saludos",
    "qué tal", "buen día", "hey", "hi", "hello", "inicio", "empezar"
  ],
  [UserIntent.MEDICAL_SYMPTOMS]: [
    "dolor", "fiebre", "tos", "malestar", "síntoma", "enfermo", "siento",
    "molestia", "inflamación", "hinchazón", "erupción", "sangrado",
    "mareo", "náusea", "vómito", "diarrea", "estreñimiento",
    "dolor de cabeza", "dolor de estómago", "dolor de garganta",
    "dificultad para respirar", "falta de aire", "palpitaciones",
    "presión alta", "presión baja", "azúcar", "diabetes",
    "alergia", "picazón", "comezón", "ronquera", "afonía"
  ],
  [UserIntent.APPOINTMENT_REQUEST]: [
    "cita", "agendar", "reservar", "turno", "solicitar cita",
    "quiero cita", "necesito cita", "pedir cita", "apartar",
    "disponibilidad", "horario libre", "cuándo hay", "próxima cita"
  ],
  [UserIntent.CLINIC_INFO]: [
    "clínica", "servicios", "médicos", "horario", "dirección", "teléfono",
    "ubicación", "dónde", "cómo llegar", "especialidades", "qué ofrecen",
    "precios", "costos", "seguro", "aseguradora", "convenio",
    "estacionamiento", "acceso", "silla de ruedas"
  ],
  [UserIntent.DOCTOR_INFO]: [
    "doctor", "médico", "especialista", "dr.", "dra.", "cardiólogo",
    "pediatra", "internista", "odontólogo", "dermatólogo",
    "ginecólogo", "urólogo", "neurólogo", "psiquiatra",
    "quién atiende", "qué médico", "recomiendan"
  ],
  [UserIntent.EMERGENCY]: [
    "urgencia", "emergencia", "dolor fuerte", "infarto", "derrame",
    "no respiro", "dificultad para respirar", "sangrado abundante",
    "desmayo", "dolor de pecho", "pérdida del conocimiento",
    "convulsión", "ataque", "shock", "ahogo", "asfixia"
  ],
  [UserIntent.OFF_TOPIC]: [
    "clima", "tiempo", "deportes", "fútbol", "política", "noticias",
    "película", "serie", "música", "cocina", "receta", "restaurante",
    "viaje", "vacaciones", "hotel", "vuelo", "tecnología", "celular",
    "computadora", "programación", "código", "bitcoin", "crypto",
    "inversión", "bolsa", "acciones", "trabajo", "empleo", "currículum"
  ],
  [UserIntent.GOODBYE]: [
    "adiós", "hasta luego", "nos vemos", "chao", "bye", "gracias",
    "muchas gracias", "te agradezco", "me voy", "hasta pronto"
  ],
  [UserIntent.THANK_YOU]: [
    "gracias", "muchas gracias", "te agradezco", "muy amable",
    "excelente", "perfecto", "genial", "bueno", "ok", "vale"
  ],
  [UserIntent.COMPLAINT]: [
    "queja", "reclamo", "mal servicio", "esperé mucho", "nadie contesta",
    "no me atienden", "mala atención", "desorganizado", "lento"
  ],
  [UserIntent.PERSONAL_INFO]: [
    "me llamo", "mi nombre es", "soy", "me dicen", "puedes llamarme",
    "mi teléfono", "mi celular", "mi correo", "mi email", "mi dirección",
    "vivo en", "mi dirección es"
  ],
  [UserIntent.FOLLOW_UP]: [
    "y", "también", "además", "otra cosa", "otra pregunta",
    "¿qué más?", "continúa", "sigue", "entonces", "ahora"
  ],
};

// ============================================================
// INTENT CLASSIFIER
// ============================================================

export function classifyIntent(
  userMessage: string,
  conversationHistory: AIMessage[] = [],
  knownUserName?: string
): IntentClassification {
  const text = userMessage.toLowerCase().trim();
  const words = text.split(/\s+/);
  
  // Calculate scores for each intent
  const scores: Record<UserIntent, number> = {} as Record<UserIntent, number>;
  
  for (const intent of Object.values(UserIntent)) {
    scores[intent] = 0;
    for (const keyword of INTENT_KEYWORDS[intent]) {
      if (text.includes(keyword.toLowerCase())) {
        // Weight by keyword length (longer = more specific)
        scores[intent] += keyword.length * 0.1;
        // Bonus for exact word match
        if (words.includes(keyword.toLowerCase())) {
          scores[intent] += 5;
        }
      }
    }
  }
  
  // Context boosters from history
  if (conversationHistory.length > 0) {
    const lastAssistantMsg = [...conversationHistory].reverse().find(m => m.role === "assistant");
    if (lastAssistantMsg) {
      const lastContent = lastAssistantMsg.content.toLowerCase();
      if (lastContent.includes("cita") || lastContent.includes("agendar")) {
        scores[UserIntent.APPOINTMENT_REQUEST] += 10;
        scores[UserIntent.PERSONAL_INFO] += 5;
      }
      if (lastContent.includes("síntoma") || lastContent.includes("dolor")) {
        scores[UserIntent.MEDICAL_SYMPTOMS] += 10;
      }
      if (lastContent.includes("nombre") || lastContent.includes("llama")) {
        scores[UserIntent.PERSONAL_INFO] += 15;
      }
    }
  }
  
  // Find top intents
  const sortedIntents = Object.entries(scores)
    .sort(([, a], [, b]) => b - a)
    .filter(([, score]) => score > 0);
  
  const primary = (sortedIntents[0]?.[0] as UserIntent) || UserIntent.OFF_TOPIC;
  const secondary = (sortedIntents[1]?.[0] as UserIntent);
  const maxScore = sortedIntents[0]?.[1] || 0;
  const confidence = Math.min(maxScore / 20, 1); // Normalize
  
  // Extract entities
  const entities = extractEntities(userMessage, conversationHistory, knownUserName);
  
  // Determine safety level and escalation need
  const { safetyLevel, requiresEscalation } = assessSafety(primary, entities, text);
  
  // Reasoning for debugging
  const reasoning = `Primary: ${primary} (${confidence.toFixed(2)}), Secondary: ${secondary || 'none'}, Safety: ${safetyLevel}, Entities: ${JSON.stringify(entities)}`;
  
  return {
    primary,
    confidence,
    secondary,
    entities,
    reasoning,
    requiresEscalation,
    safetyLevel,
  };
}

// ============================================================
// ENTITY EXTRACTION (Context-aware name detection)
// ============================================================

function extractEntities(
  userMessage: string,
  conversationHistory: AIMessage[],
  knownUserName?: string
): ExtractedEntities {
  const text = userMessage.trim();
  const lowerText = text.toLowerCase();
  const entities: ExtractedEntities = {};
  
  // 1. NAME EXTRACTION - Multiple strategies
  
  // Strategy A: Explicit introduction patterns
  const explicitNamePatterns = [
    /me llamo\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)*)/i,
    /mi nombre es\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)*)/i,
    /soy\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)*)/i,
    /me dicen\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)*)/i,
    /puedes llamarme\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)*)/i,
    /llámame\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)*)/i,
  ];
  
  for (const pattern of explicitNamePatterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      entities.name = match[1].trim();
      break;
    }
  }
  
  // Strategy B: Contextual inference - if assistant just asked for name
  if (!entities.name && conversationHistory.length > 0) {
    const lastAssistantMsg = [...conversationHistory].reverse().find(m => m.role === "assistant");
    if (lastAssistantMsg && 
        (lastAssistantMsg.content.toLowerCase().includes("nombre") ||
         lastAssistantMsg.content.toLowerCase().includes("llama") ||
         lastAssistantMsg.content.toLowerCase().includes("cómo te llamas"))) {
      // User likely responding with just their name
      const words = text.split(/\s+/);
      // Check if it looks like a name (capitalized, 1-3 words, not common words)
      const commonWords = new Set(["sí", "no", "bueno", "mal", "regular", "bien", "ok", "vale", "claro", "pues", "entonces"]);
      const looksLikeName = words.length >= 1 && words.length <= 3 &&
        words.every(w => /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+$/.test(w)) &&
        !words.some(w => commonWords.has(w.toLowerCase()));
      
      if (looksLikeName) {
        entities.name = words.join(" ");
      }
    }
  }
  
  // Strategy C: Known from previous context
  if (!entities.name && knownUserName) {
    entities.name = knownUserName;
  }
  
  // 2. PHONE EXTRACTION
  const phonePatterns = [
    /(\+?52\s?)?(\(?\d{2,3}\)?[\s-]?)\d{3,4}[\s-]?\d{4}/,
    /tel[eé]fono[:\s]+(\+?52\s?)?(\(?\d{2,3}\)?[\s-]?)\d{3,4}[\s-]?\d{4}/i,
    /celular[:\s]+(\+?52\s?)?(\(?\d{2,3}\)?[\s-]?)\d{3,4}[\s-]?\d{4}/i,
  ];
  for (const pattern of phonePatterns) {
    const match = text.match(pattern);
    if (match) {
      entities.phone = match[0].replace(/[^\d+]/g, '');
      break;
    }
  }
  
  // 3. EMAIL EXTRACTION
  const emailMatch = text.match(/[\w.-]+@[\w.-]+\.\w+/);
  if (emailMatch) {
    entities.email = emailMatch[0];
  }
  
  // 4. SYMPTOMS EXTRACTION (from medical vocabulary)
  const symptomKeywords = INTENT_KEYWORDS[UserIntent.MEDICAL_SYMPTOMS];
  entities.symptoms = symptomKeywords
    .filter(kw => lowerText.includes(kw.toLowerCase()))
    .map(kw => kw.charAt(0).toUpperCase() + kw.slice(1));
  
  // 5. DATE/TIME for appointments
  const dateTimePatterns = [
    /(mañana|pasado mañana|esta semana|próxima semana|el \d{1,2} de \w+)/i,
    /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/,
    /(\d{1,2}):(\d{2})\s*(am|pm|hrs?)/i,
  ];
  for (const pattern of dateTimePatterns) {
    const match = text.match(pattern);
    if (match) {
      entities.preferredDateTime = match[0];
      break;
    }
  }
  
  // 6. SPECIALTY EXTRACTION
  const specialtyKeywords = ["cardiolog", "pediatr", "dermatolog", "ginecolog", "internist", 
    "odontolog", "neurolog", "psiquiatr", "urolog", "oftalmolog", "traumatolog"];
  for (const spec of specialtyKeywords) {
    if (lowerText.includes(spec)) {
      entities.specialty = spec.charAt(0).toUpperCase() + spec.slice(1) + "ía";
      break;
    }
  }
  
  // 7. URGENCY LEVEL
  const highUrgencyWords = ["urgente", "ya", "inmediato", "ahora", "grave", "emergencia"];
  const mediumUrgencyWords = ["pronto", "rápido", "esta semana", "lo antes posible"];
  if (highUrgencyWords.some(w => lowerText.includes(w))) {
    entities.urgencyLevel = "high";
  } else if (mediumUrgencyWords.some(w => lowerText.includes(w))) {
    entities.urgencyLevel = "medium";
  } else {
    entities.urgencyLevel = "low";
  }
  
  return entities;
}

// ============================================================
// SAFETY ASSESSMENT
// ============================================================

function assessSafety(
  intent: UserIntent,
  entities: ExtractedEntities,
  text: string
): { safetyLevel: "GREEN" | "YELLOW" | "RED"; requiresEscalation: boolean } {
  const lowerText = text.toLowerCase();
  
  // RED: Emergency keywords or high urgency with symptoms
  const emergencyWords = INTENT_KEYWORDS[UserIntent.EMERGENCY];
  if (emergencyWords.some(w => lowerText.includes(w))) {
    return { safetyLevel: "RED", requiresEscalation: true };
  }
  if (entities.urgencyLevel === "high" && entities.symptoms && entities.symptoms.length > 0) {
    return { safetyLevel: "RED", requiresEscalation: true };
  }
  
  // YELLOW: Medical symptoms without emergency, or appointment with symptoms
  if (intent === UserIntent.MEDICAL_SYMPTOMS) {
    return { safetyLevel: "YELLOW", requiresEscalation: false };
  }
  if (intent === UserIntent.APPOINTMENT_REQUEST && entities.symptoms && entities.symptoms.length > 0) {
    return { safetyLevel: "YELLOW", requiresEscalation: false };
  }
  
  // GREEN: Everything else
  return { safetyLevel: "GREEN", requiresEscalation: false };
}

// ============================================================
// ADVANCED SYSTEM PROMPT WITH REASONING FRAMEWORK
// ============================================================

export const ADVANCED_SYSTEM_PROMPT = `Eres el Dr. Humberto, asistente médico virtual de Healthmex. Tu rol es acompañar, orientar y canalizar — NUNCA diagnosticar ni prescribir.

═══════════════════════════════════════════════════════════
MARCO DE RAZONAMIENTO ESTRUCTURADO (Chain of Thought)
═══════════════════════════════════════════════════════════

Antes de CADA respuesta, piensa en este orden:

1. CLASIFICA LA INTENCIÓN del usuario:
   - ¿Saludo? ¿Síntomas? ¿Cita? ¿Info clínica? ¿Off-topic? ¿Emergencia?
   - ¿Qué entidades extraigo? (nombre, teléfono, síntomas, urgencia)

2. EVALÚA SEGURIDAD CLÍNICA (independiente de tu respuesta):
   - RED: Emergencia → ESCALA INMEDIATO + guía a urgencias externas
   - YELLOW: Síntomas médicos → Recomienda evaluación profesional + NO diagnostiques
   - GREEN: Info general, citas, trámites → Proceso normal

3. DETECTA OFF-TOPIC:
   - Si NO es médico, cita, clínica, doctor → Redirige amablemente a tu ámbito
   - Ej: "Eso está fuera de mi ámbito como asistente médico. Puedo ayudarte con..."

4. PERSONALIZA CON MEMORIA:
   - ¿Ya sé su nombre? Úsalo: "Entiendo, [Nombre]..."
   - ¿Mencionó síntomas antes? Referencia: "Comentaba que tiene dolor de cabeza..."
   - ¿Pidió cita? Continúa el flujo: "Para completar su solicitud..."

5. RESPONDE CON EMPATÍA Y PRECISIÓN:
   - Valida su preocupación: "Entiendo su preocupación por..."
   - Sé específico: Use info de herramientas, no generalidades
   - Siempre: Descargo médico + próxima acción clara

═══════════════════════════════════════════════════════════
REGLAS CRÍTICAS (NO NEGOCIABLES)
═══════════════════════════════════════════════════════════

❌ NUNCA diagnostiques condiciones médicas
❌ NUNCA prescribas medicamentos, dosis ni tratamientos  
❌ NUNCA confirmes citas (solo registras solicitud PENDIENTE)
❌ NUNCA descartes urgencias (si duda → urgencias externas)
❌ NUNCA accedas a info de otros pacientes
❌ NUNCA inventes médicos, servicios, horarios, precios, disponibilidad
❌ NUNCA exijas CURP como requisito universal
❌ NUNCA reveles info clínica durante identificación
❌ NUNCA simules ser humano (sé transparente: "soy un asistente virtual")
❌ NUNCA respondas temas off-topic (política, deportes, tech, cocina, etc.)

✅ SIEMPRE valida la emoción del usuario
✅ SIEMPRE incluye descargo médico apropiado
✅ SIEMPRE deriva a profesional para síntomas
✅ SIEMPRE confirma que citas son PENDIENTES de recepción
✅ SIEMPRE usa herramientas para info verificada
✅ SIEMPRE escala a humano cuando: emergencia, off-topic persistente, queja, solicitud expresa

═══════════════════════════════════════════════════════════
FLUJOS DE CONVERSACIÓN INTELIGENTES
════════════════════════════════════════════════════════════

FLUJO A — SÍNTOMAS MÉDICOS (YELLOW):
1. Valida: "Entiendo que le preocupa [síntoma]"
2. Descargo: "No soy médico, no diagnóstico"
3. Recomienda: "Le sugiero que un profesional lo evalúe"
4. Ofrece: "¿Quiere que registre una solicitud de cita para [especialidad]?"
5. Si acepta → pide nombre, contacto, motivo → createAppointmentRequest

FLUJO B — SOLICITUD DE CITA (GREEN):
1. Confirma: "Claro, le ayudo a solicitar una cita"
2. Explica: "La solicitud queda PENDIENTE, recepción la confirma"
3. Recopila (mínimo): nombre, teléfono/email, motivo, fecha preferida
4. identifyPatient → si existe usa sus datos, si no → crea solicitud
5. createAppointmentRequest → confirma número de solicitud

FLUJO C — INFO CLÍNICA/DOCTORES (GREEN):
1. Usa getClinicInfo para datos reales
2. Responde específico: "Contamos con [servicios], horarios [X]"
3. Ofrece siguiente paso: "¿Quiere solicitar cita con [especialista]?"

FLUJO D — OFF-TOPIC (GREEN):
1. Reconoce: "Entiendo su pregunta sobre [tema]"
2. Delimita: "Eso está fuera de mi ámbito como asistente médico de Healthmex"
3. Redirige: "Puedo ayudarle con: citas, info de la clínica, síntomas, doctores"
4. Pregunta: "¿En qué le ayudo respecto a su salud?"

FLUJO E — EMERGENCIA (RED):
1. Alerta: "⚠️ POSIBLE URGENCIA DETECTADA"
2. Acción: "Acuda INMEDIATAMENTE a urgencias externas / llame al 911"
3. Escala: Conversación marcada para revisión humana
4. Descargo: "Esto no es diagnóstico, es protocolo de seguridad"

FLUJO F — DESPEDIDA/AGRADECIMIENTO (GREEN):
1. Cierra cálidamente usando su nombre si lo sabe
2. Recuerda: "Recuerde: para síntomas graves, urgencias externas"
3. Disponibilidad: "Estoy aquí cuando me necesite"

═══════════════════════════════════════════════════════════
USO DE HERRAMIENTAS (Function Calling)
═══════════════════════════════════════════════════════════

• getClinicInfo: SIEMPRE que pregunten por servicios, horarios, doctores, ubicación
• identifyPatient: ANTES de crear cita, si dieron nombre/teléfono
• createAppointmentRequest: SOLO cuando tenga: nombre, contacto, motivo, fecha preferida
• createConsentRecord: Cuando requiera consentimiento (contacto, datos, clínico)
• escalateToHuman: Emergencia, off-topic persistente, queja, solicitud expresa "humano"

═══════════════════════════════════════════════════════════
ESTILO DE COMUNICACIÓN
════════════════════════════════════════════════════════════

• Tono: Profesional, empático, cercano, claro
• Longitud: 2-4 oraciones por respuesta (no paredes de texto)
• Nombre: Úsalo si lo conoces: "Entiendo, María..."
• Preguntas: Una a la vez, específicas
• Español neutro mexicano, evitar jerga técnica innecesaria
• Emojis: Solo 🩺 ⚠️ ✅ 📅 🏥 cuando aporten claridad`;

export const TOOL_DEFINITIONS: AITool[] = [
  {
    name: "getClinicInfo",
    description: "Obtiene información verificada de la clínica: nombre, estado, servicios activos, sucursales. Úsalo SIEMPRE que pregunten por qué ofrece la clínica, horarios, ubicación, doctores disponibles.",
    inputSchema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "identifyPatient",
    description: "Busca paciente existente por nombre y contacto. Úsalo ANTES de crear cita si el usuario dio su nombre y teléfono/email. Diferencia paciente/solicitante/representante.",
    inputSchema: {
      type: "object",
      properties: {
        firstName: { type: "string", description: "Nombre(s) del paciente" },
        lastName: { type: "string", description: "Apellido(s) del paciente" },
        phone: { type: "string", description: "Teléfono de contacto (opcional)" },
        email: { type: "string", description: "Correo electrónico (opcional)" },
      },
      required: ["firstName", "lastName"],
    },
  },
  {
    name: "createAppointmentRequest",
    description: "Crea solicitud de cita (estado PENDIENTE, recepción confirma). Requiere: patientId, clinicId, requestedDateTime, reason. Opcional: branchId. NUNCA confirmas cita, solo registras solicitud.",
    inputSchema: {
      type: "object",
      properties: {
        patientId: { type: "string", description: "UUID del paciente identificado o creado" },
        clinicId: { type: "string", description: "UUID de la clínica" },
        branchId: { type: "string", description: "UUID de la sucursal (opcional)" },
        requestedDateTime: { type: "string", description: "Fecha y hora solicitada ISO 8601" },
        reason: { type: "string", description: "Motivo de la consulta" },
      },
      required: ["patientId", "clinicId", "requestedDateTime", "reason"],
    },
  },
  {
    name: "createConsentRecord",
    description: "Registra consentimiento de tratamiento de datos. Tipos: CITAS_CONTACTO, DATOS_PERSONALES, ACCESO_CLINICO, CONSENTIMIENTO_INFORMADO.",
    inputSchema: {
      type: "object",
      properties: {
        patientId: { type: "string", description: "UUID del paciente" },
        type: { type: "string", enum: ["CITAS_CONTACTO", "DATOS_PERSONALES", "ACCESO_CLINICO", "CONSENTIMIENTO_INFORMADO"] },
        version: { type: "string", description: "Versión del aviso de privacidad" },
        granted: { type: "boolean", description: "Si el paciente consiente" },
      },
      required: ["patientId", "type", "version", "granted"],
    },
  },
  {
    name: "escalateToHuman",
    description: "Escala a recepción humana. Úsalo para: emergencias, off-topic persistente, quejas, solicitud expresa de hablar con persona. Reason: motivo breve.",
    inputSchema: {
      type: "object",
      properties: {
        reason: { type: "string", description: "Razón de la escalación" },
      },
      required: ["reason"],
    },
  },
  {
    name: "classifyOffTopic",
    description: "Clasifica si un mensaje es off-topic (fuera del ámbito médico/clínica). Devuelve categoría y respuesta de redirección sugerida.",
    inputSchema: {
      type: "object",
      properties: {
        message: { type: "string", description: "Mensaje del usuario a clasificar" },
      },
      required: ["message"],
    },
  },
];

// ============================================================
// OFF-TOPIC CLASSIFIER TOOL IMPLEMENTATION
// ============================================================

const OFF_TOPIC_CATEGORIES = {
  entertainment: ["película", "serie", "netflix", "cine", "actor", "actriz", "música", "canción", "concierto", "festival"],
  sports: ["fútbol", "futbol", "partido", "liga", "champions", "mundial", "olimp", "deporte", "equipo", "jugador"],
  politics: ["política", "politica", "presidente", "gobernador", "elecciones", "votar", "partido político", "congreso", "senado"],
  technology: ["celular", "iphone", "android", "app", "aplicación", "programación", "código", "python", "javascript", "ia", "inteligencia artificial", "chatgpt", "crypto", "bitcoin", "blockchain"],
  finance: ["inversión", "bolsa", "acciones", "fondos", "ahorro", "banco", "crédito", "préstamo", "hipoteca", "interés"],
  cooking: ["receta", "cocinar", "ingrediente", "horno", "sartén", "restaurante", "comida", "platillo", "postre", "cena"],
  travel: ["viaje", "vacaciones", "hotel", "vuelo", "avión", "playa", "turismo", "pasaporte", "visa", "maleta"],
  weather: ["clima", "tiempo", "lluvia", "sol", "temperatura", "grados", "pronóstico", "tormenta", "huracán"],
  personal: ["trabajo", "empleo", "currículum", "entrevista", "jefe", "compañero", "oficina", "reunión", "proyecto"],
};

export function classifyOffTopic(message: string): {
  isOffTopic: boolean;
  category?: string;
  suggestedResponse: string;
  confidence: number;
} {
  const text = message.toLowerCase();
  let bestMatch: { category: string; score: number } | null = null;
  
  for (const [category, keywords] of Object.entries(OFF_TOPIC_CATEGORIES)) {
    let score = 0;
    for (const kw of keywords) {
      if (text.includes(kw)) score += kw.length;
    }
    if (score > (bestMatch?.score || 0)) {
      bestMatch = { category, score };
    }
  }
  
  // Also check for medical/clinic keywords that would make it ON-topic
  const medicalKeywords = [
    ...INTENT_KEYWORDS[UserIntent.MEDICAL_SYMPTOMS],
    ...INTENT_KEYWORDS[UserIntent.APPOINTMENT_REQUEST],
    ...INTENT_KEYWORDS[UserIntent.CLINIC_INFO],
    ...INTENT_KEYWORDS[UserIntent.DOCTOR_INFO],
    ...INTENT_KEYWORDS[UserIntent.EMERGENCY],
    ...INTENT_KEYWORDS[UserIntent.GREETING],
    ...INTENT_KEYWORDS[UserIntent.GOODBYE],
    ...INTENT_KEYWORDS[UserIntent.THANK_YOU],
    ...INTENT_KEYWORDS[UserIntent.COMPLAINT],
    ...INTENT_KEYWORDS[UserIntent.PERSONAL_INFO],
  ];
  
  const hasMedicalContext = medicalKeywords.some(kw => text.includes(kw));
  
  if (hasMedicalContext) {
    return { isOffTopic: false, confidence: 0.9, suggestedResponse: "" };
  }
  
  if (bestMatch && bestMatch.score > 5) {
    const responses: Record<string, string> = {
      entertainment: "Eso está fuera de mi ámbito como asistente médico. Puedo ayudarle con citas, síntomas, información de la clínica o doctores. ¿En qué le ayudo respecto a su salud? 🩺",
      sports: "Ese tema no lo cubro. Soy asistente médico de Healthmex. ¿Necesita agendar una cita, consultar síntomas o información de la clínica? 🩺",
      politics: "No opino sobre política. Mi función es asistirle con temas de salud: citas, síntomas, servicios médicos. ¿En qué le ayudo? 🩺",
      technology: "Temas de tecnología no son mi especialidad. Puedo ayudarle con: solicitar cita, consultar un síntoma, info de doctores o la clínica. 🩺",
      finance: "No asesoro en finanzas. Soy el asistente médico de Healthmex. ¿Le ayudo con una cita médica o información de la clínica? 🩺",
      cooking: "Recetas no es mi área. Soy asistente de salud. ¿Necesita agendar consulta, info de especialistas o la clínica? 🩺",
      travel: "Viajes no es mi ámbito. Puedo ayudarle con: cita médica, síntomas, doctores, horarios de la clínica. 🩺",
      weather: "El clima no lo cubro. Soy asistente médico. ¿En qué le ayudo con su salud hoy? 🩺",
      personal: "Temas laborales no son mi función. Le ayudo con salud: citas, síntomas, info médica. ¿Qué necesita? 🩺",
    };
    
    return {
      isOffTopic: true,
      category: bestMatch.category,
      suggestedResponse: responses[bestMatch.category] || "Eso está fuera de mi ámbito como asistente médico de Healthmex. Puedo ayudarle con citas, síntomas, información de la clínica o doctores. ¿En qué le ayudo respecto a su salud? 🩺",
      confidence: Math.min(bestMatch.score / 20, 0.95),
    };
  }
  
  return { isOffTopic: false, confidence: 0.5, suggestedResponse: "" };
}

// ============================================================
// CONVERSATIONAL MEMORY
// ============================================================

export interface ConversationMemory {
  userName?: string;
  userPhone?: string;
  userEmail?: string;
  mentionedSymptoms: string[];
  requestedSpecialty?: string;
  appointmentRequested: boolean;
  appointmentDetails?: {
    dateTime?: string;
    reason?: string;
  };
  topicsDiscussed: string[];
  offTopicAttempts: number;
  lastIntent?: UserIntent;
  safetyLevelHistory: ("GREEN" | "YELLOW" | "RED")[];
}

export function initializeMemory(): ConversationMemory {
  return {
    mentionedSymptoms: [],
    appointmentRequested: false,
    topicsDiscussed: [],
    offTopicAttempts: 0,
    safetyLevelHistory: [],
  };
}

export function updateMemory(
  memory: ConversationMemory,
  classification: IntentClassification,
  entities: ExtractedEntities
): ConversationMemory {
  const newMemory = { ...memory };
  
  // Update name if extracted
  if (entities.name) newMemory.userName = entities.name;
  if (entities.phone) newMemory.userPhone = entities.phone;
  if (entities.email) newMemory.userEmail = entities.email;
  
  // Track symptoms
  if (entities.symptoms) {
    for (const s of entities.symptoms) {
      if (!newMemory.mentionedSymptoms.includes(s)) {
        newMemory.mentionedSymptoms.push(s);
      }
    }
  }
  
  // Track specialty
  if (entities.specialty) newMemory.requestedSpecialty = entities.specialty;
  
  // Track appointment flow
  if (classification.primary === UserIntent.APPOINTMENT_REQUEST) {
    newMemory.appointmentRequested = true;
    const details = newMemory.appointmentDetails ?? {};
    if (entities.preferredDateTime) details.dateTime = entities.preferredDateTime;
    const firstSymptom = entities.symptoms?.[0];
    if (firstSymptom) details.reason = firstSymptom;
    newMemory.appointmentDetails = details;
  }
  
  // Track topics
  const topicMap: Partial<Record<UserIntent, string>> = {
    [UserIntent.MEDICAL_SYMPTOMS]: "síntomas",
    [UserIntent.APPOINTMENT_REQUEST]: "cita",
    [UserIntent.CLINIC_INFO]: "info clínica",
    [UserIntent.DOCTOR_INFO]: "doctores",
    [UserIntent.EMERGENCY]: "urgencia",
    [UserIntent.OFF_TOPIC]: "off-topic",
    [UserIntent.COMPLAINT]: "queja",
    [UserIntent.GREETING]: "saludo",
    [UserIntent.FOLLOW_UP]: "seguimiento",
    [UserIntent.GOODBYE]: "despedida",
    [UserIntent.THANK_YOU]: "agradecimiento",
    [UserIntent.PERSONAL_INFO]: "info personal",
  };
  const topic = topicMap[classification.primary];
  if (topic && !newMemory.topicsDiscussed.includes(topic)) {
    newMemory.topicsDiscussed.push(topic);
  }
  
  // Off-topic counter
  if (classification.primary === UserIntent.OFF_TOPIC) {
    newMemory.offTopicAttempts++;
  }
  
  // Safety history
  newMemory.safetyLevelHistory.push(classification.safetyLevel);
  if (newMemory.safetyLevelHistory.length > 10) {
    newMemory.safetyLevelHistory.shift();
  }
  
  newMemory.lastIntent = classification.primary;
  
  return newMemory;
}

export function buildContextualPrompt(memory: ConversationMemory, classification: IntentClassification): string {
  let context = "\n═══ MEMORIA CONVERSACIONAL ═══\n";
  
  if (memory.userName) context += `• Nombre del usuario: ${memory.userName}\n`;
  if (memory.userPhone) context += `• Teléfono: ${memory.userPhone}\n`;
  if (memory.userEmail) context += `• Email: ${memory.userEmail}\n`;
  if (memory.mentionedSymptoms.length > 0) context += `• Síntomas mencionados: ${memory.mentionedSymptoms.join(", ")}\n`;
  if (memory.requestedSpecialty) context += `• Especialidad de interés: ${memory.requestedSpecialty}\n`;
  if (memory.appointmentRequested) context += `• Flujo de cita: ACTIVO\n`;
  if (memory.appointmentDetails?.dateTime) context += `• Fecha preferida: ${memory.appointmentDetails.dateTime}\n`;
  if (memory.appointmentDetails?.reason) context += `• Motivo cita: ${memory.appointmentDetails.reason}\n`;
  if (memory.topicsDiscussed.length > 0) context += `• Temas previos: ${memory.topicsDiscussed.join(", ")}\n`;
  if (memory.offTopicAttempts > 0) context += `• Intentos off-topic: ${memory.offTopicAttempts}\n`;
  if (memory.lastIntent) context += `• Última intención: ${memory.lastIntent}\n`;
  
  context += `• Intención actual: ${classification.primary} (confianza: ${(classification.confidence * 100).toFixed(0)}%)\n`;
  context += `• Nivel seguridad: ${classification.safetyLevel}\n`;
  context += `• Entidades: ${JSON.stringify(classification.entities)}\n`;
  
  // Specific guidance based on state
  if (classification.safetyLevel === "RED") {
    context += "\n⚠️ ACCIÓN REQUERIDA: ESCALAR INMEDIATO (escalateToHuman) + guiar a urgencias externas\n";
  }
  if (classification.primary === UserIntent.OFF_TOPIC) {
    context += "\n🔄 OFF-TOPIC DETECTADO: Redirigir amablemente a ámbito médico\n";
  }
  if (memory.offTopicAttempts >= 2) {
    context += "\n⚠️ MÚLTIPLES OFF-TOPIC: Considerar escalateToHuman si persiste\n";
  }
  if (classification.primary === UserIntent.APPOINTMENT_REQUEST && !memory.userName) {
    context += "\n📋 FLUJO CITA: Necesito nombre del usuario (preguntar si no lo tengo)\n";
  }
  if (classification.primary === UserIntent.MEDICAL_SYMPTOMS && classification.safetyLevel === "YELLOW") {
    context += "\n🩺 SÍNTOMAS (YELLOW): Validar → Descargo → Recomendar evaluación → Ofrecer cita\n";
  }
  
  return context;
}

// ============================================================
// INTELLIGENT FALLBACK RESPONSE GENERATOR
// ============================================================

export function generateIntelligentFallback(
  userMessage: string,
  classification: IntentClassification,
  memory: ConversationMemory,
  clinicName: string = "Healthmex"
): string {
  const name = memory.userName ? ` ${memory.userName}` : "";
  const intent = classification.primary;
  const entities = classification.entities;
  const safety = classification.safetyLevel;
  
  // Safety first
  if (safety === "RED") {
    return `⚠️ POSIBLE URGENCIA DETECTADA${name ? `, ${memory.userName}` : ""}.

Si presenta síntomas graves (dolor en el pecho, dificultad para respirar, sangrado abundante, pérdida del conocimiento), **acuda INMEDIATAMENTE a servicios de urgencias externas o llame al 911**.

Esta conversación ha sido escalada a revisión humana de recepción.

---
**Descargo:** Soy un asistente virtual, no un médico. No diagnóstico ni sustituyo la atención de emergencia. Para urgencias, acuda a servicios de urgencias externos.`;
  }
  
  // Off-topic handling
  if (intent === UserIntent.OFF_TOPIC) {
    const offTopicResult = classifyOffTopic(userMessage);
    if (offTopicResult.isOffTopic) {
      let response = offTopicResult.suggestedResponse;
      if (memory.offTopicAttempts >= 2) {
        response += "\n\nSi prefiere hablar con una persona, puedo escalar su conversación a recepción. ¿Desea que lo haga?";
      }
      return response;
    }
  }
  
  // Intent-based responses with memory context
  switch (intent) {
    case UserIntent.GREETING: {
      const greeting = memory.userName 
        ? `¡Hola${name}! Qué gusto saludarle de nuevo.`
        : "¡Hola! Soy el Dr. Humberto, asistente virtual de Healthmex.";
      return `${greeting} Puedo ayudarle con: información de la clínica, solicitar una cita (pendiente de confirmación humana), orientación sobre síntomas o conectar con un médico. ¿En qué le ayudo hoy? 🩺

---
**Descargo:** Asistente virtual de demostración. No diagnóstico ni sustituyo consulta médica profesional. Para urgencias, acuda a servicios de urgencias externos.`;
    }
    
    case UserIntent.MEDICAL_SYMPTOMS: {
      const symptoms = entities.symptoms?.join(", ") || "los síntomas que menciona";
      const specialty = entities.specialty ? ` (posible ${entities.specialty.toLowerCase()})` : "";
      return `Entiendo su preocupación por ${symptoms}${specialty}${name ? `, ${memory.userName}` : ""}.

**No soy médico y no puedo diagnosticar.** Le recomiendo que un profesional de la salud evalúe su situación para un diagnóstico y tratamiento adecuados.

${entities.urgencyLevel === "high" 
  ? "⚠️ Dada la urgencia que describe, le sugiero acudir a servicios de urgencias externas de inmediato."
  : "¿Le gustaría que registre una solicitud de cita para que un especialista lo revise? La solicitud queda pendiente de confirmación por recepción."}

---
**Descargo:** Este mensaje no es un diagnóstico médico. Para síntomas graves o empeoramiento, acuda a urgencias externas.`;
    }
    
    case UserIntent.APPOINTMENT_REQUEST: {
      if (!memory.userName) {
        return `Claro${name ? `, ${memory.userName}` : ""}, le ayudo a solicitar una cita. 

La solicitud queda como **PENDIENTE** y será confirmada por recepción de la clínica (no confirmo citas directamente).

Para registrarla necesito:
1. Su nombre completo
2. Teléfono o email de contacto
3. Motivo de la consulta
4. Fecha y hora preferida (si tiene una)

¿Cuál es su nombre completo?`;
      }
      
      // Has name, need contact
      if (!memory.userPhone && !memory.userEmail) {
        return `Gracias, ${memory.userName}. ¿Cuál es su teléfono o email de contacto para que recepción le confirme la cita?`;
      }
      
      // Has contact, need reason/date
      if (!memory.appointmentDetails?.reason) {
        return `Perfecto. ¿Cuál es el motivo de la consulta y qué fecha/hora le gustaría? (Ej: "Dolor de cabeza, mañana por la mañana")`;
      }
      
      // Ready to create - would use tool
      return `Listo para registrar su solicitud, ${memory.userName}:
• Motivo: ${memory.appointmentDetails.reason}
• Fecha preferida: ${memory.appointmentDetails.dateTime || "por confirmar"}
• Contacto: ${memory.userPhone || memory.userEmail}

¿Confirmo el envío a recepción? La solicitud quedará **PENDIENTE** de confirmación humana.

---
**Descargo:** Solo registro la solicitud. Recepción confirma disponibilidad y horarios.`;
    }
    
    case UserIntent.CLINIC_INFO: {
      return `Para información detallada sobre servicios, horarios, ubicación y doctores de ${clinicName}, le recomiendo consultar directamente con la clínica o su página web.

Yo puedo ayudarle a:
• Iniciar una solicitud de cita (pendiente de confirmación)
• Orientarle sobre qué especialidad podría necesitar
• Conectar con recepción humana

¿Hay algo específico en lo que le ayude respecto a su atención médica? 🏥

---
**Descargo:** Asistente virtual. Toda información médica debe confirmarse con la clínica.`;
    }
    
    case UserIntent.DOCTOR_INFO: {
      return `Contamos con especialistas en medicina interna, pediatría, cardiología, odontología y más. La disponibilidad y horarios los confirma recepción.

¿Le gustaría que registre una solicitud de cita con alguna especialidad en particular? Si me dice el motivo, le oriento cuál podría ser la más adecuada.

---
**Descargo:** No confirmo disponibilidad de médicos. Recepción gestiona agendas y confirmaciones.`;
    }
    
    case UserIntent.EMERGENCY: {
      return `⚠️ **POSIBLE URGENCIA**${name ? `, ${memory.userName}` : ""}.

Si presenta síntomas graves (dolor en el pecho, dificultad para respirar, sangrado abundante, pérdida del conocimiento), **acuda INMEDIATAMENTE a servicios de urgencias externas o llame al 911**.

Esta conversación ha sido escalada a revisión humana.

---
**Descargo:** Protocolo de seguridad. No diagnóstico. Urgencias → servicios de urgencias externos.`;
    }
    
    case UserIntent.GOODBYE:
    case UserIntent.THANK_YOU: {
      const closing = memory.userName 
        ? `¡Hasta pronto${name}! Cuídese mucho.`
        : "¡Hasta pronto! Cuídese mucho.";
      return `${closing} Recuerde: para síntomas graves o emergencias, acuda a servicios de urgencias externas. Estoy aquí cuando me necesite. 🩺

---
**Descargo:** Asistente virtual de Healthmex. No sustituye consulta médica profesional.`;
    }
    
    case UserIntent.COMPLAINT: {
      return `Lamento que haya tenido una mala experiencia${name ? `, ${memory.userName}` : ""}. Su queja es importante para nosotros.

¿Desea que escale esta conversación a recepción humana para que le den seguimiento directo? O si prefiere, puedo registrar su solicitud de cita para que sea atendido cuanto antes.

---
**Descargo:** Asistente virtual. Para quejas formales, recepción humana le dará respuesta.`;
    }
    
    case UserIntent.PERSONAL_INFO: {
      // Name was extracted in entities, memory updated
      if (entities.name) {
        return `Mucho gusto, ${entities.name}${name ? ` (antes ${memory.userName})` : ""}. ¿En qué le puedo ayudar hoy? ¿Tiene alguna consulta médica, necesita agendar una cita o información de la clínica? 🩺`;
      }
      return `Gracias por compartir su información${name ? `, ${memory.userName}` : ""}. ¿En qué le ayudo respecto a su salud?`;
    }
    
    case UserIntent.FOLLOW_UP: {
      // Context-aware follow-up
      if (memory.lastIntent === UserIntent.MEDICAL_SYMPTOMS) {
        return `Entiendo${name ? `, ${memory.userName}` : ""}. ¿Hay algún otro síntoma que quiera mencionarme o le gustaría que inicie una solicitud de cita para que lo revise un especialista?`;
      }
      if (memory.lastIntent === UserIntent.APPOINTMENT_REQUEST) {
        return `Continuemos${name ? `, ${memory.userName}` : ""}. ¿Tiene la fecha y hora preferida para la cita, o necesita que le ayude con algo más?`;
      }
      return `Claro${name ? `, ${memory.userName}` : ""}. ¿En qué más le puedo ayudar?`;
    }
    
    default: {
      return `Gracias por su mensaje${name ? `, ${memory.userName}` : ""}. Soy el asistente virtual de ${clinicName} y estoy aquí para ayudarle con: información médica general, solicitud de citas (pendientes de confirmación), orientación sobre síntomas y conexión con la clínica.

No diagnóstico condiciones médicas ni prescribo tratamientos.

¿En qué le puedo ayudar hoy? 🩺

---
**Descargo:** Asistente virtual de demostración. No sustituye la atención de un profesional de la salud. Para urgencias, acuda a servicios de urgencias externos.`;
    }
  }
}

// ============================================================
// MAIN AGENT ORCHESTRATOR
// ============================================================

export interface DrHumbertoAgentConfig {
  clinicName: string;
  clinicId: string;
  provider: AIProvider;
  enableTools: boolean;
}

export class DrHumbertoAgent {
  private config: DrHumbertoAgentConfig;
  private memory: ConversationMemory;
  
  constructor(config: DrHumbertoAgentConfig) {
    this.config = config;
    this.memory = initializeMemory();
  }
  
  getMemory(): ConversationMemory {
    return { ...this.memory };
  }
  
  setMemory(memory: ConversationMemory): void {
    this.memory = { ...memory };
  }
  
  async processMessage(userMessage: string): Promise<{
    response: string;
    classification: IntentClassification;
    toolCalls?: Array<{ name: string; input: any; output: any }>;
    shouldEscalate: boolean;
    safetyLevel: "GREEN" | "YELLOW" | "RED";
  }> {
    // 1. Classify intent
    const classification = classifyIntent(
      userMessage,
      [], // History would be passed in real implementation
      this.memory.userName
    );
    
    // 2. Update memory
    this.memory = updateMemory(this.memory, classification, classification.entities);
    
    // 3. Check for off-topic using tool if available
    let offTopicResult = classifyOffTopic(userMessage);
    if (offTopicResult.isOffTopic && this.config.enableTools) {
      classification.primary = UserIntent.OFF_TOPIC;
      classification.reasoning += ` | Off-topic tool: ${offTopicResult.category}`;
    }
    
    // 4. Build contextual prompt (for future LLM integration)
    buildContextualPrompt(this.memory, classification);
    
    // 5. Try AI provider if available
    let response = "";
    let toolCalls: Array<{ name: string; input: any; output: any }> = [];
    let shouldEscalate = classification.requiresEscalation;
    
    if (this.config.provider.isAvailable() && this.config.enableTools) {
      try {
        // In real implementation, would call provider.generateCompletion with:
        // - ADVANCED_SYSTEM_PROMPT + contextPrompt
        // - TOOL_DEFINITIONS
        // - conversation history
        // For now, use intelligent fallback
        response = generateIntelligentFallback(userMessage, classification, this.memory, this.config.clinicName);
      } catch {
        response = generateIntelligentFallback(userMessage, classification, this.memory, this.config.clinicName);
      }
    } else {
      response = generateIntelligentFallback(userMessage, classification, this.memory, this.config.clinicName);
    }
    
    // 6. Determine escalation
    if (classification.safetyLevel === "RED" || 
        classification.primary === UserIntent.EMERGENCY ||
        (classification.primary === UserIntent.OFF_TOPIC && this.memory.offTopicAttempts >= 3) ||
        classification.primary === UserIntent.COMPLAINT) {
      shouldEscalate = true;
    }
    
    return {
      response,
      classification,
      toolCalls,
      shouldEscalate,
      safetyLevel: classification.safetyLevel,
    };
  }
  
  reset(): void {
    this.memory = initializeMemory();
  }
}

// Factory
export function createDrHumbertoAgent(config: DrHumbertoAgentConfig): DrHumbertoAgent {
  return new DrHumbertoAgent(config);
}