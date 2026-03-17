from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Order

@api_view(['GET'])
def health(request):
    return Response({'status': 'ok', 'service': 'order-service'})

@api_view(['GET'])
def metrics(request):
    return Response({
        'orders': Order.objects.count(),
        'pending': Order.objects.filter(status='pending').count(),
        'confirmed': Order.objects.filter(status='confirmed').count(),
        'cancelled': Order.objects.filter(status='cancelled').count(),
    })
