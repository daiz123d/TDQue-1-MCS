from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import register, validate_token, health, metrics, LoginView

urlpatterns = [
    path('auth/register/', register),
    path('auth/login/', LoginView.as_view()),
    path('auth/token/refresh/', TokenRefreshView.as_view()),
    path('auth/validate/', validate_token),
    path('health/', health),
    path('metrics/', metrics),
]
