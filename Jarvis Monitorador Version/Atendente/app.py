import os
import time
import requests
from flask import Flask, request, jsonify
import google.generativeai as genai
from dotenv import load_dotenv

# Carrega as configurações do arquivo .env
load_dotenv()

app = Flask(__name__)

# Configuração do Gemini
genai.configure(api_key=os.getenv('GEMINI_API_KEY'))
model = genai.GenerativeModel('gemini-1.5-flash')

# Variáveis de ambiente
EVO_URL = os.getenv('EVOLUTION_API_URL')
INSTANCE = os.getenv('EVOLUTION_INSTANCE_NAME')
EVO_KEY = os.getenv('EVOLUTION_GLOBAL_APIKEY')
CONTEXT = os.getenv('DAILY_CONTEXT', '')
IGNORE_LIST = os.getenv('IGNORE_LIST', '').split(',')

def get_gemini_response(message):
    """Pede para o Gemini criar a resposta."""
    prompt = f"""Você é um humano respondendo mensagens no WhatsApp.
    Regras:
    1. Seja natural, use letras minúsculas no início de frases às vezes, texto curto.
    2. NUNCA diga que é uma IA. NUNCA ofereça "ajuda" como um assistente.
    3. Contexto de hoje: {CONTEXT}
    
    Mensagem recebida: {message}
    """
    try:
        response = model.generate_content(prompt)
        return response.text.strip()
    except Exception as e:
        print(f"Erro no Gemini: {e}")
        return None

def send_whatsapp_message(remote_jid, text):
    """Envia a resposta de volta para o WhatsApp via Evolution API."""
    url = f"{EVO_URL}/message/sendText/{INSTANCE}"
    
    headers = {
        "Content-Type": "application/json",
        "apikey": EVO_KEY
    }
    
    payload = {
        "number": remote_jid,
        "options": {
            "delay": 3000, # Simula 3 segundos digitando
            "presence": "composing" # Mostra "digitando..." lá no WhatsApp da pessoa
        },
        "textMessage": {
            "text": text
        }
    }
    
    try:
        response = requests.post(url, json=payload, headers=headers)
        if response.status_code == 201:
            print(f"✅ Mensagem enviada para {remote_jid}")
        else:
            print(f"❌ Erro ao enviar: {response.text}")
    except Exception as e:
        print(f"❌ Falha de conexão com a Evolution API: {e}")

@app.route('/webhook', methods=['POST'])
def webhook():
    """Esta é a porta que recebe as mensagens da Evolution API."""
    data = request.json
    
    # Verifica se o evento é de mensagem nova (messages.upsert)
    if data.get('event') == 'messages.upsert':
        msg_data = data.get('data', {})
        message_info = msg_data.get('message', {})
        key = message_info.get('key', {})
        
        remote_jid = key.get('remoteJid', '')
        from_me = key.get('fromMe', False)
        
        # 1. Ignora mensagens enviadas por você mesmo
        if from_me:
            return jsonify({"status": "ignored", "reason": "from_me"}), 200
            
        # 2. Ignora mensagens de Grupos
        if '@g.us' in remote_jid:
            return jsonify({"status": "ignored", "reason": "is_group"}), 200
            
        # 3. Ignora contatos da lista de ignorados
        number_only = remote_jid.split('@')[0]
        if number_only in IGNORE_LIST:
            print(f"🚫 Ignorando contato da lista: {number_only}")
            return jsonify({"status": "ignored", "reason": "ignore_list"}), 200

        # Identifica o tipo de mensagem
        msg_content = message_info.get('message', {})
        
        # 4. Regra do Áudio
        if 'audioMessage' in msg_content:
            print(f"🎧 Áudio recebido de {remote_jid}. Enviando resposta padrão.")
            time.sleep(2) # Pausa dramática para parecer que você viu
            send_whatsapp_message(remote_jid, "Desculpe, não consigo ouvir áudio agora. Pode digitar, por favor?")
            return jsonify({"status": "success"}), 200

        # 5. Regra de Texto
        # A API pode mandar texto em 'conversation' ou 'extendedTextMessage'
        text_message = msg_content.get('conversation') or msg_content.get('extendedTextMessage', {}).get('text')
        
        if text_message:
            print(f"📩 Nova mensagem de {remote_jid}: {text_message}")
            
            # Pede pro Gemini pensar
            reply = get_gemini_response(text_message)
            
            if reply:
                # Envia a resposta pro WhatsApp
                send_whatsapp_message(remote_jid, reply)
                
    return jsonify({"status": "success"}), 200

if __name__ == '__main__':
    print("🤖 Servidor Python do Clone do WhatsApp Rodando na porta 5000!")
    app.run(port=5000)