from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Category

@api_view(['GET'])
def health(request):
    return Response({'status': 'ok', 'service': 'catalog-service'})

@api_view(['GET'])
def metrics(request):
    return Response({'categories': Category.objects.count()})
