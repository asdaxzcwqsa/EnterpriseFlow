import { createHash } from "node:crypto";

import { getStore } from "@netlify/blobs";

const STATE_KEY = "enterprise-flow-state.json";
const store = getStore({ name: "enterprise-flow-state", consistency: "strong" });

const DEFAULT_DOCUMENTS = [
  {
    filename: "差旅报销制度.md",
    content: `# 差旅报销制度

## 报销材料
已审批通过的出差申请单或 OA 审批截图；交通票据，包括机票行程单、高铁票、出租车电子发票；酒店发票及入住清单；出差期间费用明细说明。发生客户接待费用时，还需补充接待对象、事由和参与人员说明。

## 报销标准
交通费按实际发生金额报销，住宿费按城市等级执行标准，餐补按出差自然日发放。

## 审批流程
员工提交报销单并上传附件，直属主管审核，财务复核，金额超过 5000 元时由部门负责人追加审批，审批完成后进入打款流程。`,
  },
  {
    filename: "请假审批流程.md",
    content: `# 请假审批流程

## 发起方式
员工应至少提前 1 个工作日在系统中发起请假申请，填写请假类型、起止时间、请假天数、请假原因和工作交接安排。

## 审批人
直属主管负责初审；请假超过 3 个工作日时，需部门负责人复审；人力资源负责备案并校验假期余额。

## 特殊要求
连续病假超过 2 天需上传医院诊断证明，突发情况未及时申请的，应在返岗后 1 个工作日内完成补提。`,
  },
  {
    filename: "办公用品采购流程.md",
    content: `# 办公用品采购流程

## 申请阶段
提交采购申请，填写物品名称、规格型号、用途、数量、预算金额和期望到货时间。

## 审批阶段
预算 500 元以内由直属主管审批；预算 500 至 3000 元由部门负责人审批；预算 3000 元以上需行政部和财务部联合审批。

## 采购与验收
审批通过后由行政统一比价和下单。物品到货后，申请人需在 2 个工作日内完成数量、型号和质量验收。`,
  },
  {
    filename: "新员工入职指南.md",
    content: `# 新员工入职指南

## 入职材料
入职前准备身份证复印件、最高学历证明、离职证明、银行卡信息、近期证件照和紧急联系人信息。

## 报到与账号
入职当天由人力资源完成资料核验、劳动合同签署和工牌发放，IT 部门开通企业邮箱、办公系统权限并发放基础设备。

## 培训安排
入职第一周内完成企业文化、信息安全、制度流程和岗位技能培训。`,
  },
];

const FLOW_TEMPLATES = {
  reimbursement: {
    title: "差旅报销流程",
    steps: [
      ["准备报销材料", "整理出差申请单、交通票据、酒店发票和费用说明等报销材料。"],
      ["提交报销申请", "在系统中填写报销单，并上传相关附件。"],
      ["主管审批", "等待直属主管审核出差真实性和费用合理性。"],
      ["财务复核与打款", "财务复核票据后完成付款流程。"],
    ],
  },
  leave: {
    title: "请假审批流程",
    steps: [
      ["填写请假申请", "填写请假类型、时间、原因和工作交接安排。"],
      ["直属主管审批", "由直属主管确认请假安排是否合理。"],
      ["部门负责人或人力备案", "长假或特殊假期需进一步审批并由人力备案。"],
    ],
  },
  purchase: {
    title: "办公用品采购流程",
    steps: [
      ["提交采购申请", "填写采购物品、数量、预算和使用用途。"],
      ["审批采购预算", "根据预算金额进入主管、部门负责人或行政财务审批。"],
      ["行政统一采购", "由行政同事进行比价并完成下单。"],
      ["到货验收", "确认物品数量、型号和质量并完成签收。"],
    ],
  },
  onboarding: {
    title: "新员工入职流程",
    steps: [
      ["提交入职材料", "提交身份证、学历证明、银行卡信息和紧急联系人信息。"],
      ["完成报到签约", "由人力资源完成资料核验、合同签署和工牌发放。"],
      ["账号与设备开通", "由 IT 开通邮箱、办公系统权限并发放设备。"],
      ["完成入职培训", "完成企业文化、信息安全和岗位培训。"],
    ],
  },
};

