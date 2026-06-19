from sqlmodel import Session

from app.models import FlowTask
from app.services.task_service import TaskService


class TaskStatusTool:
    """Reads workflow task progress and suggested next step."""

    def __init__(self) -> None:
        self.task_service = TaskService()

    def run(
        self,
        session: Session,
        task_id: int | None = None,
        flow_type: str | None = None,
    ) -> dict:
        if task_id is None:
            tasks = self.task_service.list_tasks(session)
            if flow_type:
                tasks = [task for task in tasks if task.flow_type == flow_type]
            if not tasks:
                return {}
            selected_task = tasks[0]
            task_id = selected_task.id

        return self.task_service.get_task_status(session, task_id)
