FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN python manage.py makemigrations api && python manage.py migrate --noinput
EXPOSE 8005
CMD ["gunicorn", "--bind", "0.0.0.0:8005", "book_service.wsgi:application"]
