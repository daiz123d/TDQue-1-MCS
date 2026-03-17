from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Staff

@api_view(['GET'])
def health(request):
    return Response({'status': 'ok', 'service': 'staff-service'})

@api_view(['GET'])
def metrics(request):
    return Response({'staff': Staff.objects.count()})
