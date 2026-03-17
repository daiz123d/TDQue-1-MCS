from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Comment, Rating

@api_view(['GET'])
def health(request):
    return Response({'status': 'ok', 'service': 'comment-rate-service'})

@api_view(['GET'])
def metrics(request):
    return Response({'comments': Comment.objects.count(), 'ratings': Rating.objects.count()})
