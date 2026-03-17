from rest_framework import generics
from .models import Customer
from .serializers import CustomerSerializer
from .messaging import publish_event


def log_event(level, message):
    publish_event("log.create", {
        "service": "customer-service",
        "level": level,
        "message": message
    })


class CustomerListCreate(generics.ListCreateAPIView):
    queryset = Customer.objects.all()
    serializer_class = CustomerSerializer

    def perform_create(self, serializer):
        customer = serializer.save()
        publish_event("customer.created", {
            "customer_id": customer.id,
            "name": customer.name,
            "email": customer.email
        })
        log_event("INFO", f"Customer created: {customer.name} (id={customer.id})")


class CustomerDetail(generics.RetrieveUpdateDestroyAPIView):
    queryset = Customer.objects.all()
    serializer_class = CustomerSerializer
