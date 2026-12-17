import test from "node:test";
import assert from "node:assert/strict";
import {
  PERMISSIONS,
  effectivePermissions,
  hasPermissions,
  normalizePermissionCodes,
  rolePresets,
  canAssign,
  routePermissions,
  navigationPermissions
} from "../src/Auth/policy.ts";
import {
  normalizeSession,
  getSessionUserId,
  normalizeCategories
} from "../src/Auth/session.ts";
import {
  attachmentSource
} from "../src/service/Setups/photoPath.ts";

test("compte principal : liste explicite obligatoire", () => {
  for (const type of ["administrateur", "hospital"]) {
    assert.deepEqual(effectivePermissions(type, true, undefined), []);
    assert.ok(hasPermissions(effectivePermissions(type, true, ["permissions.manage"]), "permissions.manage"));
    assert.deepEqual(effectivePermissions(type, false, undefined), []);
    assert.deepEqual(effectivePermissions(type, true, []), []);
  }
});
test("sous-utilisateur : refus par défaut, même si le serveur renvoie seulement true", () => {
  assert.deepEqual(effectivePermissions("sous_users", true, undefined), []);
  assert.deepEqual(effectivePermissions("sous_users", false, ["members.view"]), []);
  assert.deepEqual(effectivePermissions("sous_users", true, [42]), []);
});
test("sous-utilisateur : droits exacts et pas de privilèges critiques", () => {
  const codes = effectivePermissions("sous_users", true, ["members.view", "members.view", "permissions.manage", "users.create", "users.delete", "facility.update", "unknown.code"]);
  assert.deepEqual(codes, ["members.view"]);
  assert.equal(hasPermissions(codes, ...routePermissions.consultation), false);
  assert.equal(hasPermissions(codes, ...routePermissions.membres), true);
});
test("soignant : lecture et création nécessitent des permissions distinctes", () => {
  const codes = effectivePermissions("sous_users", true, rolePresets.soignant.codes);
  assert.ok(hasPermissions(codes, ...routePermissions.consultation));
  assert.ok(hasPermissions(codes, ...routePermissions.ordonnances));
  assert.equal(hasPermissions(codes, "catalogue.update"), false);
  assert.equal(hasPermissions(codes, ...routePermissions.utilisateurs), false);
});
test("pharmacie : pas de consultation ni d'administration", () => {
  const codes = effectivePermissions("sous_users", true, rolePresets.pharmacie.codes);
  assert.ok(hasPermissions(codes, "catalogue.view", "catalogue.update"));
  assert.equal(hasPermissions(codes, ...routePermissions.consultation), false);
  assert.equal(hasPermissions(codes, "catalogue.delete"), false);
});
test("menu et routes utilisent le même référentiel", () => {
  assert.deepEqual(navigationPermissions["/catalogue"], routePermissions.catalogue);
  assert.deepEqual(navigationPermissions["/permissions"], routePermissions.permissions);
  assert.deepEqual(navigationPermissions["/membres"], routePermissions.membres);
});
test("attribution : aucun droit inconnu, non détenu, critique ou auto-attribué", () => {
  const owner = {
    type_session: "hospital",
    users_id: 0
  };
  const codes = effectivePermissions("hospital", true, PERMISSIONS.map(p => p.code));
  assert.ok(canAssign(owner, codes, 12, ["members.view"]));
  assert.equal(canAssign(owner, codes, 12, ["permissions.manage"]), false);
  assert.equal(canAssign(owner, codes, 12, ["users.create"]), false);
  assert.equal(canAssign(owner, codes, 12, ["unknown.code"]), false);
  assert.equal(canAssign(owner, ["permissions.manage"], 12, ["members.view"]), false);
  assert.equal(canAssign({
    type_session: "sous_users",
    users_id: 12
  }, codes, 12, ["members.view"]), false);
  assert.equal(canAssign(owner, codes, 0, []), false);
  assert.deepEqual(normalizePermissionCodes(["members.view", "members.view"]), ["members.view"]);
});
test("acteur : l’établissement ne dépend pas de users_id (0)", () => {
  assert.equal(getSessionUserId(normalizeSession({
    type_session: "hospital",
    hospitalId: 7,
    users_id: 0
  })), 7);
  assert.equal(getSessionUserId(normalizeSession({
    type_session: "sous_users",
    hospitalId: 7,
    users_id: 19
  })), 19);
  assert.equal(getSessionUserId(normalizeSession({
    type_session: "administrateur",
    hospitalId: 7,
    users_id: 19
  })), 19);
  assert.equal(getSessionUserId(null), undefined);
});
test("catégories : validation individuelle sans coercition des valeurs nulles", () => {
  assert.deepEqual(normalizeCategories([{
    id: "1",
    type: "test",
    montant: "5000",
    nombres: "2"
  }, {
    id: 2,
    type: "bad",
    montant: null,
    nombres: 3
  }, null]), [{
    id: 1,
    type: "test",
    montant: 5000,
    nombres: 2
  }]);
});
test("pièces : dossier correct, encodage unique du nom brut et refus des schémas dangereux", () => {
  assert.equal(attachmentSource("reçu 01.jpg", "https://test.invalid/files", "facture"), "https://test.invalid/files/facture/re%C3%A7u%2001.jpg");
  assert.equal(attachmentSource("ord.jpg", "https://test.invalid/files", "ordonnance"), "https://test.invalid/files/ordonnance/ord.jpg");
  assert.equal(attachmentSource("javascript:alert(1)", "/files", "facture"), "");
  assert.equal(attachmentSource("../a.jpg", "/files", "facture"), "");
});