from django.urls import path
from .views import LogListCreate, LogDetail
from .health import health, metrics
urlpatterns = [
    path('logs/', LogListCreate.as_view()),
    path('logs/<int:pk>/', LogDetail.as_view()),
    path('health/', health),
    path('metrics/', metrics),
]
