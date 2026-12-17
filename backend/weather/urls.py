from django.urls import path
from . import views

urlpatterns = [
    path('health/', views.health_check, name='health-check'),
    path('current/', views.current_weather, name='current-weather'),
]