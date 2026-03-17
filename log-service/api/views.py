from rest_framework import generics
from .models import LogEntry
from .serializers import LogEntrySerializer


class LogListCreate(generics.ListCreateAPIView):
    queryset = LogEntry.objects.all()
    serializer_class = LogEntrySerializer

    def get_queryset(self):
        qs = LogEntry.objects.all()
        service = self.request.query_params.get('service')
        level = self.request.query_params.get('level')
        if service:
            qs = qs.filter(service=service)
        if level:
            qs = qs.filter(level=level)
        return qs


class LogDetail(generics.RetrieveDestroyAPIView):
    queryset = LogEntry.objects.all()
    serializer_class = LogEntrySerializer
