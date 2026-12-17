import test from 'node:test';
import assert from 'node:assert/strict';
import {
    normalizeSession,
    positiveId,
    accountType
} from '../src/Auth/session.ts';
import {
    entier,
    chiffrer
} from '../src/service/hospital/catalogue.ts';
import SetFormData from '../src/service/formData.ts';
import {
    validatePasswordChange
} from '../src/service/passwordRules.ts';
import http from '../src/libs/Noga_Http.ts';
const staff = {
    type_session: 'administrateur',
    hospitalId: '7',
    users_id: '19'
};
test('Session : administrateur et utilisateur associés à un établissement', () => {
    for (const type_session of ['administrateur', 'sous_users']) {
        const s = normalizeSession({
            ...staff,
            type_session
        });
        assert.equal(s.hospitalId, 7);
        assert.equal(s.users_id, 19);
        assert.equal(s.type_session, type_session);
    }
});
test('Session : établissement sans utilisateur associé', () => {
    const s = normalizeSession({
        type_session: 'hospital',
        hospitalId: 7
    });
    assert.equal(s.hospitalId, 7);
    assert.equal(s.users_id, 0);
});
test('Session : rejet des sessions incomplètes et des rôles inconnus', () => {
    for (const v of [null, {}, {
            ...staff,
            users_id: 0
        }, {
            ...staff,
            hospitalId: 0
        }, {
            ...staff,
            type_session: 'inconnu'
        }]) assert.equal(normalizeSession(v), null);
});
test('Identifiants : entiers sûrs, pas de notation scientifique ou hexadécimale', () => {
    for (const v of ['1e2', '0x10', '', 0, -1, 1.5, Infinity, '9007199254740993']) assert.equal(positiveId(v), undefined);
    assert.equal(positiveId('007'), 7);
    assert.equal(accountType('hospital'), true);
});
test('Session : identifiant et téléphone conservent les zéros initiaux', () => {
    const s = normalizeSession({
        ...staff,
        identifiant: '000123',
        telephone: '0340000000'
    });
    assert.equal(s.identifiant, '000123');
    assert.equal(s.telephone, '0340000000');
});
test('Catalogue : refus des chaînes numériques vides', () => {
    assert.equal(entier(''), null);
    assert.equal(entier('  '), null);
});
test('Catalogue : refus des notations exponentielles et hexadécimales', () => {
    assert.equal(entier('1e2'), null);
    assert.equal(entier('0x10'), null);
});
test('Consultation : refus d’une quantité en notation exponentielle', () => {
    assert.throws(() => chiffrer([{
        id: '1',
        type: 'soin',
        libelle: 'Pansement',
        unite: 'acte',
        prixUnitaire: 6000
    }], [{
        articleId: '1',
        quantite: '1e10'
    }]));
});
test('FormData : photo binaire, nom du fichier et valeurs nulles', async () => {
    const f = SetFormData({
        photo: new File(['test'], 'logo.jpg', {
            type: 'image/jpeg'
        }),
        absent: null,
        indefini: undefined,
        nom: 'Centre',
        remember: false,
        id: 0
    });
    assert.ok(f.get('photo') instanceof File);
    assert.equal(f.get('photo').name, 'logo.jpg');
    assert.equal(await f.get('photo').text(), 'test');
    assert.equal(f.has('absent'), false);
    assert.equal(f.has('indefini'), false);
    assert.equal(f.get('remember'), 'false');
    assert.equal(f.get('id'), '0');
});
test('Mot de passe : confirmation et caractères de contrôle', () => {
    assert.deepEqual(validatePasswordChange({
        currentPassword: 'ancien',
        newPassword: 'Nouveau123',
        confirmPassword: 'Nouveau123'
    }), {});
    assert.ok(validatePasswordChange({
        currentPassword: 'ancien',
        newPassword: 'Nouveau123',
        confirmPassword: 'différent'
    }).confirmPassword);
    assert.ok(validatePasswordChange({
        currentPassword: 'ancien',
        newPassword: 'abc\ndef',
        confirmPassword: 'abc\ndef'
    }).newPassword);
});
test('Client HTTP : POST non réessayé après erreur 500', async (t) => {
    let n = 0;
    t.mock.method(globalThis, 'fetch', async () => {
        n++;
        return new Response('{}', {
            status: 500,
            headers: {
                'content-type': 'application/json'
            }
        })
    });
    http.setBaseUrl('https://example.invalid');
    await assert.rejects(http.post('/test', {
        a: 1
    }, {
        retries: 3,
        retryDelay: 1
    }));
    assert.equal(n, 1);
});
test('Client HTTP : multipart préservé et Content-Type non imposé', async (t) => {
    const data = SetFormData({
        photo: new File(['test'], 'logo.jpg')
    });
    t.mock.method(globalThis, 'fetch', async (_url, opts) => {
        assert.equal(opts.body, data);
        assert.equal(new Headers(opts.headers).has('Content-Type'), false);
        return new Response('{"status":true}', {
            headers: {
                'content-type': 'application/json'
            }
        });
    });
    const r = await http.post('/test', data);
    assert.equal(r.data.status, true);
});

test('Catalogue : DECIMAL MySQL entier avec zéros décimaux accepté', () => {
    assert.equal(entier('500.00'), 500);
    assert.equal(entier('500.50'), null);
});