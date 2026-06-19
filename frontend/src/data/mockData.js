const now = new Date();

export const mockDocuments = [
  {
    id: 1,
    filename: "差旅报销制度.pdf",
    file_type: "pdf",
    status: "indexed",
    chunkCount: 12,
    updatedAt: now.toISOString(),
  },
  {
    id: 2,
    filename: "员工请假与考勤管理办法.docx",
    file_type: "docx",
    status: "parsed",
    chunkCount: 8,
    updatedAt: now.toISOString(),
  },
  {
    id: 3,
    filename: "采购申请与审批流程.pdf",
    file_type: "pdf",
    status: "uploaded",
    chunkCount: 0,
    updatedAt: now.toISOString(),
  },
  {
    id: 4,
    filename: "合同用印管理规范.txt",
    file_type: "txt",
    status: "failed",
    chunkCount: 0,
    updatedAt: now.toISOString(),
  },
];

export const mockTasks = [
  {
    id: 1,
    title: "出差报销办理任务",
    flow_type: "reimbursement",
    status: "running",
    current_step_index: 1,
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
    currentStep: { title: "财务初审" },
    nextStep: { title: "补充住宿发票" },
    steps: [
      {
        id: 11,
        task_id: 1,
        step_index: 0,
        title: "准备报销材料",
        description: "整理审批单与票据。",
        status: "success",
      },
      {
        id: 12,
        task_id: 1,
        step_index: 1,
        title: "财务初审",
        description: "等待财务核对票据。",
        status: "running",
      },
      {
        id: 13,
        task_id: 1,
        step_index: 2,
        title: "补充住宿发票",
        description: "按要求补齐住宿发票。",
        status: "pending",
      },
    ],
  },
  {
    id: 2,
    title: "年假申请任务",
    flow_type: "leave",
    status: "success",
    current_step_index: 2,
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
    currentStep: { title: "流程已归档" },
    nextStep: null,
    steps: [],
  },
  {
    id: 3,
    title: "采购电脑申请任务",
    flow_type: "purchase",
    status: "pending",
    current_step_index: 0,
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
    currentStep: { title: "等待部门负责人审批" },
    nextStep: { title: "审批通过后进入采购审核" },
    steps: [],
  },
  {
    id: 4,
    title: "合同用印申请任务",
    flow_type: "general",
    status: "failed",
    current_step_index: 1,
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
    currentStep: { title: "缺少合同附件" },
    nextStep: { title: "重新上传附件后再次提交" },
    steps: [],
  },
];

export const sampleQuestions = [
  "出差报销需要准备哪些材料？",
  "请年假需要谁审批？",
  "帮我创建一个出差报销办理任务",
  "查询任务 1 的状态",
];

function buildMockLogs(intent, toolNames = []) {
  const base = Date.now();
  const steps = [
    {
      id: base + 1,
      step_name: "intent_detection",
      tool_name: "rule_intent_classifier",
      input_json: JSON.stringify({ mode: "demo" }, null, 2),
      output_json: JSON.stringify({ intent }, null, 2),
      status: "success",
      latency_ms: 18,
      created_at: new Date(base).toISOString(),
    },
    ...toolNames.flatMap((toolName, index) => [
      {
        id: base + 10 + index,
        step_name: "tool_call",
        tool_name: toolName,
        input_json: JSON.stringify({ mode: "demo" }, null, 2),
        output_json: JSON.stringify({ queued: true }, null, 2),
        status: "success",
        latency_ms: 42 + index * 7,
        created_at: new Date(base + 1000 * (index + 1)).toISOString(),
      },
      {
        id: base + 20 + index,
        step_name: "tool_result",
        tool_name: toolName,
        input_json: JSON.stringify({ mode: "demo" }, null, 2),
        output_json: JSON.stringify({ ok: true }, null, 2),
        status: "success",
        latency_ms: 56 + index * 5,
        created_at: new Date(base + 1300 * (index + 1)).toISOString(),
      },
    ]),
    {
      id: base + 99,
      step_name: "final_answer",
      tool_name: null,
      input_json: JSON.stringify({ mode: "demo" }, null, 2),
      output_json: JSON.stringify({ ok: true }, null, 2),
      status: "success",
      latency_ms: 66,
      created_at: new Date(base + 4000).toISOString(),
    },
  ];

  return steps;
}

