from rest_framework.decorators import api_view
from rest_framework.response import Response
from .models import Cart, CartItem

@api_view(['GET'])
def health(request):
    return Response({'status': 'ok', 'service': 'cart-service'})

@api_view(['GET'])
def metrics(request):
    return Response({'carts': Cart.objects.count(), 'cart_items': CartItem.objects.count()})
