"""
Tests for Project Autonomia Multi-Agent Orchestrator & Approval Gates with Custom Team.
"""

import pytest
from backend.app.database.session import AsyncSessionLocal, init_db
from backend.app.database.models import ProjectModel, TaskModel
from backend.app.engine.orchestrator import GLOBAL_ORCHESTRATOR
from sqlalchemy import delete

@pytest.mark.asyncio
async def test_ceo_command_orchestration():
    await init_db()
    prompt = "Create a YouTube video explaining UiPath Document Understanding"
    res = await GLOBAL_ORCHESTRATOR.create_project_from_ceo_prompt(prompt)
    project_id = res["project_id"]

    try:
        assert "project_id" in res
        assert res["title"] == prompt
        assert res["status"] == "in_progress"
        assert res["tasks_count"] == 7
    finally:
        async with AsyncSessionLocal() as session:
            await session.execute(delete(TaskModel).where(TaskModel.project_id == project_id))
            await session.execute(delete(ProjectModel).where(ProjectModel.id == project_id))
            await session.commit()


@pytest.mark.asyncio
async def test_orchestrator_records_actual_llm_telemetry_without_fabrication(monkeypatch):
    """Verifies orchestrator logs actual LLM usage (or None/0 for non-LLM agents) instead of hardcoded 950 tokens."""
    import uuid
    from sqlalchemy import select
    from backend.app.database.workforce_models import WorkforceTaskTelemetryModel, WorkforceTaskEvaluationModel
    from backend.app.database.models import AgentMessageModel

    await init_db()
    proj_id = f"proj_telem_{uuid.uuid4().hex[:6]}"
    t_non_llm = f"{proj_id}_t1_research"
    t_llm = f"{proj_id}_t2_script"

    # When no sources are retrieved, Jiya must NOT invoke the LLM (llm_usage stays None)
    jiya = GLOBAL_ORCHESTRATOR.registry.get_agent("jiya_research")

    async def _empty_retrieve(topic):
        return [], ["mocked offline"]

    monkeypatch.setattr(jiya.research_service.retriever, "retrieve", _empty_retrieve)
    jiya_res = await jiya.run({"topic": "UiPath Queues"})
    assert jiya_res["llm_usage"] is None
    assert jiya_res["data"]["verified"] is False
    assert jiya_res["data"]["documentation_refs"] == []

    # Heuristic-backed LLM agent (shrinithi_script) must report heuristic-offline with 0 tokens
    shrinithi = GLOBAL_ORCHESTRATOR.registry.get_agent("shrinithi_script")
    shrinithi_res = await shrinithi.run({"prompt": "UiPath Queues"})
    assert shrinithi_res["llm_usage"] is not None
    assert shrinithi_res["llm_usage"]["model_name"] == "heuristic-offline"
    assert shrinithi_res["llm_usage"]["prompt_tokens"] == 0
    assert shrinithi_res["llm_usage"]["completion_tokens"] == 0
    assert shrinithi_res["llm_usage"]["cost_usd"] == 0.0

    # End-to-end orchestrator telemetry write for both tasks
    async with AsyncSessionLocal() as session:
        session.add(ProjectModel(id=proj_id, title="Telemetry Test", status="in_progress", target_platform="youtube"))
        session.add(TaskModel(
            id=t_non_llm, project_id=proj_id, title="Research", department="Documentation & Campus",
            assigned_agent_id="jiya_research", status="pending", permission_level=1,
            dependencies=[], input_data={"topic": "UiPath"}, output_data={}
        ))
        session.add(TaskModel(
            id=t_llm, project_id=proj_id, title="Script", department="Media & Creative",
            assigned_agent_id="shrinithi_script", status="pending", permission_level=2,
            dependencies=[t_non_llm], input_data={"prompt": "UiPath"}, output_data={}
        ))
        await session.commit()

    try:
        await GLOBAL_ORCHESTRATOR.run_project_pipeline(proj_id)
        async with AsyncSessionLocal() as session:
            r1 = (await session.execute(
                select(WorkforceTaskTelemetryModel).where(WorkforceTaskTelemetryModel.task_id == t_non_llm)
            )).scalar_one()
            assert r1.model_name is None
            assert r1.prompt_tokens == 0
            assert r1.completion_tokens == 0
            assert r1.cost_usd == 0.0

            r2 = (await session.execute(
                select(WorkforceTaskTelemetryModel).where(WorkforceTaskTelemetryModel.task_id == t_llm)
            )).scalar_one()
            assert r2.model_name == "heuristic-offline"
            assert r2.prompt_tokens == 0
            assert r2.completion_tokens == 0
            assert r2.cost_usd == 0.0
    finally:
        async with AsyncSessionLocal() as session:
            await session.execute(delete(WorkforceTaskTelemetryModel).where(WorkforceTaskTelemetryModel.project_id == proj_id))
            await session.execute(delete(WorkforceTaskEvaluationModel).where(WorkforceTaskEvaluationModel.task_id.in_([t_non_llm, t_llm])))
            await session.execute(delete(AgentMessageModel).where(AgentMessageModel.project_id == proj_id))
            await session.execute(delete(TaskModel).where(TaskModel.project_id == proj_id))
            await session.execute(delete(ProjectModel).where(ProjectModel.id == proj_id))
            await session.commit()
