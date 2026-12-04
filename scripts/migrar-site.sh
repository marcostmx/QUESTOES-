#!/usr/bin/env bash
# Leva o site para o projeto do Google Cloud do dono (onde já estão o Firebase e o Firestore) e liga o
# deploy automático (GitHub → Cloud Run, sem chaves: Workload Identity Federation).
#
# Como usar: abra https://shell.cloud.google.com (conta dona do projeto) e rode
#   bash <(curl -fsSL https://raw.githubusercontent.com/marcostmx/QUESTOES-/main/scripts/migrar-site.sh)
# O script pergunta as configurações; as secretas (Mercado Pago) são digitadas sem aparecer na tela e
# ficam no Secret Manager do projeto. No fim, mande para o Claude o bloco "deploy.config.json".
# O domínio NÃO é mexido aqui: isso só depois de o site novo ser conferido.
set -euo pipefail

PASSO="início"
trap 'echo; echo "❌ Falhou no passo: $PASSO"; echo "   Mande para o Claude as linhas acima. Nenhuma chave aparece nelas."' ERR

REPO="${REPO:-marcostmx/QUESTOES-}"
PROJECT="${PROJECT:-gen-lang-client-0414969503}"
REGION="${REGION:-us-west1}"
SERVICE="${SERVICE:-bulha}"

CONTA=$(gcloud config get-value account 2>/dev/null || true)
echo "→ Conta Google: ${CONTA:-(nenhuma — rode: gcloud auth login)}"
[ -n "$CONTA" ] || exit 1
gcloud config set project "$PROJECT" >/dev/null 2>&1
NUM=$(gcloud projects describe "$PROJECT" --format="value(projectNumber)")
RUNTIME="$NUM-compute@developer.gserviceaccount.com"
echo "→ Projeto: $PROJECT (nº $NUM) · serviço: $SERVICE ($REGION)"

PASSO="ativar as APIs"
echo "→ Ativando as APIs (pode levar 1–2 minutos na primeira vez)…"
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  secretmanager.googleapis.com texttospeech.googleapis.com firestore.googleapis.com \
  iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com >/dev/null

PASSO="configurações do site"
echo
echo "Configurações (Enter aceita o valor entre colchetes):"
read -rp "  E-mails de administrador, separados por vírgula [$CONTA]: " ADMIN_EMAILS
ADMIN_EMAILS="${ADMIN_EMAILS:-$CONTA}"
read -rp "  Endereço do site [https://bulha.com.br]: " APP_URL
APP_URL="${APP_URL:-https://bulha.com.br}"
read -rp "  Preço mensal [29.90]: " PRECO_MENSAL
PRECO_MENSAL="${PRECO_MENSAL:-29.90}"
read -rp "  Dias de teste grátis [7]: " DIAS_TESTE
DIAS_TESTE="${DIAS_TESTE:-7}"
echo "  Mercado Pago (copie de mercadopago.com.br/developers → Suas integrações → Credenciais de produção)."
echo "  Se ainda não vende, deixe em branco e aperte Enter."
read -rsp "  Access Token (não aparece ao digitar): " MP_ACCESS_TOKEN; echo
read -rsp "  Assinatura secreta do webhook (opcional, não aparece): " MP_WEBHOOK_SECRET; echo

PASSO="guardar as chaves no Secret Manager"
SEGREDOS=()
guardar() { # nome valor
  [ -n "$2" ] || return 0
  gcloud secrets describe "$1" >/dev/null 2>&1 || gcloud secrets create "$1" --replication-policy=automatic >/dev/null
  printf '%s' "$2" | gcloud secrets versions add "$1" --data-file=- >/dev/null
  gcloud secrets add-iam-policy-binding "$1" --member="serviceAccount:$RUNTIME" --role=roles/secretmanager.secretAccessor >/dev/null
  SEGREDOS+=("$1=$1:latest")
  echo "  ✓ $1 guardado"
}
guardar MP_ACCESS_TOKEN "$MP_ACCESS_TOKEN"
guardar MP_WEBHOOK_SECRET "$MP_WEBHOOK_SECRET"
unset MP_ACCESS_TOKEN MP_WEBHOOK_SECRET

