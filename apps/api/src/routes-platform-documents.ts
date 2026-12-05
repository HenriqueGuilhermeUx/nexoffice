import type {FastifyInstance} from 'fastify';
import {z} from 'zod';
import {ApiError} from './auth.js';
import {AccessInput,authorizePlatform,resolvePlatformAccess} from './routes-platform.js';
import {uploadDocumentToDocWallet} from './routes-docwallet-upload.js';
import {
  cancelDocWalletSignature,
  createDocWalletSignature,
  getDocWalletSignature,
  getSignatureModes,
  signatureInput,
} from './routes-docwallet-workspace.js';

/**
 * Documentos e assinaturas DocWallet para os produtos de nicho (SindCopilot, NexJud,
 * MyDataMed…) em nome do usuário federado, sem o usuário sair do produto.
 *
 * Mesma lógica das rotas do workspace (franquia, reserva idempotente, ICP-Brasil),
 * autenticada pela chave interna + identidade federada já provisionada.
 */

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const WRITE_ROLES = new Set(['owner', 'admin', 'member']);

async function actorFor(input: z.infer<typeof AccessInput>, write: boolean) {
  const access = await resolvePlatformAccess(input);
  const role = String(access.membership?.role || 'viewer');
  if (write && !WRITE_ROLES.has(role)) throw new ApiError(403, 'read_only_member', 'Seu acesso é somente leitura.');
  return {workspaceId: String(access.origin.workspace_id), user: {id: String(access.userId)}};
}

const accessFromQuery = (query: unknown) => AccessInput.parse(query);

export async function registerPlatformDocumentRoutes(app: FastifyInstance) {
  app.get('/v1/platform/documents/signature-modes', async req => {
    authorizePlatform(req);
    const actor = await actorFor(accessFromQuery(req.query), false);
    return {...(await getSignatureModes(actor.workspaceId)), externalEffect: false};
  });

  app.post('/v1/platform/documents/upload', {bodyLimit: Math.ceil(MAX_FILE_BYTES * 1.4) + 4096}, async req => {
    authorizePlatform(req);
    const body = AccessInput.extend({
      fileName: z.string().trim().min(1).max(200),
      mimeType: z.string().trim().max(120).default('application/pdf'),
      contentBase64: z.string().min(8),
      title: z.string().trim().max(255).optional(),
      type: z.string().trim().max(80).optional(),
    }).parse(req.body);
    const actor = await actorFor(body, true);
    const buffer = Buffer.from(body.contentBase64, 'base64');
    if (buffer.length > MAX_FILE_BYTES) throw new ApiError(413, 'file_too_large', 'O arquivo ultrapassa o limite de 20 MB.');
    return uploadDocumentToDocWallet(actor, {
      buffer,
      filename: body.fileName,
      mimetype: body.mimeType,
      title: body.title || body.fileName,
      type: body.type || 'document',
      category: 'signature',
      source: `platform_${body.sourceProduct}`,
    });
  });

  app.post('/v1/platform/documents/:id/signatures', async req => {
    authorizePlatform(req);
    const raw = (req.body || {}) as Record<string, unknown>;
    const access = AccessInput.parse({
      sourceProduct: raw.sourceProduct,
      externalWorkspaceRef: raw.externalWorkspaceRef,
      externalUserSubject: raw.externalUserSubject,
      email: raw.email,
    });
    const input = signatureInput.parse({parties: raw.parties, mode: raw.mode, humanConfirmed: raw.humanConfirmed});
    const actor = await actorFor(access, true);
    const documentId = z.string().uuid().parse((req.params as any).id);
    return createDocWalletSignature(actor, documentId, input);
  });

  app.get('/v1/platform/documents/signatures/:signatureId', async req => {
    authorizePlatform(req);
    const actor = await actorFor(accessFromQuery(req.query), false);
    return getDocWalletSignature(actor, String((req.params as any).signatureId || '').trim());
  });

  app.post('/v1/platform/documents/signatures/:signatureId/cancel', async req => {
    authorizePlatform(req);
    const actor = await actorFor(AccessInput.parse(req.body), true);
    return cancelDocWalletSignature(actor, String((req.params as any).signatureId || '').trim());
  });
}
