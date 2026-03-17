from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Manager

@api_view(['GET'])
def health(request):
    return Response({'status': 'ok', 'service': 'manager-service'})

@api_view(['GET'])
def metrics(request):
    return Response({'managers': Manager.objects.count()})
