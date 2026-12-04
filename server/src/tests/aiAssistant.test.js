import test from "node:test";
import assert from "node:assert";
import { buildCareerMentorSystemInstruction } from "../services/aiCareerContextService.js";
import { getCandidateModels } from "../services/geminiService.js";

test("getCandidateModels excludes 2.5 models and returns valid defaults", () => {
  const models = getCandidateModels();
  assert.ok(Array.isArray(models) && models.length > 0);
  for (const m of models) {
    assert.strictEqual(m.includes("2.5"), false);
  }
});

test("buildCareerMentorSystemInstruction includes prompt injection defense and grounding rules", () => {
  const instruction = buildCareerMentorSystemInstruction({
    contextSummaryText: "STUDENT OVERVIEW:\n- Target Career Role: Full Stack Developer",
    profileStatus: {
      hasResume: false,
      hasManualProfile: true,
      mySkillsCount: 3
    }
  });

  assert.ok(instruction.includes("STRICT GROUNDING"));
  assert.ok(instruction.includes("PROMPT INJECTION DEFENSE"));
  assert.ok(instruction.includes("Full Stack Developer"));
  assert.ok(instruction.includes("NEVER invent"));
});

test("buildCareerMentorSystemInstruction prompts for details when student has neither resume nor skills", () => {
  const instruction = buildCareerMentorSystemInstruction({
    contextSummaryText: "STUDENT OVERVIEW:\n- Has Uploaded Resume: No",
    profileStatus: {
      hasResume: false,
      hasManualProfile: false,
      mySkillsCount: 0
    }
  });

  assert.ok(instruction.includes("I don't have a resume yet"));
});
