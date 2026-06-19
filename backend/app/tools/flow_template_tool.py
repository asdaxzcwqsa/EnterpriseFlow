from fastapi import HTTPException, status


FLOW_TEMPLATES = {
    "reimbursement": {
        "flow_type": "reimbursement",
        "title": "差旅报销流程",
        "steps": [
            {"title": "准备报销材料", "description": "整理出差申请单、交通票据、酒店发票和费用说明等报销材料。"},
            {"title": "提交报销申请", "description": "在系统中填写报销单，并上传相关附件。"},
            {"title": "主管审批", "description": "等待直属主管审核出差真实性和费用合理性。"},
            {"title": "财务复核与打款", "description": "财务复核票据后完成付款流程。"},
        ],
    },
    "leave": {
        "flow_type": "leave",
        "title": "请假审批流程",
        "steps": [
            {"title": "填写请假申请", "description": "填写请假类型、时间、原因和工作交接安排。"},
            {"title": "直属主管审批", "description": "由直属主管确认请假安排是否合理。"},
            {"title": "部门负责人或人力备案", "description": "长假或特殊假期需进一步审批并由人力备案。"},
        ],
    },
    "purchase": {
        "flow_type": "purchase",
        "title": "办公用品采购流程",
        "steps": [
            {"title": "提交采购申请", "description": "填写采购物品、数量、预算和使用用途。"},
            {"title": "审批采购预算", "description": "根据预算金额进入主管、部门负责人或行政财务审批。"},
            {"title": "行政统一采购", "description": "由行政同事进行比价并完成下单。"},
            {"title": "到货验收", "description": "确认物品数量、型号和质量并完成签收。"},
        ],
    },
    "onboarding": {
        "flow_type": "onboarding",
        "title": "新员工入职流程",
        "steps": [
            {"title": "提交入职材料", "description": "提交身份证、学历证明、银行卡信息和紧急联系人信息。"},
            {"title": "完成报到签约", "description": "由人力资源完成资料核验、合同签署和工牌发放。"},
            {"title": "账号与设备开通", "description": "由 IT 开通邮箱、办公系统权限并发放设备。"},
            {"title": "完成入职培训", "description": "完成企业文化、信息安全和岗位培训。"},
        ],
    },
}


class FlowTemplateTool:
    """Loads built-in workflow templates for task creation."""

    def get_template(self, flow_type: str) -> dict:
        template = FLOW_TEMPLATES.get(flow_type)
        if not template:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="不支持的 flow_type，可选值为 reimbursement / leave / purchase / onboarding。",
            )
        return template
