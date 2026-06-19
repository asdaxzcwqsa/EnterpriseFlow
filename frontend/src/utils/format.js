export function formatDateTime(value) {
  if (!value) return "刚刚";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "刚刚";
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function mapTaskStatus(status) {
  return (
    {
      pending: "待处理",
      running: "进行中",
      success: "已完成",
      failed: "已失败",
    }[status] || status
  );
}

export function mapDocumentStatus(status) {
  return (
    {
      uploaded: "待解析",
      parsed: "已入库",
      indexed: "已入库",
      failed: "解析失败",
      processing: "解析中",
    }[status] || "待处理"
  );
}

export function mapIntent(intent) {
  return (
    {
      policy_qa: "制度问答",
      create_flow_task: "创建流程任务",
      query_task_status: "查询任务状态",
    }[intent] || intent
  );
}

export function mapTimelineStep(stepName) {
  return (
    {
      intent_detection: "意图识别",
      tool_call: "工具调用",
      tool_result: "工具结果",
      final_answer: "生成回答",
      rag_retrieval_and_answer: "RAG 检索与回答",
    }[stepName] || stepName
  );
}

export function mapLogStatus(status) {
  return (
    {
      success: "成功",
      failed: "失败",
      running: "进行中",
      pending: "等待中",
    }[status] || "等待中"
  );
}

export function shortText(text, max = 120) {
  if (!text) return "暂无内容";
  return text.length > max ? `${text.slice(0, max)}...` : text;
}
