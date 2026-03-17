from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Customer

@api_view(['GET'])
def health(request):
    return Response({'status': 'ok', 'service': 'customer-service'})

@api_view(['GET'])
def metrics(request):
    return Response({'customers': Customer.objects.count()})
