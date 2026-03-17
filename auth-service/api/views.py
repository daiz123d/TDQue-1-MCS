from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import AccessToken
from rest_framework_simplejwt.views import TokenObtainPairView
from .serializers import RegisterSerializer, UserSerializer, CustomTokenObtainPairSerializer

User = get_user_model()

class LoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

@api_view(['POST'])
@permission_classes([AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        return Response(UserSerializer(user).data, status=status.HTTP_201_CREATED)

    username = request.data.get('username')
    if username and User.objects.filter(username=username).exists():
        user = User.objects.get(username=username)
        return Response(UserSerializer(user).data, status=status.HTTP_200_OK)

    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
@permission_classes([AllowAny])
def validate_token(request):
    auth_header = request.headers.get('Authorization', '')
    if not auth_header.startswith('Bearer '):
        return Response({'detail': 'Missing Bearer token.'}, status=status.HTTP_401_UNAUTHORIZED)

    token = auth_header.split(' ', 1)[1].strip()
    try:
        access = AccessToken(token)
    except Exception:
        return Response({'detail': 'Invalid token.'}, status=status.HTTP_401_UNAUTHORIZED)

    role = access.get('role')
    required_roles = request.headers.get('X-Required-Roles', '')
    if required_roles:
        allowed = [r.strip() for r in required_roles.split(',') if r.strip()]
        if role not in allowed:
            return Response({'detail': 'Forbidden for role.'}, status=status.HTTP_403_FORBIDDEN)

    response = Response({
        'user_id': access.get('user_id'),
        'username': access.get('username'),
        'role': role,
        'display_name': access.get('display_name')
    }, status=status.HTTP_200_OK)
    response['X-User-Role'] = role or ''
    response['X-User-Id'] = str(access.get('user_id') or '')
    response['X-Username'] = str(access.get('username') or '')
    return response

@api_view(['GET'])
@permission_classes([AllowAny])
def health(request):
    return Response({'status': 'ok', 'service': 'auth-service'})

@api_view(['GET'])
@permission_classes([AllowAny])
def metrics(request):
    return Response({'users': User.objects.count()})
