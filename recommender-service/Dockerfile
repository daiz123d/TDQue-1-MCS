FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN python manage.py makemigrations api && python manage.py migrate --noinput
EXPOSE 8011
CMD ["gunicorn", "--bind", "0.0.0.0:8011", "recommender_service.wsgi:application"]
