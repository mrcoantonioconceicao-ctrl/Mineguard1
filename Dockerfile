# ==========================================
# ESTÁGIO 1: Build (Instalação de Dependências)
# ==========================================
FROM python:3.11-slim AS builder

WORKDIR /app

# Desabilita gravação de bytecode e otimiza pip
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

# Instala dependências do sistema necessárias para compilar bibliotecas C (se houver)
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libffi-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --user --no-warn-script-location -r requirements.txt

# ==========================================
# ESTÁGIO 2: Imagem Final de Produção
# ==========================================
FROM python:3.11-slim AS runner

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/home/mineguard/.local/bin:${PATH}" \
    PYTHONPATH="/app"

# Cria usuário não-root para execução segura do container
RUN useradd -m -u 1000 mineguard && \
    apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=builder /root/.local /home/mineguard/.local
COPY --chown=mineguard:mineguard . /app

USER mineguard

# Healthcheck interno via Python
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8080/health').read()" || exit 1

ENTRYPOINT ["python", "interface/main_async_loop.py"]
