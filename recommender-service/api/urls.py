from django.urls import path
from .views import recommend
from .health import health, metrics
urlpatterns = [
    path('recommend/', recommend),
    path('health/', health),
    path('metrics/', metrics),
]
