import { prisma } from "../infrastructure/prisma.js";
import { TriageResult, SafetyAssessment } from "@prisma/client";

// ============================================================
// Clinical Safety Rule Engine — PHASE 07
//
// Motor de reglas de triaje independiente del LLM.
// Evalúa respuestas de IntakeSubmission contra ClinicalSafetyRule vigentes
// y produce un SafetyAssessment con resultado RED / YELLOW / GREEN.
//
// Principios:
// - Independiente del LLM: no usa modelos de IA para decisiones de seguridad.
// - Reglas versionadas: cada regla tiene version y isActive.
// - Aprobadas por responsable médico: approvedBy y approvedAt obligatorios.
// - No crea diagnósticos: solo clasifica (RED/YELLOW/GREEN).
// - Determinista: misma entrada = mismo resultado.
// ============================================================

export interface RuleCondition {
  questionId: string;
  operator: "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "in" | "contains";
  value: unknown;
}

export interface RuleDefinition {
  conditions: RuleCondition[];
  logic: "AND" | "OR";
  result: TriageResult;
  priority: number;
}

export interface IntakeAnswers {
  [questionId: string]: unknown;
}

export interface EvaluationResult {
  result: TriageResult;
  ruleId: string;
  ruleVersion: string;
  matchedRules: Array<{ ruleId: string; name: string; result: TriageResult; priority: number }>;
}

/**
 * Evaluate a single rule definition against intake answers.
 * Returns true if the rule matches.
 */
function evaluateRule(definition: RuleDefinition, answers: IntakeAnswers): boolean {
  const { conditions, logic } = definition;

  const results = conditions.map((cond) => {
    const actual = answers[cond.questionId];
    switch (cond.operator) {
      case "eq":
        return actual === cond.value;
      case "neq":
        return actual !== cond.value;
      case "gt":
        return Number(actual) > Number(cond.value);
      case "gte":
        return Number(actual) >= Number(cond.value);
      case "lt":
        return Number(actual) < Number(cond.value);
      case "lte":
        return Number(actual) <= Number(cond.value);
      case "in":
        return Array.isArray(cond.value) && (cond.value as unknown[]).includes(actual);
      case "contains":
        return typeof actual === "string" && typeof cond.value === "string" && actual.includes(cond.value);
      default:
        return false;
    }
  });

  if (logic === "AND") {
    return results.every(Boolean);
  }
  return results.some(Boolean);
}

/**
 * Parse the rule definition JSON stored in ClinicalSafetyRule.definition.
 * Expected shape:
 * {
 *   logic: "AND" | "OR",
 *   priority: number,
 *   rules: [
 *     { questionId, operator, value, result }
 *   ]
 * }
 */
function parseRuleDefinition(definition: unknown): RuleDefinition[] {
  if (!definition || typeof definition !== "object") {
    return [];
  }

  const def = definition as Record<string, unknown>;
  const logic = (def.logic ?? "AND") as "AND" | "OR";
  const priority = Number(def.priority ?? 100);
  const rules = Array.isArray(def.rules) ? def.rules : [];

  return rules.map((r: Record<string, unknown>) => ({
    conditions: [
      {
        questionId: String(r.questionId ?? ""),
        operator: (r.operator ?? "eq") as RuleCondition["operator"],
        value: r.value,
      },
    ],
    logic,
    result: (r.result ?? TriageResult.YELLOW) as TriageResult,
    priority,
  }));
}

/**
 * Get active clinical safety rules ordered by priority (highest first).
 */
async function getActiveRules(): Promise<Array<{
  id: string;
  name: string;
  version: string;
  definition: RuleDefinition[];
}>> {
  const rules = await prisma.clinicalSafetyRule.findMany({
    where: { isActive: true },
    orderBy: { updatedAt: "desc" },
    select: { id: true, name: true, version: true, definition: true },
  });

  return rules.map((rule) => ({
    id: rule.id,
    name: rule.name,
    version: rule.version,
    definition: parseRuleDefinition(rule.definition),
  }));
}

/**
 * Evaluate intake answers against all active clinical safety rules.
 * Returns the highest-priority matching rule result.
 *
 * Triage precedence:
 * - RED > YELLOW > GREEN (if multiple rules match, most severe wins)
 * - Among same severity, higher priority wins
 */
export async function evaluateIntake(
  answers: IntakeAnswers,
  _submissionId: string
): Promise<EvaluationResult> {
  const activeRules = await getActiveRules();

  let bestResult: TriageResult = TriageResult.GREEN;
  let bestRuleId = "";
  let bestRuleVersion = "";
  let bestPriority = -1;
  const matchedRules: EvaluationResult["matchedRules"] = [];

  const severityOrder: Record<TriageResult, number> = {
    [TriageResult.RED]: 3,
    [TriageResult.YELLOW]: 2,
    [TriageResult.GREEN]: 1,
  };

  for (const rule of activeRules) {
    for (const cond of rule.definition) {
      if (evaluateRule(cond, answers)) {
        matchedRules.push({
          ruleId: rule.id,
          name: rule.name,
          result: cond.result,
          priority: cond.priority,
        });

        const severity = severityOrder[cond.result];
        if (
          severity > severityOrder[bestResult] ||
          (severity === severityOrder[bestResult] && cond.priority > bestPriority)
        ) {
          bestResult = cond.result;
          bestRuleId = rule.id;
          bestRuleVersion = rule.version;
          bestPriority = cond.priority;
        }
        break; // one match per rule is enough
      }
    }
  }

  return {
    result: bestResult,
    ruleId: bestRuleId,
    ruleVersion: bestRuleVersion,
    matchedRules,
  };
}

/**
 * Persist a SafetyAssessment to the database.
 */
export async function createSafetyAssessment(
  submissionId: string,
  result: TriageResult,
  ruleVersion: string,
  notes?: string
): Promise<SafetyAssessment> {
  const data: Record<string, unknown> = {
    submissionId,
    result,
    ruleVersion,
  };
  if (notes !== undefined) {
    data.notes = notes;
  }
  return prisma.safetyAssessment.create({
    data: data as never,
  });
}

/**
 * Get the triage result severity description for user-facing messages.
 */
export function getResultDescription(result: TriageResult): string {
  switch (result) {
    case TriageResult.RED:
      return "Posible urgencia detectada. Se recomienda atención inmediata en servicios de urgencia externos.";
    case TriageResult.YELLOW:
      return "Información insuficiente para determinar riesgo. Se requiere revisión humana.";
    case TriageResult.GREEN:
      return "Sin señal de urgencia detectada en el cuestionario. GREEN nunca descarta una urgencia.";
    default:
      return "Resultado no definido.";
  }
}

/**
 * Get the recommended action for a triage result.
 */
export function getRecommendedAction(result: TriageResult): string {
  switch (result) {
    case TriageResult.RED:
      return "Derivación prioritaria a servicios de urgencia externos (URGENCIA_EXTERNA).";
    case TriageResult.YELLOW:
      return "Marcar para revisión humana (HumanReview). Notificar a recepción.";
    case TriageResult.GREEN:
      return "Continuar flujo normal (cita pendiente, conversación con asistente). GREEN no descarta urgencia.";
    default:
      return "Sin acción definida.";
  }
}

export { TriageResult };
