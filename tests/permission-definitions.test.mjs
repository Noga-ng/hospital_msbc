import test from "node:test";
import assert from "node:assert/strict";
import {
  permissionPayload,
  normalizePermissionDefinition,
  normalizePermissionFunction,
  permissionUpdatePayload,
  permissionDeletePath,
  normalizeMyPermissions
} from "../src/service/admin/permissionDefinitions.ts";
const row = {
  id: 1,
  hospital_id: 4,
  code: "members.view",
  libelle: "Consulter les membres",
  module: "members",
  description: null
};
test("Catalogue SQL : libelle et établissement", () => {
  const def = normalizePermissionDefinition(row, 4);
  assert.equal(def.label, "Consulter les membres");
  assert.deepEqual(permissionPayload(4, def), {
    hospitalId: 4,
    code: "members.view",
    libelle: "Consulter les membres",
    module: "members",
    description: null
  });
});
test("Catalogue : refus des lignes d'un autre établissement ou non identifiées", () => {
  assert.throws(() => normalizePermissionDefinition(row, 7));
  assert.throws(() => normalizePermissionDefinition({
    ...row,
    hospital_id: undefined
  }, 4));
});
test("Création : code, module, longueur et identifiant validés", () => {
  const def = normalizePermissionDefinition(row, 4);
  assert.throws(() => permissionPayload(0, def));
  assert.throws(() => permissionPayload(4, {
    ...def,
    code: "invalid"
  }));
  assert.throws(() => permissionPayload(4, {
    ...def,
    module: "users"
  }));
  assert.throws(() => permissionPayload(4, {
    ...def,
    description: "x".repeat(256)
  }));
});
test("Fonctions : droits explicites, dédoublonnage et isolation", () => {
  const f = {
    id: 7,
    hospital_id: 4,
    type: "Médecin",
    permissions: ["members.view", "members.view"]
  };
  assert.deepEqual(normalizePermissionFunction(f, 4).permissions, ["members.view"]);
  assert.throws(() => normalizePermissionFunction(f, 5));
  assert.throws(() => normalizePermissionFunction({
    ...f,
    permissions: undefined
  }, 4));
});

test("Catalogue : identifiant SQL conservé et scope PHP hospitalId accepté", () => {
  assert.equal(normalizePermissionDefinition({
    ...row,
    id: "5",
    hospital_id: undefined,
    hospitalId: "4"
  }, 4).id, 5);
  for (const id of [undefined, 0, -1, "1e3", "2.5"]) assert.throws(() => normalizePermissionDefinition({
    ...row,
    id
  }, 4));
});
test("PUT : seuls id, libelle et description; null efface la description", () => {
  assert.deepEqual(permissionUpdatePayload(5, {
    label: " Modifié ",
    description: "",
    code: "users.delete",
    hospitalId: 42
  }), {
    id: 5,
    libelle: "Modifié",
    description: null
  });
  assert.throws(() => permissionUpdatePayload(0, {
    label: "test",
    description: ""
  }));
  assert.throws(() => permissionUpdatePayload(5, {
    label: " ",
    description: ""
  }));
  assert.throws(() => permissionUpdatePayload(5, {
    label: "test",
    description: "x".repeat(256)
  }));
});
test("DELETE : chemin exact avec identifiant numérique, aucun autre champ", () => {
  assert.equal(permissionDeletePath("/permissions/delete", 5), "/permissions/delete/5");
  assert.equal(permissionDeletePath("/permissions/delete/", 5), "/permissions/delete/5");
  for (const id of [0, -5, "../7", "1e3"]) assert.throws(() => permissionDeletePath("/permissions/delete", id));
});
test("Fonction sans droits : tableau vide valide", () => {
  assert.deepEqual(normalizePermissionFunction({
    id: 7,
    hospital_id: 4,
    type: "Médecin",
    permissions: []
  }, 4).permissions, []);
});
test("Droits effectifs PHP : réponse directe, imbriquée et refus", () => {
  const answer = {
    permission: true,
    fonction: ["Médecin"],
    permissions: ["members.view", "members.view"]
  };
  const expected = {
    ...answer,
    permissions: ["members.view"]
  };
  assert.deepEqual(normalizeMyPermissions(answer), expected);
  assert.deepEqual(normalizeMyPermissions({
    status: true,
    data: answer
  }), expected);
  assert.deepEqual(normalizeMyPermissions({
    permission: false,
    permissions: ["members.view"]
  }).permissions, []);
  assert.deepEqual(normalizeMyPermissions({
    permission: true,
    permissions: []
  }).permissions, []);
  assert.throws(() => normalizeMyPermissions({
    permission: true,
    fonction: ["hospital"]
  }));
  assert.throws(() => normalizeMyPermissions({
    permission: true,
    permissions: [4]
  }));
});