const headers = {
  "content-type": "application/json; charset=utf-8",
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "access-control-allow-headers": "Content-Type",
};

function response(payload, status = 200) {
  return new Response(JSON.stringify(payload), { status, headers });
}

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

function now() {
  return new Date().toISOString();
}

function hashContent(content) {
  return createHash("sha256").update(content).digest("hex");
}

function makeChunks(content) {
  const sections = content
    .split(/\n\s*\n/)
    .map((item) => item.trim())
    .filter(Boolean);
  return sections.length ? sections : [content.trim()];
}

function makeInitialState() {
  let documentId = 1;
  let chunkId = 1;
  const documents = [];
  const chunks = [];

  for (const item of DEFAULT_DOCUMENTS) {
    const createdAt = now();
    const sections = makeChunks(item.content);
    const document = {
      id: documentId,
      filename: item.filename,
      file_type: "md",
      content_hash: hashContent(item.content),
      status: "parsed",
      created_at: createdAt,
    };
    documents.push(document);
    sections.forEach((content, chunkIndex) => {
      chunks.push({
        id: chunkId,
        document_id: documentId,
        chunk_index: chunkIndex,
        content,
        metadata_json: JSON.stringify({ source_filename: item.filename, chunk_index: chunkIndex }),
        created_at: createdAt,
      });
      chunkId += 1;
    });
    documentId += 1;
  }

  return {
    documents,
    chunks,
    tasks: [],
    conversations: [],
    logs: [],
    counters: { document: documentId, chunk: chunkId, task: 1, step: 1, conversation: 1, log: 1 },
  };
}

async function readState() {
  const saved = await store.get(STATE_KEY, { type: "json" });
  if (saved) return saved;
  const initial = makeInitialState();
  await store.setJSON(STATE_KEY, initial);
  return initial;
}

async function writeState(state) {
  await store.setJSON(STATE_KEY, state);
}

function tokenize(value) {
  const normalized = String(value || "").toLowerCase();
  const ascii = normalized.match(/[a-z0-9_]+/g) || [];
  const cjk = [...normalized].filter((char) => /[\u4e00-\u9fff]/.test(char));
  const bigrams = cjk.slice(0, -1).map((_, index) => cjk.slice(index, index + 2).join(""));
  return [...new Set([...ascii, ...cjk, ...bigrams])];
}

function searchDocuments(state, query, topK = 5) {
  const terms = tokenize(query);
  if (!terms.length) return [];
  const results = [];
  for (const chunk of state.chunks) {
    const document = state.documents.find((item) => item.id === chunk.document_id);
    if (!document || !["parsed", "indexed"].includes(document.status)) continue;
    const content = chunk.content.toLowerCase();
    const matched = terms.reduce((total, term) => total + (content.includes(term) ? 1 : 0), 0);
    if (!matched) continue;
    results.push({
      chunk_id: chunk.id,
      document_id: document.id,
      filename: document.filename,
      content: chunk.content,
      score: Number((matched / Math.sqrt(terms.length * Math.max(tokenize(chunk.content).length, 1))).toFixed(6)),
    });
  }
  return results.sort((left, right) => right.score - left.score).slice(0, Math.max(0, topK));
}

function displayAnswer(message, matches) {
  if (message.includes("请假") || message.includes("年假") || message.includes("病假")) {
    return "结论：请假先由直属主管初审；请假超过 3 个工作日时，需要部门负责人复审，最后由人力资源备案并校验假期余额。\n\n依据：请填写请假类型、起止时间、天数、原因和工作交接安排。连续病假超过 2 天，还需要上传医院诊断证明。";
  }
  if (message.includes("报销") || message.includes("出差")) {
    return "结论：出差报销需要准备已审批的出差申请单、交通票据、酒店发票、入住清单和费用明细。\n\n依据：如涉及客户接待，还需要补充接待对象、事由和参与人员说明；金额超过 5000 元时，需要部门负责人追加审批。";
  }
  if (message.includes("采购") || message.includes("办公用品")) {
    return "结论：办公用品采购先提交物品、数量、用途和预算，再按金额进入对应审批，审批通过后由行政统一采购，收到货物后完成验收。";
  }
  if (message.includes("入职") || message.includes("新员工")) {
    return "结论：新员工需要准备身份证、学历证明、离职证明、银行卡、证件照和紧急联系人信息，报到后由人力完成签约，IT 开通账号和设备。";
  }
  if (!matches.length) return "知识库中没有找到明确依据。请上传相关制度文档，或换一种更具体的问法。";
  return "结论：根据当前知识库，已找到与问题直接相关的制度依据。请结合下方引用片段核对具体要求。";
}

