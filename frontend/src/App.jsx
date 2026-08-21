import { useEffect, useRef, useState } from "react";

import {
  completeTaskStep,
  createTask,
  fetchConversationLogs,
  fetchDocuments,
  fetchHealth,
  fetchLogs,
  fetchTaskDetail,
  fetchTaskStatus,
  fetchTasks,
  sendAgentMessage,
  uploadDocument,
} from "./config/api";
import { getMockAgentResponse, mockDocuments, mockTasks, sampleQuestions } from "./data/mockData";
import {
  formatDateTime,
  mapDocumentStatus,
  mapIntent,
  mapTaskStatus,
  shortText,
} from "./utils/format";

const BACKEND_ENABLED = import.meta.env.VITE_ENABLE_BACKEND !== "false";

const intentOptions = [
  { id: "question", number: "01", title: "查制度 / 问流程", description: "输入一个问题，系统会返回带来源依据的回答。", icon: "search" },
  { id: "task", number: "02", title: "发起流程任务", description: "选择流程模板，创建一条可跟踪、可推进的任务。", icon: "plus" },
  { id: "status", number: "03", title: "查看任务进度", description: "选择已有任务，查看当前步骤并继续处理。", icon: "pulse" },
];

const flowOptions = [
  { id: "reimbursement", title: "差旅报销", hint: "材料 → 提交 → 审批 → 打款" },
  { id: "leave", title: "请假审批", hint: "填写 → 主管审批 → 人力备案" },
  { id: "purchase", title: "办公用品采购", hint: "申请 → 预算审批 → 采购 → 验收" },
  { id: "onboarding", title: "新员工入职", hint: "材料 → 签约 → 账号设备 → 培训" },
];

function Icon({ name, size = 20 }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" };
  if (name === "search") return <svg {...common}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
  if (name === "plus") return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>;
  if (name === "pulse") return <svg {...common}><path d="M3 12h4l2-7 4 14 2-7h6" /></svg>;
  if (name === "arrow") return <svg {...common}><path d="M5 12h13M13 6l6 6-6 6" /></svg>;
  if (name === "back") return <svg {...common}><path d="m15 18-6-6 6-6M9 12h10" /></svg>;
  if (name === "check") return <svg {...common}><path d="m5 12 4 4L19 6" /></svg>;
  if (name === "upload") return <svg {...common}><path d="M12 16V4m0 0L7 9m5-5 5 5M5 20h14" /></svg>;
  if (name === "refresh") return <svg {...common}><path d="M20 11a8 8 0 0 0-14.8-4L3 10m0 0V5m0 5h5M4 13a8 8 0 0 0 14.8 4L21 14m0 0v5m0-5h-5" /></svg>;
  if (name === "close") return <svg {...common}><path d="m6 6 12 12M18 6 6 18" /></svg>;
  if (name === "file") return <svg {...common}><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v5h5M9 13h6M9 17h5" /></svg>;
  return <svg {...common}><circle cx="12" cy="12" r="9" /></svg>;
}

function StatusPill({ children, tone = "neutral" }) {
  return <span className={`status-pill status-pill--${tone}`}>{children}</span>;
}

function toneForStatus(status) {
  if (status === "success" || status === "parsed" || status === "indexed") return "success";
  if (status === "failed") return "danger";
  if (status === "running" || status === "processing") return "info";
  return "neutral";
}

function normalizeTask(detail, status) {
  if (!detail?.task) return null;
  return { ...detail.task, steps: detail.steps || [], currentStep: status?.current_step || null, nextStep: status?.next_step || null };
}

function cloneDemoTask(task) {
  return task ? JSON.parse(JSON.stringify(task)) : null;
}

