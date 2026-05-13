from flask import Flask, render_template, request
from ollama import ChatResponse
import ollama
from faster_whisper import WhisperModel, BatchedInferencePipeline
import json
import os
from prompt import SYSTEM_PROMPT
from dotenv import load_dotenv

load_dotenv(dotenv_path="./config.env")

ENV=os.getenv("PYTHON_PROFILE")
whisper_size = os.getenv("WHISPER_SIZE")
API_HOST = os.getenv("API_HOST")
USER_UPLOAD_FOLDER = os.getenv("USER_UPLOAD_FOLDER")
os.makedirs(USER_UPLOAD_FOLDER, exist_ok=True)

transcribe_model = BatchedInferencePipeline(model=WhisperModel(whisper_size, device="cpu", compute_type="int8"))

app = Flask(__name__)

@app.route("/")
def root():
    return render_template("root.html", api_host=API_HOST)

@app.route("/hello/<name>")
def say_hello(name):
    return {"message": f"Hello {name}"}

@app.route("/fetch-method/")
def fetch_method():
    msg: str = request.args.get("msg")

    def call_model(user_msg):
        return ollama.chat(model="qwen2.5:3b", format='json', messages=[
            {
                "role": "system",
                "content": SYSTEM_PROMPT
            },
            {
                "role": "user",
                "content": msg
            },
        ])

    resp = call_model(msg)

    try:
        json_message = json.loads(resp.message.content)
    except json.JSONDecodeError:
        repair_msg = f"""
        The previous response was invalid JSON.

        Fix it and return ONLY valid JSON matching the schema.

        Original request:
        {msg}

        Bad output:
        {resp.message.content}
        """

        resp = call_model(repair_msg)

        return json.loads(resp.message.content)

    return {"message": f"Llama3:8b JSON response: {json_message}, msg: {msg}, system prompt: {SYSTEM_PROMPT}"} if ENV == "dev" or ENV == "debug" else json_message

@app.route("/transcribe", methods=["POST"])
def transcribe():
    if "recording" not in request.files:
        return {"error": "No recordings sent"}, 400

    file = request.files["recording"]

    if file.filename == "":
        return {"error": "No name selected for the recording"}, 400

    filepath = os.path.join(USER_UPLOAD_FOLDER, file.filename)
    file.save(filepath)

    print("Started transcription")
    segments, info = transcribe_model.transcribe(os.path.join(USER_UPLOAD_FOLDER, file.filename), batch_size=6)
    transcribed_segments = []
    for segment in segments:
        transcribed_segments.append(segment.text)

    return {"message": f"Detected language: {info.language} with probability: {info.language_probability}. "f"Transcribed message: {' '.join(transcribed_segments)}" if ENV == "dev" or ENV == "debug" else ' '.join(transcribed_segments)}