from django.urls import path
from .views import ManagerListCreate, ManagerDetail
from .health import health, metrics
urlpatterns = [
    path('managers/', ManagerListCreate.as_view()),
    path('managers/<int:pk>/', ManagerDetail.as_view()),
    path('health/', health),
    path('metrics/', metrics),
]
