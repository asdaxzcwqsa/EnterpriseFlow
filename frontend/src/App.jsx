import { useEffect, useMemo, useState } from "react";

import AgentTimeline from "./components/AgentTimeline";
import ChatWorkspace from "./components/ChatWorkspace";
import DocumentPanel from "./components/DocumentPanel";
import HeaderHero from "./components/HeaderHero";
import StatCards from "./components/StatCards";
import TaskBoard from "./components/TaskBoard";
import {
  fetchConversationLogs,
  fetchDocuments,
  fetchHealth,
  fetchLogs,
  fetchTasks,
  sendAgentMessage,
  uploadDocument,
} from "./config/api";
import {
  getMockAgentResponse,
  mockDocuments,
  mockTasks,
  sampleQuestions,
} from "./data/mockData";

const BACKEND_ENABLED = import.meta.env.VITE_ENABLE_BACKEND !== "false";

function buildAssistantMessage(response) {
  return {
    id: `assistant-${Date.now()}`,
    role: "assistant",
    content: response.answer,
    createdAt: new Date().toISOString(),
    sources: response.sources || [],
  };
}

function buildUserMessage(message) {
  return {
    id: `user-${Date.now()}`,
    role: "user",
    content: message,
    createdAt: new Date().toISOString(),
  };
}

