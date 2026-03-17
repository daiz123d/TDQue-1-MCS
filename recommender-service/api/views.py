import requests
import random
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.conf import settings


@api_view(['GET'])
def recommend(request):
    """
    Simple rule-based recommender.
    Query params:
      - category_id (int): filter books by category
      - limit (int): number of books to return (default 5)
    Returns a list of books fetched from book-service filtered by category.
    """
    category_id = request.query_params.get('category_id', None)
    limit = int(request.query_params.get('limit', 5))

    try:
        params = {}
        if category_id:
            params['category_id'] = category_id
        resp = requests.get(f"{settings.BOOK_SERVICE_URL}/books/", params=params, timeout=5)
        books = resp.json()
    except Exception as e:
        return Response({'error': f'Could not fetch books: {str(e)}'}, status=503)

    # Simple shuffle to simulate personalised recommendations
    random.shuffle(books)
    return Response({
        'recommendations': books[:limit],
        'total': len(books)
    })
