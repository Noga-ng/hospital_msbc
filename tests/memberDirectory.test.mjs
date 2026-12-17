import assert from "node:assert/strict";
import test from "node:test";
import {
  collectMemberPages,
  formatMemberId,
  memberAge,
  memberStatus,
  memberStatusLabel
} from "../src/service/hospital/memberDirectory.ts";
import {
  filterApiMembers
} from "../src/components/Membres/memberSearch.ts";

const holder = {
  identifiant: "00017",
  noms: "Réal",
  prenoms: "Miora",
  categorie: "Famille",
  couverture: "expiree",
  status: "actif",
  telephone: "000 000 00 01",
  type: "titulaire"
};

test("la liste inclut les autres pages et filtre le statut du profil indépendamment de la couverture", async () => {
  const other = {
    ...holder,
    identifiant: "A001",
    noms: "Solo",
    status: "inactif"
  };
  const pages = [
    [holder],
    [holder, other]
  ];
  const calls = [];
  const result = await collectMemberPages(async n => {
    calls.push(n);
    return {
      items: pages[n - 1],
      total: 3,
      page: n,
      pageSize: 2
    };
  });
  assert.deepEqual(calls, [1, 2]);
  assert.deepEqual(result, [holder, other]);
  assert.deepEqual(filterApiMembers(result, "miora real 0000000001", "active"), [holder]);
  assert.deepEqual(filterApiMembers(result, "a001", "pending"), [other]);
  assert.equal(memberStatusLabel(holder), "Actif");
  assert.equal(memberStatus({
    ...holder,
    status: undefined
  }), "expired");
});

test("les identifiants et les champs facultatifs restent lisibles", () => {
  assert.equal(formatMemberId("E001"), "E001");
  assert.equal(formatMemberId("000173"), "000\u202f173");
  assert.equal(memberAge({
    age: 0
  }), "0");
  assert.equal(memberAge({
    naissance: "2000-02-31"
  }), "");
  assert.equal(memberAge({
    naissance: ""
  }), "");
});

test("une page illisible ou une requête interrompue empêche un résultat partiel", async () => {
  await assert.rejects(collectMemberPages(async n => ({
    items: [],
    page: n,
    total: 3,
    pageSize: 0
  })), /invalide/);
  await assert.rejects(collectMemberPages(async n => {
    if (n === 2) throw new Error("Interrompu");
    return {
      items: [holder],
      page: n,
      total: 2,
      pageSize: 1
    };
  }), /Interrompu/);
});