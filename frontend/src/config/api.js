function resolveDefaultApiBaseUrl() {
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }

  if (typeof window !== "undefined") {
    return `${window.location.protocol}//${window.location.hostname}:8000`;
  }

  return "http://127.0.0.1:8000";
}

export const API_BASE_URL = resolveDefaultApiBaseUrl().replace(/\/$/, "");

export async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const method = (options.method || "GET").toUpperCase();
  const needsJsonContentType =
    method !== "GET" &&
    method !== "HEAD" &&
    !(options.body instanceof FormData);

  const config = {
    headers: {
      ...(needsJsonContentType ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    },
    ...options,
  };

  try {
    const response = await fetch(url, config);
    const contentType = response.headers.get("content-type") || "";
    const payload = contentType.includes("application/json")
      ? await response.json()
      : await response.text();

    if (!response.ok) {
      const error = new Error(
        typeof payload === "string"
          ? payload
          : payload.error?.message || payload.detail || "请求失败"
      );
      error.status = response.status;
      error.payload = payload;
      throw error;
    }

    return payload;
  } catch (error) {
    throw error;
  }
}

export async function fetchHealth() {
  return request("/health", { method: "GET" });
}

export async function uploadDocument(file) {
  const formData = new FormData();
  formData.append("file", file);
  return request("/documents/upload", {
    method: "POST",
    body: formData,
  });
}

export async function fetchDocuments() {
  const documents = await request("/documents", { method: "GET" });
  const items = documents.items || [];

  const enrichedItems = await Promise.all(
    items.map(async (document) => {
      try {
        const chunks = await request(`/documents/${document.id}/chunks`, { method: "GET" });
        return {
          ...document,
          chunkCount: chunks.items?.length ?? 0,
          updatedAt: document.created_at,
        };
      } catch {
        return {
          ...document,
          chunkCount: null,
          updatedAt: document.created_at,
        };
      }
    })
  );

  return { items: enrichedItems };
}

export async function sendAgentMessage(message, conversationId) {
  return request("/chat/agent", {
    method: "POST",
    body: JSON.stringify({
      message,
      ...(conversationId ? { conversation_id: conversationId } : {}),
    }),
  });
}

export async function fetchTasks() {
  const tasksResponse = await request("/tasks", { method: "GET" });
  const taskItems = tasksResponse.items || [];

  const detailedTasks = await Promise.all(
    taskItems.map(async (task) => {
      try {
        const [detail, status] = await Promise.all([
          request(`/tasks/${task.id}`, { method: "GET" }),
          request(`/tasks/${task.id}/status`, { method: "GET" }),
        ]);
        return {
          ...detail.task,
          steps: detail.steps || [],
          currentStep: status.current_step || null,
          nextStep: status.next_step || null,
        };
      } catch {
        return {
          ...task,
          steps: [],
          currentStep: null,
          nextStep: null,
        };
      }
    })
  );

  return { items: detailedTasks };
}

export async function createTask(flowType, title) {
  return request("/tasks", {
    method: "POST",
    body: JSON.stringify({
      flow_type: flowType,
      ...(title ? { title } : {}),
    }),
  });
}

export async function fetchTaskDetail(taskId) {
  return request(`/tasks/${taskId}`, { method: "GET" });
}

export async function fetchTaskStatus(taskId) {
  return request(`/tasks/${taskId}/status`, { method: "GET" });
}

export async function completeTaskStep(taskId, stepIndex) {
  return request(`/tasks/${taskId}/steps/${stepIndex}/complete`, { method: "POST" });
}

export async function fetchConversationLogs(conversationId) {
  return request(`/logs/conversations/${conversationId}`, { method: "GET" });
}

export async function fetchLogs() {
  return request("/logs", { method: "GET" });
}
