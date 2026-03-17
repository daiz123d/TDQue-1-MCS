from django.urls import path
from .views import PaymentListCreate, PaymentDetail
from .health import health, metrics
urlpatterns = [
    path('payments/', PaymentListCreate.as_view()),
    path('payments/<int:pk>/', PaymentDetail.as_view()),
    path('health/', health),
    path('metrics/', metrics),
]