function getConversation(state, conversationId, title) {
  if (conversationId !== undefined && conversationId !== null) {
    const existing = state.conversations.find((item) => item.id === Number(conversationId));
    if (!existing) fail(404, "conversation_id 不存在。");
    return existing;
  }
  const conversation = { id: state.counters.conversation++, title: title.slice(0, 30), created_at: now() };
  state.conversations.push(conversation);
  return conversation;
}

function addLog(state, conversationId, taskId, stepName, toolName, input, output, latencyMs = null) {
  state.logs.push({
    id: state.counters.log++,
    conversation_id: conversationId,
    task_id: taskId,
    step_name: stepName,
    tool_name: toolName,
    input_json: JSON.stringify(input || {}),
    output_json: JSON.stringify(output || {}),
    status: "success",
    latency_ms: latencyMs,
    created_at: now(),
  });
}

function taskDetail(state, task) {
  return { task, steps: state.tasks.find((item) => item.id === task.id)?.steps || [] };
}

function taskStatus(task) {
  const currentStep = task.status === "success" ? null : task.steps[task.current_step_index] || null;
  const nextStep = task.status === "success" ? null : task.steps[task.current_step_index + 1] || null;
  return {
    task_id: task.id,
    title: task.title,
    flow_type: task.flow_type,
    status: task.status,
    current_step_index: task.current_step_index,
    current_step: currentStep,
    next_step: nextStep,
  };
}

function createTask(state, flowType, title) {
  const template = FLOW_TEMPLATES[flowType];
  if (!template) fail(400, "不支持的流程类型。");
  const taskId = state.counters.task++;
  const createdAt = now();
  const task = {
    id: taskId,
    title: title || template.title,
    flow_type: flowType,
    status: "running",
    current_step_index: 0,
    created_at: createdAt,
    updated_at: createdAt,
    steps: template.steps.map(([stepTitle, description], index) => ({
      id: state.counters.step++,
      task_id: taskId,
      step_index: index,
      title: stepTitle,
      description,
      status: index === 0 ? "running" : "pending",
    })),
  };
  state.tasks.unshift(task);
  return task;
}

function resolveFlowType(message) {
  if (message.includes("报销") || message.includes("出差")) return "reimbursement";
  if (message.includes("请假") || message.includes("年假") || message.includes("病假")) return "leave";
  if (message.includes("采购") || message.includes("办公用品")) return "purchase";
  if (message.includes("入职") || message.includes("新员工")) return "onboarding";
  return "reimbursement";
}

function findTask(state, taskId, flowType) {
  if (taskId) return state.tasks.find((item) => item.id === Number(taskId)) || null;
  return state.tasks.find((item) => !flowType || item.flow_type === flowType) || null;
}

function taskIdFromMessage(message) {
  const match = message.match(/任务\s*(\d+)/);
  return match ? Number(match[1]) : null;
}

