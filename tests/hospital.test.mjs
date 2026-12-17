import test from "node:test";
import assert from "node:assert/strict";
import {
  validateAmount,
  validateAttachment,
} from "../src/service/hospital/validation.ts";
test("montants entiers positifs uniquement", () => {
  for (const value of ["1", "25000", "150000"])
    assert.equal(validateAmount(value), true);
  for (const value of [
      "",
      "0",
      "-1",
      "2.5",
      "Infinity",
      "100 Ar",
      "9007199254740992",
    ])
    assert.equal(validateAmount(value), false);
});
test("pièces jointes : MIME, taille et fichier vide", () => {
  assert.equal(
    validateAttachment(new File(["ok"], "image.png", {
      type: "image/png"
    })),
    null,
  );
  assert.ok(
    validateAttachment(
      new File(["<svg/>"], "image.svg", {
        type: "image/svg+xml"
      }),
    ),
  );
  assert.ok(
    validateAttachment(new File([], "empty.png", {
      type: "image/png"
    })),
  );
  assert.ok(
    validateAttachment(
      new File([new Uint8Array(3 * 1024 * 1024 + 1)], "large.jpg", {
        type: "image/jpeg",
      }),
    ),
  );
});

import {
  memberIdFromQr
} from "../src/service/hospital/validation.ts";
test("cartes QR anciennes et identifiants simples", () => {
  assert.equal(memberIdFromQr("12345 20261107"), "12345");
  assert.equal(memberIdFromQr("12345MSBC"), "12345");
  assert.equal(memberIdFromQr(" M001 "), "M001");
  assert.equal(memberIdFromQr("12345"), "12345");
});