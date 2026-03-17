from django.urls import path
from .views import CommentListCreate, CommentDetail, RatingListCreate, RatingDetail
from .health import health, metrics
urlpatterns = [
    path('comments/', CommentListCreate.as_view()),
    path('comments/<int:pk>/', CommentDetail.as_view()),
    path('ratings/', RatingListCreate.as_view()),
    path('ratings/<int:pk>/', RatingDetail.as_view()),
    path('health/', health),
    path('metrics/', metrics),
]
