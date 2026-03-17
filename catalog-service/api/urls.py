from django.urls import path
from .views import CategoryListCreate, CategoryDetail
from .health import health, metrics
urlpatterns = [
    path('categories/', CategoryListCreate.as_view()),
    path('categories/<int:pk>/', CategoryDetail.as_view()),
    path('health/', health),
    path('metrics/', metrics),
]