export function getMockAgentResponse(message, currentTasks = mockTasks) {
  if (message.includes("创建") || message.includes("生成")) {
    const newTaskId = currentTasks.length + 1;
    const newTask = {
      id: newTaskId,
      title: "出差报销办理任务",
      flow_type: "reimbursement",
      status: "running",
      current_step_index: 0,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
      currentStep: { title: "准备报销材料" },
      nextStep: { title: "提交报销申请" },
      steps: [
        {
          id: 300 + newTaskId,
          task_id: newTaskId,
          step_index: 0,
          title: "准备报销材料",
          description: "整理出差审批单、交通票据和住宿发票。",
          status: "running",
        },
        {
          id: 320 + newTaskId,
          task_id: newTaskId,
          step_index: 1,
          title: "提交报销申请",
          description: "在系统中提交报销单并上传附件。",
          status: "pending",
        },
      ],
    };

    return {
      conversation_id: 9001,
      intent: "create_flow_task",
      answer:
        "后端暂时不可用，当前展示的是演示结果。我已经为你生成了一条出差报销办理任务，当前正在执行“准备报销材料”，下一步是“提交报销申请”。",
      tool_calls: [
        {
          tool_name: "flow_template_tool",
          input: { message },
          output: { flow_type: "reimbursement" },
        },
        {
          tool_name: "task_create_tool",
          input: { flow_type: "reimbursement", title: "出差报销办理任务" },
          output: { task_id: newTaskId, step_count: 2 },
        },
      ],
      sources: [],
      task: { task: newTask, steps: newTask.steps },
      logs: buildMockLogs("create_flow_task", ["flow_template_tool", "task_create_tool"]),
      createdTask: newTask,
      highlightTaskId: newTaskId,
    };
  }

  if (message.includes("状态") || message.includes("进度")) {
    const task = currentTasks[0];
    return {
      conversation_id: 9002,
      intent: "query_task_status",
      answer: `当前任务“${task.title}”状态为 ${task.status}，当前步骤是“${task.currentStep?.title || "处理中"}”，下一步是“${task.nextStep?.title || "暂无"}”。`,
      tool_calls: [
        {
          tool_name: "task_status_tool",
          input: { task_id: task.id },
          output: { status: task.status, current_step: task.currentStep?.title || null },
        },
      ],
      sources: [],
      logs: buildMockLogs("query_task_status", ["task_status_tool"]),
      highlightTaskId: task.id,
    };
  }

  return {
    conversation_id: 9000,
    intent: "policy_qa",
    answer:
      "后端暂时不可用，当前返回的是演示问答结果。根据《差旅报销制度》，你需要准备已审批的出差申请单、交通票据、酒店发票以及费用说明；如果涉及客户接待，还要补充接待对象和事由说明。",
    tool_calls: [
      {
        tool_name: "document_search_tool",
        input: { query: message, top_k: 5 },
        output: { result_count: 2 },
      },
      {
        tool_name: "rag_service",
        input: { query: message, retrieved_chunk_count: 2 },
        output: { answer_generated: true, source_count: 2 },
      },
    ],
    sources: [
      {
        document: "差旅报销制度.pdf",
        chunk_id: 101,
        content:
          "报销材料包括出差审批单、交通票据、住宿发票、行程单、费用明细和部门负责人确认记录。",
        score: 0.92,
      },
      {
        document: "差旅报销制度.pdf",
        chunk_id: 102,
        content:
          "如涉及超标准住宿或特殊交通方式，需要补充书面说明，并经负责人审批。",
        score: 0.84,
      },
    ],
    logs: buildMockLogs("policy_qa", ["document_search_tool", "rag_service"]),
  };
}