PASSO="permissões do servidor (Firestore e voz)"
for ROLE in roles/datastore.user roles/serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$RUNTIME" --role="$ROLE" --condition=None >/dev/null
done

PASSO="criar o serviço do Cloud Run"
echo "→ Criando o serviço $SERVICE (provisório; o GitHub publica o site de verdade em seguida)…"
ARGS=(--region "$REGION" --quiet
  --update-env-vars "^|^ADMIN_EMAILS=$ADMIN_EMAILS|APP_URL=$APP_URL|PRECO_MENSAL=$PRECO_MENSAL|DIAS_TESTE=$DIAS_TESTE")
if [ "${#SEGREDOS[@]}" -gt 0 ]; then ARGS+=(--update-secrets "$(IFS=,; echo "${SEGREDOS[*]}")"); fi
if gcloud run services describe "$SERVICE" --region "$REGION" >/dev/null 2>&1; then
  gcloud run services update "$SERVICE" "${ARGS[@]}" >/dev/null
else
  gcloud run deploy "$SERVICE" --image us-docker.pkg.dev/cloudrun/container/hello --allow-unauthenticated "${ARGS[@]}" >/dev/null
fi
URL=$(gcloud run services describe "$SERVICE" --region "$REGION" --format="value(status.url)")
echo "  ✓ $URL"

PASSO="conta de serviço do deploy"
SA="github-deploy@$PROJECT.iam.gserviceaccount.com"
gcloud iam service-accounts describe "$SA" >/dev/null 2>&1 || \
  gcloud iam service-accounts create github-deploy --display-name="Deploy automático do GitHub (Bulha)" >/dev/null
for ROLE in roles/run.admin roles/iam.serviceAccountUser roles/cloudbuild.builds.editor \
            roles/artifactregistry.admin roles/storage.admin roles/serviceusage.serviceUsageConsumer; do
  # a conta recém-criada leva alguns segundos para valer nas permissões
  for t in 1 2 3 4 5 6 7 8; do
    gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$SA" --role="$ROLE" --condition=None >/dev/null 2>&1 && break
    [ "$t" -eq 8 ] && gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$SA" --role="$ROLE" --condition=None >/dev/null
    echo "  aguardando a conta de serviço ficar disponível…"; sleep 10
  done
done
gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$RUNTIME" \
  --role="roles/cloudbuild.builds.builder" --condition=None >/dev/null || true

PASSO="federação de identidade (GitHub → Google)"
gcloud iam workload-identity-pools describe github --location=global >/dev/null 2>&1 || \
  gcloud iam workload-identity-pools create github --location=global --display-name="GitHub Actions" >/dev/null
gcloud iam workload-identity-pools providers describe github-oidc --location=global --workload-identity-pool=github >/dev/null 2>&1 || \
  gcloud iam workload-identity-pools providers create-oidc github-oidc --location=global --workload-identity-pool=github \
    --issuer-uri="https://token.actions.githubusercontent.com" \
    --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
    --attribute-condition="assertion.repository=='$REPO'" >/dev/null
gcloud iam service-accounts add-iam-policy-binding "$SA" --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/$NUM/locations/global/workloadIdentityPools/github/attribute.repository/$REPO" >/dev/null

PASSO="fim"
echo
echo "✅ Pronto. Mande este bloco para o Claude (nada nele é secreto):"
echo "----------------------------------------------------------------"
cat <<JSON
{
  "projectId": "$PROJECT",
  "region": "$REGION",
  "service": "$SERVICE",
  "url": "$URL",
  "workloadIdentityProvider": "projects/$NUM/locations/global/workloadIdentityPools/github/providers/github-oidc",
  "serviceAccount": "$SA"
}
JSON
echo "----------------------------------------------------------------"
