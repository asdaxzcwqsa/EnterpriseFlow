import logging
from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlmodel import Session, select

from app.models import FlowTask, TaskStep
from app.tools.flow_template_tool import FlowTemplateTool

logger = logging.getLogger(__name__)


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class TaskService:
    """Creates tasks and advances workflow steps in a predictable way."""

    def __init__(self) -> None:
        self.flow_template_tool = FlowTemplateTool()

    def create_task(self, session: Session, flow_type: str, title: str | None) -> FlowTask:
        template = self.flow_template_tool.get_template(flow_type)
        task_title = title or template["title"]
        logger.info("Creating task: flow_type=%s title=%s", flow_type, task_title)

        task = FlowTask(
            title=task_title,
            flow_type=template["flow_type"],
            status="running",
            current_step_index=0,
            updated_at=utc_now(),
        )
        session.add(task)
        session.commit()
        session.refresh(task)

        for index, step in enumerate(template["steps"]):
            session.add(
                TaskStep(
                    task_id=task.id,
                    step_index=index,
                    title=step["title"],
                    description=step["description"],
                    status="running" if index == 0 else "pending",
                )
            )

        session.commit()
        session.refresh(task)
        return task

    def get_task(self, session: Session, task_id: int) -> tuple[FlowTask, list[TaskStep]]:
        task = session.get(FlowTask, task_id)
        if not task:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="任务不存在。",
            )

        steps = session.exec(
            select(TaskStep)
            .where(TaskStep.task_id == task_id)
            .order_by(TaskStep.step_index)
        ).all()
        return task, steps

    def list_tasks(self, session: Session) -> list[FlowTask]:
        return session.exec(select(FlowTask).order_by(FlowTask.created_at.desc())).all()

    def update_task_step(
        self, session: Session, task_id: int, step_index: int, status_value: str
    ) -> tuple[FlowTask, list[TaskStep]]:
        if status_value != "success":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="当前阶段只支持将步骤更新为 success。",
            )

        task, steps = self.get_task(session, task_id)
        if task.status == "success":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="该任务已经完成，不能重复推进。",
            )

        if step_index != task.current_step_index:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="请按当前步骤顺序推进任务，不能跳过当前步骤。",
            )

        current_step = next((step for step in steps if step.step_index == step_index), None)
        if not current_step:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="步骤不存在。",
            )

        if current_step.status == "success":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="当前步骤已经完成，不能重复提交。",
            )

        current_step.status = "success"
        session.add(current_step)

        next_step = next((step for step in steps if step.step_index == step_index + 1), None)
        if next_step:
            if next_step.status == "pending":
                next_step.status = "running"
                session.add(next_step)
            task.current_step_index = next_step.step_index
            task.status = "running"
        else:
            task.current_step_index = step_index
            task.status = "success"

        task.updated_at = utc_now()
        session.add(task)
        session.commit()
        logger.info("Task %s advanced to step %s", task.id, task.current_step_index)
        return self.get_task(session, task_id)

    def get_task_status(self, session: Session, task_id: int) -> dict:
        task, steps = self.get_task(session, task_id)
        current_step = next(
            (
                step
                for step in steps
                if step.step_index == task.current_step_index and step.status != "success"
            ),
            None,
        )
        next_step = None
        if task.status != "success":
            next_step = next(
                (step for step in steps if step.step_index == task.current_step_index + 1),
                None,
            )
            if current_step is None:
                current_step = next((step for step in steps if step.status == "running"), None)
                if current_step:
                    next_step = next(
                        (
                            step
                            for step in steps
                            if step.step_index == current_step.step_index + 1
                        ),
                        None,
                    )

        return {
            "task_id": task.id,
            "title": task.title,
            "flow_type": task.flow_type,
            "status": task.status,
            "current_step_index": task.current_step_index,
            "current_step": current_step,
            "next_step": next_step,
        }
