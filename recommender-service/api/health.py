from rest_framework.decorators import api_view
from rest_framework.response import Response

@api_view(['GET'])
def health(request):
    return Response({'status': 'ok', 'service': 'recommender-service'})

@api_view(['GET'])
def metrics(request):
    return Response({'recommendations': 0})
