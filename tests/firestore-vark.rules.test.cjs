const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails
} = require("@firebase/rules-unit-testing");
const {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc
} = require("firebase/firestore");

const projectId = "demo-jiliguala-methods";

test("VARK rules accept only anonymous valid submissions and allow admin-only aggregate reads", async () => {
  const env = await initializeTestEnvironment({
    projectId,
    firestore: {
      rules: fs.readFileSync(path.join(__dirname, "..", "firestore.rules"), "utf8")
    }
  });

  try {
    await env.clearFirestore();
    const anonymous = env.unauthenticatedContext().firestore();
    const validRef = doc(anonymous, "varkResults", "valid-anonymous-result");
    const validScores = { visual: 3, auditory: 3, readWrite: 3, kinesthetic: 3 };

    await assertSucceeds(setDoc(validRef, {
      scores: validScores,
      createdAt: serverTimestamp()
    }));
    await assertFails(getDoc(validRef));
    await assertFails(updateDoc(validRef, { scores: validScores }));
    await assertFails(deleteDoc(validRef));

    await assertFails(setDoc(doc(anonymous, "varkResults", "invalid-total"), {
      scores: { visual: 4, auditory: 3, readWrite: 2, kinesthetic: 2 },
      createdAt: serverTimestamp()
    }));
    await assertFails(setDoc(doc(anonymous, "varkResults", "extra-score-key"), {
      scores: { ...validScores, email: "not-allowed" },
      createdAt: serverTimestamp()
    }));
    await assertFails(setDoc(doc(anonymous, "varkResults", "extra-document-field"), {
      scores: validScores,
      createdAt: serverTimestamp(),
      email: "not-allowed"
    }));

    const signedInMember = env.authenticatedContext("member", { email: "member@example.test" }).firestore();
    await assertFails(setDoc(doc(signedInMember, "varkResults", "signed-in-result"), {
      scores: validScores,
      createdAt: serverTimestamp()
    }));
    await assertFails(getDocs(collection(signedInMember, "varkResults")));

    const admin = env.authenticatedContext("bootstrap-admin", {
      email: "guocheju@gmail.com",
      email_verified: true
    }).firestore();
    const snapshot = await assertSucceeds(getDocs(collection(admin, "varkResults")));
    assert.equal(snapshot.size, 1);
    assert.deepEqual(snapshot.docs[0].data().scores, validScores);
  } finally {
    await env.cleanup();
  }
});
