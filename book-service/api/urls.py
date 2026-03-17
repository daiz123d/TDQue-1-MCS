from django.urls import path
from .views import BookListCreate, BookDetail, decrement_stock
from .health import health, metrics
urlpatterns = [
    path('books/', BookListCreate.as_view()),
    path('books/<int:pk>/', BookDetail.as_view()),
    path('books/<int:pk>/decrement/', decrement_stock),
    path('health/', health),
    path('metrics/', metrics),
]
