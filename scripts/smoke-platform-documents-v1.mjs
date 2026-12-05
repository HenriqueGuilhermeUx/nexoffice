import fs from 'node:fs';
import assert from 'node:assert/strict';

const routes=fs.readFileSync('apps/api/src/routes-platform-documents.ts','utf8');
const workspace=fs.readFileSync('apps/api/src/routes-docwallet-workspace.ts','utf8');
const upload=fs.readFileSync('apps/api/src/routes-docwallet-upload.ts','utf8');
const server=fs.readFileSync('apps/api/src/server.ts','utf8');

// Rotas de serviço reutilizam exatamente a mesma lógica das rotas do workspace.
for(const fn of ['createDocWalletSignature','getDocWalletSignature','cancelDocWalletSignature','getSignatureModes','uploadDocumentToDocWallet']){
  assert.ok(routes.includes(fn),`platform routes must reuse ${fn}`);
}
assert.ok(workspace.includes('return createDocWalletSignature(ctx,documentId,signatureInput.parse(req.body||{}));'),'workspace route delegates to shared function');
assert.ok(upload.includes('return uploadDocumentToDocWallet(ctx,{'),'upload route delegates to shared function');
// Toda rota exige a chave interna e a identidade federada.
const handlers=routes.split("app.").slice(1);
assert.equal(handlers.length,5);
for(const h of handlers){
  assert.ok(h.includes('authorizePlatform(req)'),'every platform document route checks the internal key');
  assert.ok(h.includes('actorFor('),'every platform document route resolves the federated user');
}
assert.ok(routes.includes("WRITE_ROLES = new Set(['owner', 'admin', 'member'])"),'viewers cannot create or cancel');
assert.ok(routes.includes('MAX_FILE_BYTES'),'upload size limited');
assert.ok(!routes.includes('ICP_SIGNATURE_API_KEY'),'provider credential stays in DocWallet');
assert.ok(server.includes('await registerPlatformDocumentRoutes(app);'),'routes registered');
console.log(JSON.stringify({ok:true,module:'Platform documents & signatures V1',routes:handlers.length}));
