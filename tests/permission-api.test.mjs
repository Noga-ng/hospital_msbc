import test from 'node:test';
import assert from 'node:assert/strict';
import {
  registerHooks
} from 'node:module';
import {
  readFileSync,
  existsSync
} from 'node:fs';
import {
  fileURLToPath
} from 'node:url';

// Adaptation de l'environnement Vite pour exécuter le véritable service dans Node.
// Seul import.meta.env est remplacé ; le client HTTP, les routes et les payloads restent réels.
const sourceRoot = new URL('../src/',
  import.meta.url).href;
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.startsWith(sourceRoot) && specifier.startsWith('.')) {
      const url = new URL(specifier, context.parentURL);
      if (!/\.[a-z]+$/i.test(url.pathname) && existsSync(fileURLToPath(url) + '.ts'))
        return next(url.href + '.ts', context);
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.startsWith(sourceRoot) && url.endsWith('.ts')) {
      const source = readFileSync(fileURLToPath(url), 'utf8').replaceAll('import.meta.env', '({ VITE_API_URL: "https://msbc.test.invalid", VITE_APPLICATION_TYPE: "hospital" })');
      return next(url, {
        ...context,
        format: 'module-typescript',
        source
      });
    }
    return next(url, context);
  }
});
let api;
try {
  api = await import('../src/service/admin/adminApi.ts');
} finally {
  hooks.deregister();
}

const definition = {
  id: 5,
  hospitalId: 4,
  code: 'members.view',
  libelle: 'Membres',
  module: 'members',
  description: null
};

function reply(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json'
    }
  });
}

test('Service réel : les sept endpoints correspondent aux contrôleurs PHP', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    const u = new URL(url);
    calls.push({
      path: u.pathname,
      method: opts.method,
      body: opts.body ? JSON.parse(opts.body) : undefined,
      credentials: opts.credentials
    });
    if (u.pathname === '/permissions/hospital/sous_users') return reply({
      status: true,
      permission: true,
      fonction: ['Médecin'],
      permissions: ['members.view']
    });
    if (u.pathname === '/permissions') return reply({
      status: true,
      data: [definition]
    });
    if (u.pathname === '/permissions/functions') return reply({
      status: true,
      data: [{
        id: 7,
        hospital_id: 4,
        type: 'Médecin',
        description: '',
        permissions: []
      }]
    });
    return reply({
      status: true,
      data: null
    });
  });
  const rights = await api.myPermissions({
    data: {
      type: 'sous_users',
      userId: 19,
      affiliateId: 4
    }
  });
  assert.deepEqual(rights.permissions, ['members.view']);
  const [item] = await api.listPermissionDefinitions(4);
  assert.equal(item.id, 5);
  const [fn] = await api.listPermissionFunctions(4);
  assert.deepEqual(fn.permissions, []);
  await api.createPermission(4, item);
  await api.assignPermissions(4, 7, ['members.view', 'members.view']);
  await api.assignPermissions(4, 7, []);
  await api.updatePermission(5, {
    label: 'Membres modifié',
    description: ''
  });
  await api.deletePermission(5);
  assert.deepEqual(calls.map(c => [c.method, c.path]), [
    ['GET', '/permissions/hospital/sous_users'],
    ['GET', '/permissions'],
    ['GET', '/permissions/functions'],
    ['POST', '/permissions/create'],
    ['POST', '/permissions/assign'],
    ['POST', '/permissions/assign'],
    ['PUT', '/permissions/update'],
    ['DELETE', '/permissions/delete/5']
  ]);
  assert.ok(calls.every(c => c.credentials === 'include'));
  assert.deepEqual(calls[3].body, {
    hospitalId: 4,
    code: 'members.view',
    libelle: 'Membres',
    module: 'members',
    description: null
  });
  assert.deepEqual(calls[4].body, {
    hospitalId: 4,
    fonctionId: 7,
    permissions: ['members.view']
  });
  assert.deepEqual(calls[5].body, {
    hospitalId: 4,
    fonctionId: 7,
    permissions: []
  });
  assert.deepEqual(calls[6].body, {
    id: 5,
    libelle: 'Membres modifié',
    description: null
  });
  assert.equal(calls[7].body, undefined);
});
test('Service réel : refuse les droits sensibles et erreurs serveur sans répéter une mutation', async (t) => {
  let n = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    n++;
    return reply({
      status: false,
      message: 'Refusé'
    }, 403);
  });
  await assert.rejects(api.assignPermissions(4, 7, ['permissions.manage']));
  assert.equal(n, 0);
  await assert.rejects(api.deletePermission(5), /Accès refusé/);
  assert.equal(n, 1);
});