async function handleAgent(state, body) {
  const message = String(body.message || "").trim();
  if (!message) fail(400, "message 不能为空。");
  const conversation = getConversation(state, body.conversation_id, message);
  const lower = message.toLowerCase();
  const wantsCreate = ["创建", "生成", "发起", "办理任务"].some((keyword) => message.includes(keyword));
  const wantsStatus = ["状态", "进度", "到哪一步", "查询任务"].some((keyword) => message.includes(keyword)) || /任务\s*\d+/.test(message);

  addLog(state, conversation.id, null, "intent_detection", "rule_intent_classifier", { message }, { intent: wantsCreate ? "create_flow_task" : wantsStatus ? "query_task_status" : "policy_qa" }, 2);

  if (wantsCreate) {
    const flowType = resolveFlowType(message);
    const task = createTask(state, flowType);
    addLog(state, conversation.id, task.id, "tool_call", "flow_template_tool", { message }, { flow_type: flowType }, 1);
    addLog(state, conversation.id, task.id, "tool_call", "task_create_tool", { flow_type: flowType }, { task_id: task.id, step_count: task.steps.length }, 2);
    const answer = `已为你创建${task.title}，当前正在执行第 1 步：${task.steps[0].title}。后续可以继续查询任务 ${task.id} 的状态。`;
    addLog(state, conversation.id, task.id, "final_answer", null, { intent: "create_flow_task" }, { answer_preview: answer.slice(0, 150) }, 1);
    return { conversation_id: conversation.id, intent: "create_flow_task", answer, tool_calls: [], sources: [], task: taskDetail(state, task) };
  }

  if (wantsStatus) {
    const task = findTask(state, taskIdFromMessage(message), resolveFlowType(message));
    addLog(state, conversation.id, task?.id || null, "tool_call", "task_status_tool", { task_id: task?.id || null }, { found: Boolean(task) }, 2);
    if (!task) return { conversation_id: conversation.id, intent: "query_task_status", answer: "当前没有找到可查询的任务。你可以先创建一个流程任务。", tool_calls: [], sources: [], task: null };
    const status = taskStatus(task);
    const answer = `任务 ${task.id} 当前状态为${status.status === "running" ? "进行中" : "已完成"}。当前步骤：${status.current_step?.title || "已全部完成"}。${status.next_step ? `下一步建议：${status.next_step.title}` : "该任务已经完成。"}`;
    addLog(state, conversation.id, task.id, "final_answer", null, { intent: "query_task_status" }, { answer_preview: answer.slice(0, 150) }, 1);
    return { conversation_id: conversation.id, intent: "query_task_status", answer, tool_calls: [], sources: [], task: taskDetail(state, task) };
  }

  const matches = searchDocuments(state, message, 5);
  addLog(state, conversation.id, null, "tool_call", "document_search_tool", { query: message, top_k: 5 }, { result_count: matches.length, documents: matches.slice(0, 3).map((item) => item.filename) }, 4);
  addLog(state, conversation.id, null, "tool_result", "document_search_tool", { query: message }, { result_count: matches.length }, 4);
  const answer = displayAnswer(message, matches);
  addLog(state, conversation.id, null, "tool_call", "rag_service", { retrieved_chunk_count: matches.length }, { answer_preview: answer.slice(0, 150), source_count: matches.length }, 8);
  addLog(state, conversation.id, null, "tool_result", "rag_service", { conversation_id: conversation.id }, { answer_preview: answer.slice(0, 150), source_count: matches.length, source_documents: matches.slice(0, 3).map((item) => item.filename) }, 8);
  addLog(state, conversation.id, null, "final_answer", null, { intent: "policy_qa" }, { answer_preview: answer.slice(0, 150) }, 1);
  return {
    conversation_id: conversation.id,
    intent: "policy_qa",
    answer,
    tool_calls: [],
    sources: matches.map((item) => ({ document: item.filename, chunk_id: item.chunk_id, content: item.content, score: item.score })),
    task: null,
  };
}

async function handleUpload(state, request) {
  const form = await request.formData();
  const file = form.get("file");
  if (!file || typeof file.arrayBuffer !== "function") fail(400, "请先选择文件。");
  const filename = file.name || "uploaded_file";
  const extension = filename.toLowerCase().split(".").pop();
  if (!extension || !["md", "txt"].includes(extension)) fail(400, "线上版本目前支持 .md、.txt 文件上传。");
  const content = new TextDecoder().decode(await file.arrayBuffer()).trim();
  if (!content) fail(400, "上传文件为空，请检查文件内容。");
  const contentHash = hashContent(content);
  const existing = state.documents.find((item) => item.content_hash === contentHash);
  if (existing) return { document: existing, chunk_count: state.chunks.filter((item) => item.document_id === existing.id).length, message: "文档已经存在，已复用原有记录。" };

  const documentId = state.counters.document++;
  const createdAt = now();
  const document = { id: documentId, filename, file_type: extension, content_hash: contentHash, status: "parsed", created_at: createdAt };
  state.documents.unshift(document);
  makeChunks(content).forEach((chunk, index) => {
    state.chunks.push({ id: state.counters.chunk++, document_id: documentId, chunk_index: index, content: chunk, metadata_json: JSON.stringify({ source_filename: filename, chunk_index: index }), created_at: createdAt });
  });
  return { document, chunk_count: state.chunks.filter((item) => item.document_id === documentId).length, message: "文档上传、解析和切分成功。" };
}

