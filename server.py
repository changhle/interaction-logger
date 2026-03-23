import os
import json
import csv
from http.server import HTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

LOG_DIR = 'server_logs'
os.makedirs(LOG_DIR, exist_ok=True)

class LogHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(200, "ok")
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == '/api/logs':
            query = parse_qs(parsed.query)
            coder = query.get('coderId', [''])[0]
            participant = query.get('participantId', [''])[0]
            version = query.get('version', [''])[0]

            if not coder or not participant or not version:
                self.send_response(400)
                self.end_headers()
                self.wfile.write(b'Missing parameters')
                return

            base_filename = f'{coder}_P{participant}_{version}'
            json_path = os.path.join(LOG_DIR, f'{base_filename}.json')
            csv_path = os.path.join(LOG_DIR, f'{base_filename}.csv')

            events = []
            if os.path.exists(json_path):
                with open(json_path, 'r', encoding='utf-8') as f:
                    try:
                        data = json.load(f)
                        events = data.get('events', [])
                    except json.JSONDecodeError:
                        pass
            elif os.path.exists(csv_path):
                # parse csv if json does not exist
                with open(csv_path, 'r', encoding='utf-8') as f:
                    reader = csv.DictReader(f)
                    for row in reader:
                        event = {
                            "id": row.get("id", ""),
                            "timestamp": float(row.get("timestamp", 0) or 0),
                            "event": row.get("event", ""),
                            "label": row.get("label", ""),
                            "category": row.get("category", ""),
                            "color": row.get("color", ""),
                            "memo": row.get("memo", ""),
                            "coderId": row.get("coderId", ""),
                            "createdAt": row.get("createdAt", "")
                        }
                        events.append(event)

            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'events': events}).encode('utf-8'))
            return
        
        super().do_GET()

    def do_POST(self):
        if self.path == '/api/logs':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            try:
                data = json.loads(post_data)
            except:
                self.send_response(400)
                self.end_headers()
                self.wfile.write(b'Invalid JSON')
                return

            coder = data.get('coderId')
            participant = data.get('participantId')
            version = data.get('version')
            events = data.get('events', [])

            if not coder or not participant or not version:
                self.send_response(400)
                self.end_headers()
                self.wfile.write(b'Missing parameters')
                return

            base_filename = f'{coder}_P{participant}_{version}'
            json_path = os.path.join(LOG_DIR, f'{base_filename}.json')
            csv_path = os.path.join(LOG_DIR, f'{base_filename}.csv')

            # Save JSON
            with open(json_path, 'w', encoding='utf-8') as f:
                json.dump(data, f, ensure_ascii=False, indent=2)

            # Save CSV
            keys = ['id', 'timestamp', 'event', 'label', 'category', 'color', 'memo', 'coderId', 'createdAt']
            with open(csv_path, 'w', encoding='utf-8', newline='') as f:
                writer = csv.DictWriter(f, fieldnames=keys)
                writer.writeheader()
                for ev in events:
                    filtered_ev = {k: ev.get(k, '') for k in keys}
                    writer.writerow(filtered_ev)

            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'status': 'ok'}).encode('utf-8'))
            return
            
        self.send_response(404)
        self.end_headers()

if __name__ == '__main__':
    port = 8000
    server = HTTPServer(('0.0.0.0', port), LogHandler)
    print(f"Starting API server on http://0.0.0.0:{port}...")
    server.serve_forever()
