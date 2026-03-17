from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from .models import Order, OrderItem
from .serializers import OrderSerializer, OrderCreateSerializer, OrderItemSerializer
from .messaging import publish_event


def log_event(level, message):
    publish_event("log.create", {
        "service": "order-service", "level": level, "message": message
    })


def get_request_role(request):
    return (request.headers.get('X-User-Role') or '').strip().lower()


def get_request_user_id(request):
    raw = (request.headers.get('X-User-Id') or '').strip()
    try:
        return int(raw)
    except (TypeError, ValueError):
        return None


class OrderListCreate(generics.ListCreateAPIView):
    queryset = Order.objects.all()

    def get_serializer_class(self):
        if self.request.method == 'POST':
            return OrderCreateSerializer
        return OrderSerializer

    def get_queryset(self):
        queryset = Order.objects.all().order_by('-id')
        role = get_request_role(self.request)
        if role != 'customer':
            return queryset

        user_id = get_request_user_id(self.request)
        if user_id is None:
            return Order.objects.none()
        return queryset.filter(customer_id=user_id)

    def perform_create(self, serializer):
        role = get_request_role(self.request)
        if role == 'customer':
            user_id = get_request_user_id(self.request)
            if user_id is None:
                raise ValidationError('Missing X-User-Id for customer request.')
            order = serializer.save(customer_id=user_id)
        else:
            order = serializer.save()

        order.saga_state = 'payment_pending'
        order.save(update_fields=['saga_state'])
        publish_event("payment.reserve", {
            "order_id": order.id,
            "amount": str(order.total_price),
            "method": order.payment_method,
            "simulate_fail": order.simulate_payment_fail
        })
        log_event("INFO", f"Order#{order.id} created, saga started for customer={order.customer_id}")


class OrderDetail(generics.RetrieveUpdateDestroyAPIView):
    queryset = Order.objects.all()
    serializer_class = OrderSerializer

    def get_queryset(self):
        queryset = Order.objects.all()
        role = get_request_role(self.request)
        if role != 'customer':
            return queryset

        user_id = get_request_user_id(self.request)
        if user_id is None:
            return Order.objects.none()
        return queryset.filter(customer_id=user_id)


class OrderItemListCreate(generics.ListCreateAPIView):
    queryset = OrderItem.objects.all()
    serializer_class = OrderItemSerializer

    def get_queryset(self):
        queryset = OrderItem.objects.all()
        role = get_request_role(self.request)
        if role != 'customer':
            return queryset

        user_id = get_request_user_id(self.request)
        if user_id is None:
            return OrderItem.objects.none()
        return queryset.filter(order__customer_id=user_id)


class OrderItemDetail(generics.RetrieveUpdateDestroyAPIView):
    queryset = OrderItem.objects.all()
    serializer_class = OrderItemSerializer

    def get_queryset(self):
        queryset = OrderItem.objects.all()
        role = get_request_role(self.request)
        if role != 'customer':
            return queryset

        user_id = get_request_user_id(self.request)
        if user_id is None:
            return OrderItem.objects.none()
        return queryset.filter(order__customer_id=user_id)