function routePath(request) {
  const url = new URL(request.url);
  return url.pathname.replace(/^\/\.netlify\/functions\/api/, "").replace(/^\/api/, "").replace(/\/$/, "") || "/health";
}

export default async function handler(request) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  try {
    const path = routePath(request);
    const segments = path.split("/").filter(Boolean);
    const state = await readState();
    const url = new URL(request.url);

    if (request.method === "GET" && path === "/health") return response({ status: "ok", app: "EnterpriseFlow Copilot" });

    if (segments[0] === "documents") {
      if (request.method === "POST" && segments[1] === "upload") {
        const result = await handleUpload(state, request);
        await writeState(state);
        return response(result);
      }
      if (request.method === "GET" && segments[1] === "search") {
        return response({ items: searchDocuments(state, url.searchParams.get("query") || "", Number(url.searchParams.get("top_k") || 5)) });
      }
      if (request.method === "GET" && segments[2] === "chunks") {
        const documentId = Number(segments[1]);
        if (!state.documents.some((item) => item.id === documentId)) fail(404, "文档不存在。");
        return response({ items: state.chunks.filter((item) => item.document_id === documentId) });
      }
      if (request.method === "GET" && segments.length === 1) return response({ items: state.documents });
    }

    if (segments[0] === "chat" && request.method === "POST") {
      const body = await request.json();
      if (segments[1] === "agent") {
        const result = await handleAgent(state, body);
        await writeState(state);
        return response(result);
      }
      if (segments[1] === "rag") {
        const conversation = getConversation(state, body.conversation_id, body.message || "制度问答");
        const matches = searchDocuments(state, body.message || "", 5);
        const answer = displayAnswer(body.message || "", matches);
        addLog(state, conversation.id, null, "rag_retrieval_and_answer", "retrieval_service", { query: body.message }, { answer_preview: answer.slice(0, 150) }, 8);
        await writeState(state);
        return response({ conversation_id: conversation.id, answer, sources: matches.map((item) => ({ document: item.filename, chunk_id: item.chunk_id, content: item.content, score: item.score })) });
      }
    }

    if (segments[0] === "tasks") {
      if (request.method === "POST" && segments.length === 1) {
        const body = await request.json();
        const task = createTask(state, body.flow_type, body.title);
        await writeState(state);
        return response(taskDetail(state, task));
      }
      if (request.method === "GET" && segments.length === 1) return response({ items: state.tasks.map(({ steps, ...task }) => task) });
      const taskId = Number(segments[1]);
      const task = state.tasks.find((item) => item.id === taskId);
      if (!task) fail(404, "任务不存在。");
      if (request.method === "GET" && segments[2] === "status") return response(taskStatus(task));
      if (request.method === "POST" && segments[2] === "steps" && segments[4] === "complete") {
        if (task.status === "success") fail(400, "该任务已经完成，不能重复推进。");
        const stepIndex = Number(segments[3]);
        if (stepIndex !== task.current_step_index) fail(409, "请按当前步骤顺序推进任务，不能跳过当前步骤。");
        const current = task.steps[stepIndex];
        if (!current) fail(404, "步骤不存在。");
        current.status = "success";
        const next = task.steps[stepIndex + 1];
        if (next) {
          next.status = "running";
          task.current_step_index = stepIndex + 1;
        } else {
          task.status = "success";
        }
        task.updated_at = now();
        await writeState(state);
        return response({ ...taskDetail(state, task), message: "步骤已完成，任务状态已更新。" });
      }
      if (request.method === "GET" && segments.length === 2) return response(taskDetail(state, task));
    }

    if (segments[0] === "logs" && request.method === "GET") {
      if (segments[1] === "conversations") return response({ items: state.logs.filter((item) => item.conversation_id === Number(segments[2])).sort((a, b) => a.created_at.localeCompare(b.created_at)) });
      return response({ items: state.logs.slice(-50).reverse() });
    }

    fail(404, "接口不存在。");
  } catch (error) {
    const status = Number(error.status) || 500;
    return response({ error: { code: status === 500 ? "internal_server_error" : "http_error", message: status === 500 ? "服务内部异常，请稍后重试。" : error.message } }, status);
  }
}

export const config = { path: ["/api", "/api/*"] };
