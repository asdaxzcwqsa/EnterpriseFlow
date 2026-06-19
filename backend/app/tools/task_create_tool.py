from sqlmodel import Session

from app.services.task_service import TaskService


class TaskCreateTool:
    """Creates workflow tasks from a resolved flow type."""

    def __init__(self) -> None:
        self.task_service = TaskService()

    def run(self, session: Session, flow_type: str, title: str | None = None) -> dict:
        task = self.task_service.create_task(session, flow_type=flow_type, title=title)
        task, steps = self.task_service.get_task(session, task.id)
        return {
            "task": task,
            "steps": steps,
        }
