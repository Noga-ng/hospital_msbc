import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeSession
} from "../src/Auth/session.ts";

test("le même établissement est reconnu avec les champs de rattache et ceux de l’hôpital", () => {
  const shared = {
    type_session: "administrateur",
    users_id: "19",
    users_noms: "Admin",
    csrfToken: "test",
  };
  const a = normalizeSession({
    ...shared,
    rattachement_id: "7",
    groupes: "Centre A",
  });
  const b = normalizeSession({
    ...shared,
    hospital_id: 7,
    hospitalName: "Centre A",
  });
  assert.deepEqual(a, b);
  assert.equal(a.hospitalId, 7);
  assert.equal(a.users_id, 19);
  assert.equal(a.csrfToken, "test");
});

test("une ancienne session personnelle est refusée sans établissement ni type explicite", () => {
  assert.equal(normalizeSession({
    id: 8,
    noms: "Test",
    prenoms: "Soignant"
  }), null);
});

test("une session expirée, inconnue ou incomplète ne donne pas accès à un établissement", () => {
  for (const input of [
      null,
      {},
      [],
      {
        id: null
      },
      {
        id: -1
      },
      {
        type_session: "autre",
        id: 1
      },
      {
        type_session: "administrateur",
        users_id: 9
      },
      {
        type_session: "sous_users",
        hospital_id: 7
      },
    ]) {
    assert.equal(normalizeSession(input), null);
  }
  assert.equal(
    normalizeSession({
      type_session: "hospital",
      hospital_id: 21
    }).hospitalId,
    21,
  );
});