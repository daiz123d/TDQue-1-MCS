import json
import os
import time
import pika

RABBITMQ_URL = os.environ.get('RABBITMQ_URL', 'amqp://guest:guest@rabbitmq:5672/')
EVENT_EXCHANGE = os.environ.get('EVENT_EXCHANGE', 'bookstore.events')


def _connect():
    params = pika.URLParameters(RABBITMQ_URL)
    params.heartbeat = 30
    params.blocked_connection_timeout = 30
    return pika.BlockingConnection(params)


def publish_event(routing_key, payload):
    body = json.dumps(payload, ensure_ascii=False).encode('utf-8')
    while True:
        try:
            conn = _connect()
            ch = conn.channel()
            ch.exchange_declare(exchange=EVENT_EXCHANGE, exchange_type='topic', durable=True)
            ch.basic_publish(
                exchange=EVENT_EXCHANGE,
                routing_key=routing_key,
                body=body,
                properties=pika.BasicProperties(content_type='application/json', delivery_mode=2),
            )
            conn.close()
            return
        except Exception:
            time.sleep(2)


def consume(queue, routing_keys, handler):
    while True:
        try:
            conn = _connect()
            ch = conn.channel()
            ch.exchange_declare(exchange=EVENT_EXCHANGE, exchange_type='topic', durable=True)
            ch.queue_declare(queue=queue, durable=True)
            for key in routing_keys:
                ch.queue_bind(exchange=EVENT_EXCHANGE, queue=queue, routing_key=key)
            ch.basic_qos(prefetch_count=1)

            def on_message(ch, method, properties, body):
                try:
                    payload = json.loads(body.decode('utf-8'))
                except Exception:
                    payload = {}
                try:
                    handler(method.routing_key, payload)
                    ch.basic_ack(delivery_tag=method.delivery_tag)
                except Exception:
                    ch.basic_nack(delivery_tag=method.delivery_tag, requeue=False)

            ch.basic_consume(queue=queue, on_message_callback=on_message)
            ch.start_consuming()
        except Exception:
            time.sleep(3)
