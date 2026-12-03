from fastapi import APIRouter

from app.api.v1.endpoints import (
    admin,
    analytics,
    assessments,
    auth,
    counselors,
    explanations,
    notifications,
    questions,
    recommendations,
    reports,
    students,
    workspace,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(students.router)
api_router.include_router(assessments.router)
api_router.include_router(questions.router)
api_router.include_router(recommendations.router)
api_router.include_router(explanations.router)
api_router.include_router(counselors.router)
api_router.include_router(reports.router)
api_router.include_router(notifications.router)
api_router.include_router(analytics.router)
api_router.include_router(admin.router)
api_router.include_router(workspace.router)
