from django.urls import path
from .views import OrderListCreate, OrderDetail, OrderItemListCreate, OrderItemDetail
from .health import health, metrics
urlpatterns = [
    path('orders/', OrderListCreate.as_view()),
    path('orders/<int:pk>/', OrderDetail.as_view()),
    path('order-items/', OrderItemListCreate.as_view()),
    path('order-items/<int:pk>/', OrderItemDetail.as_view()),
    path('health/', health),
    path('metrics/', metrics),
]
