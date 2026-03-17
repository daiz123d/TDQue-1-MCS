from django.urls import path
from .views import ShipmentListCreate, ShipmentDetail
from .health import health, metrics
urlpatterns = [
    path('shipments/', ShipmentListCreate.as_view()),
    path('shipments/<int:pk>/', ShipmentDetail.as_view()),
    path('health/', health),
    path('metrics/', metrics),
]
