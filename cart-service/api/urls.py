from django.urls import path
from .views import CartListCreate, CartDetail, CartItemListCreate, CartItemDetail
from .health import health, metrics
urlpatterns = [
    path('carts/', CartListCreate.as_view()),
    path('carts/<int:pk>/', CartDetail.as_view()),
    path('cart-items/', CartItemListCreate.as_view()),
    path('cart-items/<int:pk>/', CartItemDetail.as_view()),
    path('health/', health),
    path('metrics/', metrics),
]