function PageMarker({ currentPage, onChange, hasResult }) {
  const steps = [{ id: "start", number: "1", label: "选择事项" }, { id: "process", number: "2", label: "处理确认" }, { id: "result", number: "3", label: "结果跟踪" }];
  const currentIndex = steps.findIndex((item) => item.id === currentPage);
  return <nav className="step-marker" aria-label="工作流步骤">{steps.map((step, index) => { const enabled = index === 0 || index <= currentIndex || (index === 2 && hasResult); return <div className="step-marker__item" key={step.id}><button type="button" className={`step-marker__button ${currentPage === step.id ? "is-current" : ""} ${index < currentIndex || (step.id === "result" && hasResult) ? "is-done" : ""}`} disabled={!enabled} onClick={() => onChange(step.id)} aria-current={currentPage === step.id ? "step" : undefined}><span className="step-marker__number">{index < currentIndex || (step.id === "result" && hasResult) ? <Icon name="check" size={14} /> : step.number}</span><span>{step.label}</span></button>{index < steps.length - 1 ? <span className={`step-marker__line ${index < currentIndex ? "is-done" : ""}`} /> : null}</div>; })}</nav>;
}

function App() {
  const [currentPage, setCurrentPage] = useState("start");
  const [intent, setIntent] = useState("question");
  const [question, setQuestion] = useState("");
  const [flowType, setFlowType] = useState("reimbursement");
  const [taskTitle, setTaskTitle] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [documents, setDocuments] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [logs, setLogs] = useState([]);
  const [activeTask, setActiveTask] = useState(null);
  const [result, setResult] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [apiConnected, setApiConnected] = useState(false);
  const [checkingBackend, setCheckingBackend] = useState(true);
  const [busy, setBusy] = useState(false);
  const [uploadState, setUploadState] = useState({ loading: false, message: "" });
  const [errorMessage, setErrorMessage] = useState("");
  const pageRefs = useRef({});

  useEffect(() => {
    let mounted = true;
    async function bootstrap() {
      if (!BACKEND_ENABLED) {
        if (!mounted) return;
        setDocuments(mockDocuments);
        setTasks(mockTasks);
        setApiConnected(false);
        setCheckingBackend(false);
        return;
      }
      try {
        await fetchHealth();
        const [documentData, taskData, logData] = await Promise.all([fetchDocuments(), fetchTasks(), fetchLogs()]);
        if (!mounted) return;
        setApiConnected(true);
        setDocuments(documentData.items || []);
        setTasks(taskData.items || []);
        setLogs(logData.items || []);
      } catch {
        if (!mounted) return;
        setApiConnected(false);
        setDocuments(mockDocuments);
        setTasks(mockTasks);
        setLogs([]);
      } finally {
        if (mounted) setCheckingBackend(false);
      }
    }
    bootstrap();
    return () => { mounted = false; };
  }, []);

  function scrollToPage(page) {
    setCurrentPage(page);
    window.setTimeout(() => pageRefs.current[page]?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
  }

  function clearTransientState() {
    setErrorMessage("");
    setResult(null);
    setActiveTask(null);
    setConversationId(null);
  }

  function startJourney(nextIntent, preset = "") {
    clearTransientState();
    setIntent(nextIntent);
    if (nextIntent === "question") setQuestion(preset);
    if (nextIntent === "status") setSelectedTaskId((current) => current || String(tasks[0]?.id || ""));
    scrollToPage("process");
  }

  async function refreshData() {
    if (!apiConnected) {
      setErrorMessage("当前是演示模式，无法刷新后端数据。");
      return;
    }
    setBusy(true);
    try {
      const [documentData, taskData, logData] = await Promise.all([fetchDocuments(), fetchTasks(), fetchLogs()]);
      setDocuments(documentData.items || []);
      setTasks(taskData.items || []);
      setLogs(logData.items || []);
      setErrorMessage("");
    } catch {
      setErrorMessage("刷新失败，请确认后端服务仍在运行。");
    } finally {
      setBusy(false);
    }
  }

  async function handleUpload(file) {
    if (!file) return;
    setUploadState({ loading: true, message: `正在处理 ${file.name}` });
    setErrorMessage("");
    if (!apiConnected) {
      const demoDocument = { id: Date.now(), filename: file.name, file_type: file.name.split(".").pop() || "txt", status: "parsed", chunkCount: 3, updatedAt: new Date().toISOString() };
      setDocuments((current) => [demoDocument, ...current]);
      setUploadState({ loading: false, message: "演示模式已加入本地列表。" });
      return;
    }
    try {
      const response = await uploadDocument(file);
      setDocuments((current) => [{ ...response.document, chunkCount: response.chunk_count, updatedAt: response.document.created_at }, ...current.filter((item) => item.id !== response.document.id)]);
      setUploadState({ loading: false, message: `已入库 ${response.chunk_count} 个内容片段。` });
    } catch (error) {
      setUploadState({ loading: false, message: "上传失败。" });
      setErrorMessage(error.message || "上传失败，请检查文件格式。");
    }
  }

  async function loadTask(taskId) {
    if (!taskId) return null;
    if (!apiConnected) {
      const demoTask = cloneDemoTask(tasks.find((task) => String(task.id) === String(taskId)));
      setActiveTask(demoTask);
      return demoTask;
    }
    const [detail, status] = await Promise.all([fetchTaskDetail(taskId), fetchTaskStatus(taskId)]);
    const mergedTask = normalizeTask(detail, status);
    setActiveTask(mergedTask);
    setTasks((current) => [mergedTask, ...current.filter((task) => task.id !== mergedTask.id)]);
    return mergedTask;
  }

  async function runCurrentAction() {
    setErrorMessage("");
    setBusy(true);
    try {
      if (intent === "question") {
        const cleanQuestion = question.trim();
        if (!cleanQuestion) throw new Error("请先输入你想查询的制度或流程问题。");
        const response = apiConnected
          ? await sendAgentMessage(cleanQuestion, conversationId)
          : getMockAgentResponse(cleanQuestion, tasks);
        setConversationId(response.conversation_id || conversationId);
        setResult({ kind: "question", response });
        if (response.logs?.length && !apiConnected) {
          setLogs(response.logs);
        } else if (response.conversation_id && apiConnected) {
          const logData = await fetchConversationLogs(response.conversation_id);
          setLogs(logData.items || []);
        }
      } else if (intent === "task") {
        let task;
        if (apiConnected) {
          const response = await createTask(flowType, taskTitle.trim() || undefined);
          task = await loadTask(response.task.id);
        } else {
          const template = { reimbursement: ["准备报销材料", "提交报销申请", "主管审批", "财务复核与打款"], leave: ["填写请假申请", "直属主管审批", "部门负责人或人力备案"], purchase: ["提交采购申请", "审批采购预算", "行政统一采购", "到货验收"], onboarding: ["提交入职材料", "完成报到签约", "账号与设备开通", "完成入职培训"] }[flowType];
          const demoId = Math.max(0, ...tasks.map((item) => Number(item.id) || 0)) + 1;
          task = { id: demoId, title: taskTitle.trim() || flowOptions.find((item) => item.id === flowType)?.title || "流程任务", flow_type: flowType, status: "running", current_step_index: 0, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), steps: template.map((title, index) => ({ id: demoId * 100 + index, task_id: demoId, step_index: index, title, description: "按页面提示完成当前步骤。", status: index === 0 ? "running" : "pending" })) };
          task.currentStep = task.steps[0];
          task.nextStep = task.steps[1] || null;
          setTasks((current) => [task, ...current]);
          setActiveTask(task);
        }
        setResult({ kind: "task", task });
      } else {
        if (!selectedTaskId) throw new Error("请选择一个要查看的任务。");
        const task = await loadTask(selectedTaskId);
        if (!task) throw new Error("没有找到这条任务。");
        setResult({ kind: "status", task });
        if (apiConnected) {
          const logData = await fetchLogs();
          setLogs(logData.items || []);
        }
      }
      scrollToPage("result");
    } catch (error) {
      setErrorMessage(error.message || "处理失败，请稍后再试。");
    } finally {
      setBusy(false);
    }
  }

  async function advanceCurrentStep() {
    if (!activeTask?.id || !activeTask.currentStep) return;
    setBusy(true);
    setErrorMessage("");
    try {
      if (apiConnected) {
        const response = await completeTaskStep(activeTask.id, activeTask.currentStep.step_index);
        const mergedTask = await loadTask(response.task.id);
        setActiveTask(mergedTask);
        setResult((current) => ({ ...(current || {}), task: mergedTask }));
        const logData = await fetchLogs();
        setLogs(logData.items || []);
      } else {
        const nextTask = cloneDemoTask(activeTask);
        const currentIndex = nextTask.current_step_index;
        nextTask.steps[currentIndex].status = "success";
        if (nextTask.steps[currentIndex + 1]) {
          nextTask.current_step_index += 1;
          nextTask.steps[nextTask.current_step_index].status = "running";
        } else {
          nextTask.status = "success";
        }
        nextTask.currentStep = nextTask.steps.find((step) => step.status === "running") || null;
        nextTask.nextStep = nextTask.currentStep ? nextTask.steps[nextTask.currentStep.step_index + 1] || null : null;
        setActiveTask(nextTask);
        setResult((current) => ({ ...(current || {}), task: nextTask }));
        setTasks((current) => [nextTask, ...current.filter((task) => task.id !== nextTask.id)]);
      }
    } catch (error) {
      setErrorMessage(error.message || "当前步骤暂时不能完成。");
    } finally {
      setBusy(false);
    }
  }

  function resetFlow() {
    clearTransientState();
    setQuestion("");
    setTaskTitle("");
    setSelectedTaskId("");
    setCurrentPage("start");
    window.setTimeout(() => pageRefs.current.start?.scrollIntoView({ behavior: "smooth" }), 30);
  }

  const activeIntent = intentOptions.find((option) => option.id === intent);
  const selectedFlow = flowOptions.find((option) => option.id === flowType) || flowOptions[0];

  return <div className="app-shell">
    <header className="topbar">
      <button type="button" className="brand-lockup" onClick={resetFlow} aria-label="返回 EnterpriseFlow 首页"><span className="brand-mark">EF</span><span><strong>EnterpriseFlow</strong><small>企业制度与流程工作台</small></span></button>
      <div className="topbar__right"><StatusPill tone={checkingBackend ? "neutral" : apiConnected ? "success" : "warning"}><span className="status-dot" />{checkingBackend ? "正在连接后端" : apiConnected ? "后端已连接" : "演示模式"}</StatusPill><button type="button" className="icon-button" onClick={refreshData} disabled={busy || checkingBackend} title="刷新后端数据"><Icon name="refresh" size={17} /></button></div>
    </header>
    <main>
      <section ref={(node) => { pageRefs.current.start = node; }} className="flow-page flow-page--start start-page" aria-labelledby="start-title">
        <div className="page-topline"><div><span className="eyebrow">工作台 / 开始</span><h1 id="start-title">把制度问题，变成<br /><em>下一步能执行的动作。</em></h1><p className="lede">从一个问题或一项流程开始。系统会带你完成检索、确认和结果跟踪，不需要记接口、不需要猜下一步。</p></div><PageMarker currentPage={currentPage} onChange={scrollToPage} hasResult={Boolean(result)} /></div>
        <div className="start-layout">
          <div className="start-main"><div className="section-label"><span>选择你要做的事</span><span className="section-label__line" /></div><div className="intent-grid">{intentOptions.map((option) => <button type="button" className={`intent-card ${intent === option.id ? "is-selected" : ""}`} key={option.id} onClick={() => startJourney(option.id)}><span className="intent-card__top"><span>{option.number}</span><Icon name={option.icon} size={19} /></span><span className="intent-card__title">{option.title}</span><span className="intent-card__description">{option.description}</span><span className="intent-card__action">开始 <Icon name="arrow" size={16} /></span></button>)}</div></div>
          <aside className="start-side"><DocumentUpload uploadState={uploadState} onUpload={handleUpload} documents={documents} /><div className="start-side__note"><span className="eyebrow">三步闭环</span><strong>选择 → 处理 → 跟踪</strong><p>每一步只保留当前需要的操作，完成后自动进入下一页。</p></div></aside>
        </div>
      </section>

      <section ref={(node) => { pageRefs.current.process = node; }} className="flow-page flow-page--full process-page" aria-labelledby="process-title">
        <div className="page-heading"><div><span className="eyebrow">第 2 步 / 处理</span><h2 id="process-title">处理确认</h2><p>只填写当前事项需要的信息，确认后系统会进入下一步。</p></div><PageMarker currentPage={currentPage} onChange={scrollToPage} hasResult={Boolean(result)} /></div>
        <div className="process-layout"><div className="process-form card-surface"><div className="form-context"><span className="context-number">02</span><div><span className="eyebrow">当前操作</span><h3>{activeIntent?.title}</h3><p>{activeIntent?.description}</p></div></div>
          {intent === "question" ? <div className="form-section"><label htmlFor="policy-question">你想了解什么？</label><textarea id="policy-question" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="例如：出差报销需要准备哪些材料？" /><div className="field-hint"><span>回答会附带命中的制度文档和内容片段。</span><span>Shift + Enter 换行</span></div><div className="suggestion-row">{sampleQuestions.filter((item) => !item.includes("创建")).map((item) => <button type="button" key={item} onClick={() => setQuestion(item)}>{item}</button>)}</div></div> : null}
          {intent === "task" ? <div className="form-section"><label>选择流程模板</label><div className="flow-choice-grid">{flowOptions.map((option) => <button type="button" className={`flow-choice ${flowType === option.id ? "is-selected" : ""}`} key={option.id} onClick={() => setFlowType(option.id)}><strong>{option.title}</strong><span>{option.hint}</span><i>{flowType === option.id ? <Icon name="check" size={15} /> : <Icon name="arrow" size={15} />}</i></button>)}</div><label htmlFor="task-title">任务名称 <small>可选</small></label><input id="task-title" value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} placeholder={`默认：${selectedFlow.title}流程`} /></div> : null}
          {intent === "status" ? <div className="form-section"><label>选择要跟踪的任务</label>{tasks.length > 0 ? <div className="task-select-list">{tasks.map((task) => <button type="button" className={`task-select-item ${String(selectedTaskId) === String(task.id) ? "is-selected" : ""}`} key={task.id} onClick={() => setSelectedTaskId(String(task.id))}><span className="task-select-item__icon"><Icon name={task.status === "success" ? "check" : "pulse"} size={17} /></span><span><strong>{task.title}</strong><small>任务 #{task.id} · {mapTaskStatus(task.status)}</small></span><i>{String(selectedTaskId) === String(task.id) ? <Icon name="check" size={16} /> : <Icon name="arrow" size={16} />}</i></button>)}</div> : <EmptyState title="还没有流程任务" text="先返回第 1 步发起一个流程任务。" />}</div> : null}
          {errorMessage ? <div className="error-banner" role="alert"><Icon name="close" size={16} /><span>{errorMessage}</span></div> : null}<div className="form-actions"><button type="button" className="text-button" onClick={() => scrollToPage("start")}><Icon name="back" size={17} /> 返回修改</button><button type="button" className="primary-button" onClick={runCurrentAction} disabled={busy || (intent === "status" && !selectedTaskId)}>{busy ? "正在处理…" : intent === "question" ? "开始检索回答" : intent === "task" ? "创建并进入跟踪" : "获取最新进度"}<Icon name="arrow" size={17} /></button></div>
        </div><aside className="process-aside"><div className="aside-callout"><span className="callout-mark">i</span><div><strong>这一步会发生什么？</strong><p>{intent === "question" ? "后端会检索已入库的制度片段，再生成带来源的回答。" : intent === "task" ? `系统会按“${selectedFlow.title}”模板创建任务，并把第一个步骤设为进行中。` : "系统会读取任务当前状态、当前步骤和下一步建议。"}</p></div></div><div className="context-list"><div><span>后端状态</span><strong className={apiConnected ? "text-success" : "text-warning"}>{apiConnected ? "真实接口" : "演示数据"}</strong></div><div><span>知识库</span><strong>{documents.length} 份文档</strong></div><div><span>最近更新</span><strong>{documents[0] ? formatDateTime(documents[0].created_at || documents[0].updatedAt) : "暂无"}</strong></div></div><div className="mini-docs"><div className="section-label"><span>可用制度</span><span className="section-label__line" /></div>{documents.slice(0, 3).map((document) => <div className="mini-doc" key={document.id}><Icon name="file" size={16} /><span>{document.filename}</span><StatusPill tone={toneForStatus(document.status)}>{mapDocumentStatus(document.status)}</StatusPill></div>)}{documents.length === 0 ? <p className="muted-text">暂无文档，请先在第 1 步上传制度文件。</p> : null}</div></aside></div>
      </section>

      <section ref={(node) => { pageRefs.current.result = node; }} className="flow-page flow-page--full result-page" aria-labelledby="result-title">
        <div className="page-heading"><div><span className="eyebrow">第 3 步 / 完成闭环</span><h2 id="result-title">结果跟踪</h2><p>{result?.kind === "question" ? "回答已经生成，下面是结论和可核对的制度依据。" : "任务已进入跟踪区，按当前步骤继续处理即可。"}</p></div><PageMarker currentPage={currentPage} onChange={scrollToPage} hasResult={Boolean(result)} /></div>
        {!result ? <div className="result-empty card-surface"><span className="result-empty__number">03</span><h3>完成第 2 步后，结果会出现在这里</h3><p>你可以先选择一项制度问答或流程任务。</p><button type="button" className="secondary-button" onClick={() => scrollToPage("start")}>返回选择事项 <Icon name="arrow" size={16} /></button></div> : null}
        {result?.kind === "question" ? <QuestionResult result={result.response} logs={logs} onNewAction={resetFlow} /> : null}
        {result && result.kind !== "question" ? <TaskResult task={activeTask || result.task} logs={logs} busy={busy} onAdvance={advanceCurrentStep} onNewAction={resetFlow} onBack={() => scrollToPage("process")} apiConnected={apiConnected} /> : null}
      </section>
    </main>
  </div>;
}

function DocumentUpload({ uploadState, onUpload, documents }) {
  const inputRef = useRef(null);
  return <div className="upload-card"><div className="upload-card__top"><span className="eyebrow">制度知识库</span><span className="upload-card__count">{documents.length} 份</span></div><h3>补充制度文档</h3><p>上传 .md 或 .txt，解析后即可参与问答。</p><input ref={inputRef} type="file" accept=".md,.txt" hidden onChange={(event) => { onUpload(event.target.files?.[0]); event.target.value = ""; }} /><button type="button" className="upload-button" onClick={() => inputRef.current?.click()} disabled={uploadState.loading}><Icon name="upload" size={16} />{uploadState.loading ? "处理中…" : "选择文件上传"}</button>{uploadState.message ? <span className="upload-message">{uploadState.message}</span> : null}</div>;
}

function QuestionResult({ result, logs, onNewAction }) {
  return <div className="result-layout"><div className="answer-card card-surface"><div className="result-card__header"><div><StatusPill tone="success">已完成</StatusPill><h3>{mapIntent(result.intent)}</h3></div><span className="result-time">{formatDateTime(new Date().toISOString())}</span></div><div className="answer-body"><div className="answer-label">结论</div><p>{result.answer}</p></div>{result.sources?.length ? <div className="sources-block"><div className="section-label"><span>回答依据 · {result.sources.length} 条</span><span className="section-label__line" /></div><div className="source-grid">{result.sources.map((source) => <article className="source-card" key={`${source.document}-${source.chunk_id}`}><div className="source-card__top"><Icon name="file" size={16} /><strong>{source.document}</strong><span>{Math.round((source.score || 0) * 100)}%</span></div><p>{source.content}</p><small>片段 #{source.chunk_id}</small></article>)}</div></div> : <div className="empty-source">知识库没有返回匹配片段。你可以上传更具体的制度文件后再次检索。</div>}<div className="result-actions"><button type="button" className="secondary-button" onClick={onNewAction}>再处理一项 <Icon name="arrow" size={16} /></button></div></div><ExecutionLog logs={logs} /></div>;
}

function TaskResult({ task, logs, busy, onAdvance, onNewAction, onBack, apiConnected }) {
  if (!task) return <div className="result-empty card-surface"><h3>没有可跟踪的任务</h3><p>返回第 2 步选择一条任务。</p></div>;
  const completedCount = task.steps?.filter((step) => step.status === "success").length || 0;
  const progress = task.steps?.length ? Math.round((completedCount / task.steps.length) * 100) : 0;
  return <div className="result-layout"><div className="task-result card-surface"><div className="result-card__header"><div><StatusPill tone={toneForStatus(task.status)}>{mapTaskStatus(task.status)}</StatusPill><h3>{task.title}</h3></div><span className="result-time">任务 #{task.id}</span></div><div className="task-progress-meta"><span>流程进度</span><strong>{completedCount} / {task.steps?.length || 0} 步</strong><span>{progress}%</span></div><div className="progress-track"><span style={{ width: `${progress}%` }} /></div><div className="task-steps">{task.steps?.map((step, index) => { const isCurrent = task.status !== "success" && step.step_index === task.current_step_index; const isDone = step.status === "success"; return <div className={`task-step ${isDone ? "is-done" : ""} ${isCurrent ? "is-current" : ""}`} key={step.id || step.step_index}><span className="task-step__rail">{isDone ? <Icon name="check" size={15} /> : index + 1}</span><div className="task-step__content"><div><strong>{step.title}</strong><StatusPill tone={isDone ? "success" : isCurrent ? "info" : "neutral"}>{isDone ? "已完成" : isCurrent ? "当前步骤" : "待处理"}</StatusPill></div><p>{step.description}</p></div></div>; })}</div><div className="next-action"><div><span className="eyebrow">下一步操作</span><strong>{task.status === "success" ? "流程已完成，资料可以归档。" : `完成“${task.currentStep?.title || "当前步骤"}”后继续`}</strong><p>{task.status === "success" ? "这条任务已经形成完整闭环。" : task.currentStep?.description || "按当前步骤说明继续处理。"}</p></div>{task.status !== "success" ? <button type="button" className="primary-button" onClick={onAdvance} disabled={busy || !task.currentStep}>{busy ? "正在更新…" : "完成当前步骤"}<Icon name="check" size={17} /></button> : <span className="completed-mark"><Icon name="check" size={18} /> 已闭环</span>}</div><div className="result-actions"><button type="button" className="text-button" onClick={onBack}><Icon name="back" size={17} /> 返回修改</button><button type="button" className="secondary-button" onClick={onNewAction}>发起新事项 <Icon name="plus" size={16} /></button></div><span className="data-note">{apiConnected ? "后端接口已返回并保存到本地数据库。" : "当前为演示数据，重新连接后可切换到真实任务。"}</span></div><ExecutionLog logs={logs} /></div>;
}

const toolNameLabels = {
  rule_intent_classifier: "意图识别器",
  document_search_tool: "制度检索",
  retrieval_service: "知识库检索",
  "retrieval_service.retrieve": "知识库检索",
  rag_service: "智能回答",
  flow_template_tool: "流程模板",
  task_create_tool: "任务创建",
  task_status_tool: "任务状态",
};

const logStepLabels = {
  intent_detection: "识别需求",
  tool_call: "调用工具",
  tool_result: "返回结果",
  final_answer: "生成结果",
  rag_retrieval_and_answer: "检索并回答",
};

const logFieldLabels = {
  intent: "处理类型",
  query: "查询内容",
  top_k: "最多返回",
  result_count: "匹配数量",
  documents: "命中文档",
  matched_documents: "命中文档",
  matched_chunk_ids: "命中片段",
  source_documents: "引用文档",
  retrieved_chunk_count: "检索片段",
  answer_generated: "已生成回答",
  source_count: "依据数量",
  conversation_id: "会话编号",
  task_id: "任务编号",
  step_count: "步骤数量",
  flow_type: "流程类型",
  answer_preview: "回答摘要",
  tool_latencies: "处理耗时",
  queued: "已排队",
  ok: "处理成功",
};

const logValueLabels = {
  policy_qa: "制度问答",
  create_flow_task: "发起流程任务",
  query_task_status: "查询任务进度",
  reimbursement: "差旅报销",
  leave: "请假审批",
  purchase: "办公用品采购",
  onboarding: "新员工入职",
  success: "成功",
  failed: "失败",
  running: "处理中",
  pending: "等待中",
};

function parseLogPayload(rawValue) {
  if (!rawValue) return null;
  try {
    return JSON.parse(rawValue);
  } catch {
    return null;
  }
}

function translateLogValue(value) {
  if (typeof value === "boolean") return value ? "是" : "否";
  if (value === null || value === undefined || value === "") return "未记录";
  if (typeof value === "string") return logValueLabels[value] || value;
  if (Array.isArray(value)) return value.map((item) => translateLogValue(item)).join("、");
  if (typeof value === "object") {
    return Object.entries(value)
      .map(([key, nestedValue]) => `${logFieldLabels[key] || key}：${translateLogValue(nestedValue)}`)
      .join("；");
  }
  return String(value);
}

function logFieldLabel(key) {
  return logFieldLabels[key] || key;
}

function logToolLabel(toolName, stepName) {
  return toolNameLabels[toolName] || logStepLabels[stepName] || "系统处理";
}

function LogPayload({ rawValue }) {
  const payload = parseLogPayload(rawValue);
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return <p className="log-payload-text">{shortText(rawValue, 180)}</p>;
  }

  const entries = Object.entries(payload).slice(0, 4);
  return <div className="log-payload">{entries.map(([key, value]) => <div className="log-field" key={key}><span>{logFieldLabel(key)}</span><strong>{translateLogValue(value)}</strong></div>)}</div>;
}

function ExecutionLog({ logs }) {
  return <aside className="execution-card card-surface"><div className="execution-card__header"><div><span className="eyebrow">执行链路</span><h3>执行记录</h3></div><span>{logs.length} 条</span></div>{logs.length > 0 ? <div className="execution-list">{logs.slice(0, 8).map((log) => <div className="execution-item" key={log.id}><span className={`execution-dot execution-dot--${toneForStatus(log.status)}`} /><div className="execution-item__body"><div className="execution-item__title"><strong>{logToolLabel(log.tool_name, log.step_name)}</strong><span>{logStepLabels[log.step_name] || "系统处理"}</span></div>{log.step_name === "final_answer" ? <p className="log-payload-text">结果已生成</p> : <LogPayload rawValue={log.output_json} />}<small>{formatDateTime(log.created_at)} · {log.latency_ms !== null && log.latency_ms !== undefined ? `${log.latency_ms} 毫秒` : "耗时未记录"}</small></div></div>)}</div> : <div className="muted-empty">完成一次真实处理后，执行链路会显示在这里。</div>}</aside>;
}

function EmptyState({ title, text }) {
  return <div className="empty-state"><strong>{title}</strong><p>{text}</p></div>;
}

export default App;
