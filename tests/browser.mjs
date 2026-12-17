// Scénarios d'intégration de l'interface, API simulée. Aucun appel à la vraie API médicale.
import {
  chromium
} from 'playwright';
import {
  spawn
} from 'node:child_process';
import assert from 'node:assert/strict';
import {
  PERMISSIONS
} from '../src/Auth/policy.ts';
const port = process.env.MSBC_TEST_PORT || '4173';
const origin = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', port, '--strictPort'], {
  env: {
    ...process.env,
    VITE_API_URL: `${origin}/test-api`,
    VITE_FILE_URL: `${origin}/files`,
    VITE_APPLICATION_TYPE: 'hospital',
    VITE_HOSPITAL_ENDPOINT: '/hospital',
    VITE_AUTH_KEY: 'test',
    VITE_AUTH_SESSION_ENDPOINT: '/auth/session',
    VITE_ADMIN_MY_PERMISSIONS_ENDPOINT: '/permissions/hospital'
  },
  stdio: 'pipe'
});
let browser;
let session = {
  type_session: 'hospital',
  hospitalId: 7,
  users_id: 0,
  groupes: 'Centre fictif',
  csrfToken: 'test-only'
};
let allowed = true,
  codes = PERMISSIONS.map(p => p.code),
  requests = [];
