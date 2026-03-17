from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Book

@api_view(['GET'])
def health(request):
    return Response({'status': 'ok', 'service': 'book-service'})

@api_view(['GET'])
def metrics(request):
    total_stock = sum(Book.objects.values_list('stock', flat=True)) if Book.objects.exists() else 0
    return Response({'books': Book.objects.count(), 'total_stock': total_stock})
