from fastapi import APIRouter, Depends
from sqlmodel import Session

from app.database import get_session
from app.schemas import (
    CompleteTaskStepResponse,
    CreateTaskRequest,
    FlowTaskDetailResponse,
    FlowTaskListResponse,
    FlowTaskRead,
    TaskStatusResponse,
    TaskStepRead,
)
from app.services.task_service import TaskService

router = APIRouter()
task_service = TaskService()


@router.post("", response_model=FlowTaskDetailResponse)
@router.post("/", response_model=FlowTaskDetailResponse)
def create_task(
    request: CreateTaskRequest,
    session: Session = Depends(get_session),
) -> FlowTaskDetailResponse:
    task = task_service.create_task(session, request.flow_type, request.title)
    task, steps = task_service.get_task(session, task.id)
    return FlowTaskDetailResponse(
        task=FlowTaskRead.model_validate(task),
        steps=[TaskStepRead.model_validate(step) for step in steps],
    )


@router.get("", response_model=FlowTaskListResponse)
@router.get("/", response_model=FlowTaskListResponse)
def list_tasks(session: Session = Depends(get_session)) -> FlowTaskListResponse:
    return FlowTaskListResponse(
        items=[FlowTaskRead.model_validate(task) for task in task_service.list_tasks(session)]
    )


@router.get("/{task_id}", response_model=FlowTaskDetailResponse)
def get_task(task_id: int, session: Session = Depends(get_session)) -> FlowTaskDetailResponse:
    task, steps = task_service.get_task(session, task_id)
    return FlowTaskDetailResponse(
        task=FlowTaskRead.model_validate(task),
        steps=[TaskStepRead.model_validate(step) for step in steps],
    )


@router.post("/{task_id}/steps/{step_index}/complete", response_model=CompleteTaskStepResponse)
def complete_task_step(
    task_id: int,
    step_index: int,
    session: Session = Depends(get_session),
) -> CompleteTaskStepResponse:
    task, steps = task_service.update_task_step(session, task_id, step_index, "success")
    return CompleteTaskStepResponse(
        task=FlowTaskRead.model_validate(task),
        steps=[TaskStepRead.model_validate(step) for step in steps],
        message="步骤已完成，任务状态已更新。",
    )


@router.get("/{task_id}/status", response_model=TaskStatusResponse)
def get_task_status(
    task_id: int, session: Session = Depends(get_session)
) -> TaskStatusResponse:
    status_result = task_service.get_task_status(session, task_id)
    current_step = status_result["current_step"]
    next_step = status_result["next_step"]
    return TaskStatusResponse(
        task_id=status_result["task_id"],
        title=status_result["title"],
        flow_type=status_result["flow_type"],
        status=status_result["status"],
        current_step_index=status_result["current_step_index"],
        current_step=TaskStepRead.model_validate(current_step) if current_step else None,
        next_step=TaskStepRead.model_validate(next_step) if next_step else None,
    )
