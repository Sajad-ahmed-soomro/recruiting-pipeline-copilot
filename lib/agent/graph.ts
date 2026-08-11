import { StateGraph, MessagesAnnotation, START, END } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { AIMessage, SystemMessage } from "@langchain/core/messages";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createTools, type ToolContext } from "./tools";
import { RECRUITER_SYSTEM_PROMPT } from "./prompts";
import { AGENT_MODEL } from "./models";
import type { Database } from "../supabase/database.types";

/**
 * The main recruiting copilot graph: a two-node tool-calling loop.
 *
 *   START -> agent -> (tool_calls?) -> tools -> agent -> ... -> END
 *
 * The "deep agent" behavior (visible plan, sub-agent delegation) lives in the
 * tools themselves (writeTodos, screenCandidates) rather than as separate
 * graph nodes — the system prompt requires the model to call writeTodos
 * before doing multi-step work, so planning is a tool call the model makes,
 * not a hardcoded step. This keeps the graph topology simple and reliable
 * while still producing real plan/task and sub-agent-delegation behavior.
 */
export function buildAgentGraph(
  ctx: ToolContext & { supabase: SupabaseClient<Database> }
) {
  const tools = createTools(ctx);
  const model = new ChatGoogleGenerativeAI({
    model: AGENT_MODEL,
    temperature: 0,
  }).bindTools(tools);
  const toolNode = new ToolNode(tools);

  async function agentNode(state: typeof MessagesAnnotation.State) {
    const response = await model.invoke([
      new SystemMessage(RECRUITER_SYSTEM_PROMPT),
      ...state.messages,
    ]);
    return { messages: [response] };
  }

  function shouldContinue(state: typeof MessagesAnnotation.State) {
    const last = state.messages[state.messages.length - 1];
    if (last instanceof AIMessage && last.tool_calls && last.tool_calls.length > 0) {
      return "tools";
    }
    return END;
  }

  const graph = new StateGraph(MessagesAnnotation)
    .addNode("agent", agentNode)
    .addNode("tools", toolNode)
    .addEdge(START, "agent")
    .addConditionalEdges("agent", shouldContinue, { tools: "tools", [END]: END })
    .addEdge("tools", "agent")
    .compile();

  return graph;
}
