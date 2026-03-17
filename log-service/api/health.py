from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import LogEntry

@api_view(['GET'])
def health(request):
    return Response({'status': 'ok', 'service': 'log-service'})

@api_view(['GET'])
def metrics(request):
    return Response({'logs': LogEntry.objects.count()})
