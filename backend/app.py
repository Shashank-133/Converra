import os
from flask import Flask, render_template
from flask_cors import CORS

app = Flask(__name__)

# CORS: allow frontend (React dev server) and backend origin for hackathon
CORS_ORIGINS = os.getenv('CORS_ORIGINS', 'http://localhost:3000,http://127.0.0.1:3000,http://localhost:5000').split(',')
CORS(app, resources={r'/api/*': {'origins': CORS_ORIGINS}, r'/*': {'origins': CORS_ORIGINS}})

from routes.files_routes import files_routes
from routes.video_routes import video_routes
from routes.summary_routes import summary_routes

app.register_blueprint(files_routes)
app.register_blueprint(video_routes)
app.register_blueprint(summary_routes)

@app.route('/')
def index():
    return render_template('index.html')
 
if __name__ == '__main__':
    app.run(debug=True)