export default function App() {
  const [apiConnected, setApiConnected] = useState(false);
  const [demoMode, setDemoMode] = useState(true);
  const [documents, setDocuments] = useState(mockDocuments);
  const [tasks, setTasks] = useState(mockTasks);
  const [messages, setMessages] = useState([]);
  const [timelineLogs, setTimelineLogs] = useState([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [uploadState, setUploadState] = useState({ loading: false, message: "" });
  const [chatError, setChatError] = useState("");
  const [activeTaskId, setActiveTaskId] = useState(null);

  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      if (!BACKEND_ENABLED) {
        if (!mounted) return;
        setApiConnected(false);
        setDemoMode(true);
        setDocuments(mockDocuments);
        setTasks(mockTasks);
        return;
      }

      try {
        await fetchHealth();
        if (!mounted) return;
        setApiConnected(true);
        setDemoMode(false);

        const [documentData, taskData, logData] = await Promise.all([
          fetchDocuments(),
          fetchTasks(),
          fetchLogs(),
        ]);

        if (!mounted) return;
        setDocuments(documentData.items?.length ? documentData.items : mockDocuments);
        setTasks(taskData.items?.length ? taskData.items : mockTasks);
        setTimelineLogs(logData.items || []);
      } catch {
        if (!mounted) return;
        setApiConnected(false);
        setDemoMode(true);
        setDocuments(mockDocuments);
        setTasks(mockTasks);
      }
    }

    bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  const stats = useMemo(() => {
    const qaCount = messages.filter((item) => item.role === "assistant").length || 18;
    const toolCalls = timelineLogs.filter((item) => item.step_name === "tool_call").length || 12;

    return [
      {
        label: "制度文档",
        value: `${documents.length} 份`,
        description: "已纳入知识库的制度、流程与规范文档总数。",
      },
      {
        label: "今日问答",
        value: `${qaCount} 次`,
        description: "工作台累计处理的制度问答与流程咨询次数。",
      },
      {
        label: "流程任务",
        value: `${tasks.length} 个`,
        description: "当前可追踪的流程任务数量，包含进行中与已完成任务。",
      },
      {
        label: "工具调用",
        value: `${toolCalls} 次`,
        description: "Agent 在最近执行中触发的工具调用次数。",
      },
    ];
  }, [documents.length, messages, tasks.length, timelineLogs]);

  async function refreshBackendData() {
    if (!apiConnected) return;
    try {
      const [documentData, taskData] = await Promise.all([fetchDocuments(), fetchTasks()]);
      setDocuments(documentData.items?.length ? documentData.items : mockDocuments);
      setTasks(taskData.items?.length ? taskData.items : mockTasks);
    } catch (error) {
      console.error("Failed to refresh backend data", error);
    }
  }

  async function handleUpload(file) {
    setUploadState({ loading: true, message: `正在上传 ${file.name}` });
    if (!apiConnected) {
      const mockDocument = {
        id: Date.now(),
        filename: file.name,
        file_type: file.name.split(".").pop() || "txt",
        status: "parsed",
        chunkCount: 3,
        updatedAt: new Date().toISOString(),
      };
      setDocuments((current) => [mockDocument, ...current]);
      setUploadState({
        loading: false,
        message: "后端未连接，已用演示数据模拟上传结果。",
      });
      return;
    }

    try {
      await uploadDocument(file);
      await refreshBackendData();
      setUploadState({ loading: false, message: "上传成功，文档列表已刷新。" });
    } catch {
      setUploadState({ loading: false, message: "上传失败，当前数据已保留。" });
    }
  }

  async function handleAsk(question, forceSend = true) {
    setDraft(question);
    if (forceSend) {
      await handleSend(question);
    }
  }

  async function handleSend(forcedMessage) {
    const message = (forcedMessage ?? draft).trim();
    if (!message || loading) return;

    const userMessage = buildUserMessage(message);
    setMessages((current) => [...current, userMessage]);
    setLoading(true);
    setChatError("");
    setDraft("");

    try {
      const response = await sendAgentMessage(message, conversationId);
      setApiConnected(true);
      setDemoMode(false);
      setConversationId(response.conversation_id || conversationId);
      setMessages((current) => [...current, buildAssistantMessage(response)]);

      if (response.conversation_id) {
        try {
          const logData = await fetchConversationLogs(response.conversation_id);
          setTimelineLogs(logData.items || []);
        } catch {
          setTimelineLogs([]);
        }
      }

      if (response.task?.task) {
        setTasks((current) => {
          const others = current.filter((item) => item.id !== response.task.task.id);
          return [
            {
              ...response.task.task,
              steps: response.task.steps || [],
              currentStep:
                response.task.steps?.find((step) => step.status === "running") ||
                response.task.steps?.at(-1) ||
                null,
              nextStep:
                response.task.steps?.find((step) => step.status === "pending") || null,
            },
            ...others,
          ];
        });
        setActiveTaskId(response.task.task.id);
      }
    } catch (error) {
      setApiConnected(false);
      setDemoMode(true);
      setChatError("后端未连接，已自动切换为演示模式。");
      const mockResponse = getMockAgentResponse(message, tasks);
      setConversationId(mockResponse.conversation_id);
      setMessages((current) => [...current, buildAssistantMessage(mockResponse)]);
      setTimelineLogs(mockResponse.logs);

      if (mockResponse.createdTask) {
        setTasks((current) => [mockResponse.createdTask, ...current]);
      }
      if (mockResponse.highlightTaskId) {
        setActiveTaskId(mockResponse.highlightTaskId);
      }
      console.error("Agent request failed, switched to demo mode", error);
    } finally {
      setLoading(false);
    }
  }

  function handleClear() {
    setDraft("");
    setMessages([]);
    setTimelineLogs([]);
    setConversationId(null);
    setChatError("");
  }

  function handleSelectTask(task) {
    setActiveTaskId(task.id);
    const summary = `任务 ${task.id} 当前状态为 ${task.status}，当前步骤是“${
      task.currentStep?.title || "流程已归档"
    }”，下一步是“${task.nextStep?.title || "暂无"}”。`;
    setMessages((current) => [
      ...current,
      {
        id: `task-${task.id}-${Date.now()}`,
        role: "assistant",
        content: summary,
        createdAt: new Date().toISOString(),
        sources: [],
      },
    ]);
  }

  return (
    <div className="min-h-screen px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6">
        <HeaderHero
          apiConnected={apiConnected}
          demoMode={demoMode}
          onAskClick={() => {
            document.getElementById("chat-workspace-anchor")?.scrollIntoView({ behavior: "smooth" });
          }}
          onTaskClick={() => {
            document.getElementById("task-board-anchor")?.scrollIntoView({ behavior: "smooth" });
          }}
        />

        <StatCards stats={stats} />

        <div className="grid gap-6 xl:grid-cols-[320px_minmax(0,1.25fr)_420px]">
          <DocumentPanel
            documents={documents}
            uploadState={uploadState}
            onUpload={handleUpload}
            sampleQuestions={sampleQuestions}
            onQuestionClick={(question) => handleAsk(question, true)}
            apiConnected={apiConnected}
          />

          <div id="chat-workspace-anchor">
            <ChatWorkspace
              messages={messages}
              draft={draft}
              onDraftChange={setDraft}
              onSend={() => handleSend()}
              onClear={handleClear}
              loading={loading}
              apiConnected={apiConnected}
              chatError={chatError}
            />
          </div>

          <AgentTimeline logs={timelineLogs} loading={loading} apiConnected={apiConnected} />
        </div>

        <div id="task-board-anchor">
          <TaskBoard
            tasks={tasks}
            activeTaskId={activeTaskId}
            onSelectTask={handleSelectTask}
            apiConnected={apiConnected}
          />
        </div>
      </div>
    </div>
  );
}
