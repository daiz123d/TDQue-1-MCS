from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Shipment

@api_view(['GET'])
def health(request):
    return Response({'status': 'ok', 'service': 'ship-service'})

@api_view(['GET'])
def metrics(request):
    return Response({'shipments': Shipment.objects.count()})
