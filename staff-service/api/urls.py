from django.urls import path
from .views import StaffListCreate, StaffDetail
from .health import health, metrics

urlpatterns = [
    path('staff/', StaffListCreate.as_view()),
    path('staff/<int:pk>/', StaffDetail.as_view()),
    path('health/', health),
    path('metrics/', metrics),
]
