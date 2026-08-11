// gemini-2.5-flash's free tier is capped at 5 requests/minute, which a single
// multi-step agent turn can exhaust on its own. gemini-3.5-flash-lite has a
// much higher free-tier ceiling (tested empirically) and is capable enough
// for this tool-calling workflow, so both roles share it by default.
export const AGENT_MODEL = process.env.AGENT_MODEL || "gemini-3.5-flash-lite";
export const SCREENING_MODEL =
  process.env.SCREENING_MODEL || "gemini-3.5-flash-lite";
