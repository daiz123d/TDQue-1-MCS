from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Payment

@api_view(['GET'])
def health(request):
    return Response({'status': 'ok', 'service': 'payment-service'})

@api_view(['GET'])
def metrics(request):
    return Response({'payments': Payment.objects.count()})