let definitions = [{
  id: 1,
  hospitalId: 7,
  code: 'members.view',
  libelle: 'Consulter les membres',
  module: 'members',
  description: null
}];
let functions = [{
  id: 7,
  hospital_id: 7,
  type: 'SOIGNANT',
  description: 'Test',
  permissions: []
}];
const tarif = {
  id: '1',
  type: 'soin',
  libelle: 'Pansement test',
  unite: 'acte',
  prixUnitaire: 6000,
  presentation: null
};
try {
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Vite indisponible')), 30000);
    server.stdout.on('data', d => {
      if (String(d).includes(`:${port}`)) {
        clearTimeout(timer);
        resolve();
      }
    });
    server.once('error', e => {
      clearTimeout(timer);
      reject(e);
    });
    server.once('exit', c => {
      clearTimeout(timer);
      reject(new Error(`Vite arrêté: ${c}`));
    });
  });
  browser = await chromium.launch({
    headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    } : {})
  });
  const page = await browser.newPage({
    viewport: {
      width: 1366,
      height: 900
    }
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (!url.pathname.startsWith('/test-api/')) return route.continue();
    const p = url.pathname.slice('/test-api'.length);
    requests.push({
      p,
      query: url.searchParams,
      method: route.request().method(),
      body: route.request().postDataJSON()
    });
    const send = (data, status = 200) => route.fulfill({
      status,
      json: {
        status: status === 200,
        data
      }
    });
    if (p === '/auth/session/test') return session ? send(session) : send(null, 401);
    if (p.startsWith('/permissions/hospital/')) return route.fulfill({
      json: {
        status: true,
        permission: allowed,
        fonction: ['FONCTION_TEST'],
        ...(codes === undefined ? {} : {
          permissions: codes
        })
      }
    });
    if (p === '/hospital/catalogue/7') return send([tarif]);
    if (p === '/recuperation-sous-users/7') return send([]);
    if (p === '/fonction-sous_users') return send([{
      id: 1,
      type: 'SOIGNANT',
      description: 'Test'
    }]);
    if (p === '/permissions') return send(definitions);
    if (p === '/permissions/functions') return send(functions);
    if (p === '/permissions/create' && route.request().method() === 'POST') {
      const body = route.request().postDataJSON();
      assert.equal(body.hospitalId, 7);
      definitions.push({
        id: 2,
        ...body
      });
      return send(null);
    }
    if (p === '/permissions/update' && route.request().method() === 'PUT') {
      const body = route.request().postDataJSON();
      assert.deepEqual(Object.keys(body).sort(), ['description', 'id', 'libelle']);
      definitions = definitions.map(d => d.id === body.id ? {
        ...d,
        ...body
      } : d);
      return send(null);
    }
    if (p === '/permissions/delete/2' && route.request().method() === 'DELETE') {
      assert.equal(route.request().postData(), null);
      definitions = definitions.filter(d => d.id !== 2);
      functions = functions.map(f => ({
        ...f,
        permissions: f.permissions.filter(code => code !== 'catalogue.view')
      }));
      return send(null);
    }
    if (p === '/permissions/assign' && route.request().method() === 'POST') {
      const body = route.request().postDataJSON();
      assert.equal(body.hospitalId, 7);
      assert.equal(body.fonctionId, 7);
      functions = functions.map(f => f.id === body.fonctionId ? {
        ...f,
        permissions: body.permissions
      } : f);
      return send(null);
    }
    if (p === '/hospital/membres') return send([]);
    return send(null, 404);
  });
  const go = async path => {
    await page.goto(origin + path);
  };
  const denied = async () => {
    await page.getByRole('alert').filter({
      hasText: 'permission'
    }).waitFor();
  };
  // 1. Le compte établissement sans users_id ne reste pas bloqué.
  await go('/catalogue');
  await page.getByText('Pansement test', {
    exact: true
  }).waitFor();
  assert.equal(await page.getByRole('button', {
    name: 'Ajouter un article'
  }).isEnabled(), true);
  assert.equal(requests.find(r => r.p === '/permissions/hospital/hospital').query.get('userId'), '7');
  console.log('OK — établissement : ID, accès et catalogue');
  // 1b. Création, modification, attribution, retrait et suppression du catalogue.
  await go('/permissions');
  await page.getByRole('button', {
    name: 'Nouvelle permission'
  }).click();
  await page.getByLabel('Code *', {
    exact: true
  }).selectOption('catalogue.view');
  await page.getByRole('button', {
    name: 'Créer la permission',
    exact: true
  }).click();
  await page.getByRole('button', {
    name: 'OK',
    exact: true
  }).click();
  await page.getByRole('button', {
    name: /Catalogue des permissions/
  }).click();
  await page.getByRole('button', {
    name: 'Modifier catalogue.view',
    exact: true
  }).click();
  await page.getByLabel('Libellé *', {
    exact: true
  }).fill('Catalogue test');
  await page.getByRole('button', {
    name: 'Enregistrer la modification',
    exact: true
  }).click();
  await page.getByRole('button', {
    name: 'OK',
    exact: true
  }).click();
  await page.getByLabel('Fonction', {
    exact: true
  }).selectOption('7');
  await page.getByRole('checkbox', {
    name: /Catalogue test/
  }).check();
  await page.getByRole('button', {
    name: 'Enregistrer les permissions',
    exact: true
  }).click();
  await page.getByRole('button', {
    name: 'OK',
    exact: true
  }).click();
  await page.getByRole('checkbox', {
    name: /Catalogue test/
  }).uncheck();
  await page.getByRole('button', {
    name: 'Enregistrer les permissions',
    exact: true
  }).click();
  await page.getByRole('button', {
    name: 'OK',
    exact: true
  }).click();
  assert.deepEqual(functions[0].permissions, []);
  await page.getByRole('button', {
    name: 'Supprimer catalogue.view',
    exact: true
  }).click();
  await page.getByRole('button', {
    name: 'Supprimer',
    exact: true
  }).click();
  await page.getByRole('button', {
    name: 'OK',
    exact: true
  }).click();
  assert.equal(definitions.some(d => d.id === 2), false);
  console.log('OK — CRUD catalogue et attribution par fonction');
  // 2. Personnel en lecture seule : pas de mutation ni d’accès direct administration.
  session = {
    ...session,
    type_session: 'sous_users',
    users_id: 19,
    users_fonction: 'Soignant'
  };
  codes = ['catalogue.view'];
  await go('/catalogue');
  await page.getByText('Pansement test', {
    exact: true
  }).waitFor();
  assert.equal(await page.getByRole('button', {
    name: 'Ajouter un article'
  }).isDisabled(), true);
  assert.equal(await page.getByRole('button', {
    name: 'Modifier Pansement test'
  }).isDisabled(), true);
  assert.equal(await page.getByRole('button', {
    name: 'Supprimer Pansement test'
  }).isDisabled(), true);
  const before = requests.filter(r => r.p === '/recuperation-sous-users/7').length;
  await go('/utilisateurs');
  await denied();
  assert.equal(requests.filter(r => r.p === '/recuperation-sous-users/7').length, before);
  await go('/consultations/nouvelle/123');
  await denied();
  console.log('OK — personnel : lecture seule, accès direct refusé');
  // 3. Pas de permission explicite : aucun accès métier, même avec permission=true.
  codes = undefined;
  await go('/catalogue');
  await denied();
  // 4. Compte administrateur refusé par l’API, y compris avec une liste de codes.
  session = {
    ...session,
    type_session: 'administrateur'
  };
  allowed = false;
  codes = ['catalogue.view'];
  await go('/catalogue');
  await denied();
  // 5. Session expirée ou incomplète : redirection login.
  session = null;
  await go('/catalogue');
  await page.waitForURL('**/login');
  session = {
    type_session: 'sous_users',
    users_id: 19
  };
  await go('/catalogue');
  await page.waitForURL('**/login');
  assert.deepEqual(errors, []);
  console.log('OK — refus explicite, absence de codes, session expirée/incomplète');
} finally {
  await browser?.close();
  server.kill();
}