# Niche Onboarding V1 — o NexOffice por trás de cada nicho

## Decisão

O NexOffice não é vendido sozinho primeiro. Ele entra **por trás de um produto de nicho**, que já tem a dor e o cliente:

| Nicho | Produto de entrada | Pack | Domínio que continua no produto |
|---|---|---|---|
| Advogados | NexJud | `legal` | processos, prazos processuais, petições |
| Profissionais de saúde | MyDataMed / Health Wallet | `health` | prontuário, dados clínicos, identidade de paciente |
| Síndicos profissionais | SindCopilot | `condo` | unidades, assembleias, ocorrências |
| Publicitários, social medias e agências pequenas | MODO | `agency` | conteúdo, criativos, credenciais de redes |
| Professores e tutores | MindSteps | `education` | desempenho pedagógico de menores |
| Consultorias de SST / NR-1 | NR1Check / MindCompliance | `compliance` | respostas individuais de colaboradores |
| Assessores de investimento | F-Insight | `advisory` | posição de carteira, recomendação |
| Creators | MODO / direto | `creator` | — |
| Lojas | direto / SmartBots | `commerce` | — |

## O que muda

1. **Provisionamento já entrega o nicho.** `POST /v1/platform/provision` sem `vertical` usa o padrão do produto (`modo → agency`, `nr1check → compliance`, …). Na criação do workspace, o pack é aplicado por completo: terminologia, módulos, entitlements, módulos flexíveis e **tarefas de primeiros passos**. Antes, o workspace nascia só com a coluna `vertical`, sem a configuração do pack.
2. **Kit inicial por nicho** (`apps/api/src/niche-kits.ts`): promessa, módulos flexíveis próprios (ex.: *Contratos de clientes*, *Aprovações de peças*, *Relatórios mensais* para agências), 4–6 tarefas e a "primeira vitória".
3. **Uma função única** `applyVerticalPack` (owner, provisionamento e ativação) — idempotente: reprovisionar ou reativar não duplica nada.
4. **Novos endpoints**
   - `GET /v1/workspace/niche-onboarding` — kit, progresso, módulos e produtos vinculados.
   - `POST /v1/workspace/niche-onboarding/activate` — ativa o kit em workspaces antigos ou após troca de pack.
   - `PUT /v1/workspace/vertical-pack` aceita `seedStarter: true`.
5. **Web**: `NicheOnboardingDock` — card de primeiros passos com checklist, progresso e primeira vitória.
6. **Migração 047**: valores `agency`, `education`, `compliance`, `advisory` no enum e no trigger do pack.

## Garantias

- `externalEffects:false`: nada é enviado, cobrado ou publicado pelo kit.
- Os módulos de saúde, educação, compliance e assessoria são administrativos; os dados sensíveis continuam no produto de origem.
- Packs explícitos continuam respeitados (compatível com NexJud, SindCopilot e MyDataMed atuais).

## Próximo passo por nicho

Cada produto de nicho precisa do botão "Abrir NexOffice" (provision + handoff) — já existe em NexJud, SindCopilot e MyDataMed; entra agora em MODO, NR1Check, MindSteps e F-Insight.

Smoke: `scripts/smoke-niche-onboarding-v1.mjs`.
