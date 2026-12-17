import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { setLogLevel } from 'firebase/firestore';
import { readFileSync } from 'node:fs';

const DENIED = { code: 'permission-denied' };

let env: RulesTestEnvironment;

beforeAll(async () => {
  // Denials are the expected result here; the SDK logs each one as a warning.
  setLogLevel('error');
  env = await initializeTestEnvironment({
    projectId: 'demo-gsmdcans',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});

beforeEach(async () => {
  await env.clearFirestore();
  // Seed with rules off, so update and delete hit a document that exists.
  await env.withSecurityRulesDisabled(async (context) => {
    await context.firestore().doc('events/e1').set({ name: 'Seeded' });
  });
});

afterAll(async () => {
  await env.cleanup();
});

describe('catch-all deny', () => {
  it('denies a signed-out read', async () => {
    const db = env.unauthenticatedContext().firestore();
    await expect(db.doc('events/e1').get()).rejects.toMatchObject(DENIED);
  });

  it('denies a signed-in read', async () => {
    const db = env.authenticatedContext('alice').firestore();
    await expect(db.doc('events/e1').get()).rejects.toMatchObject(DENIED);
  });

  it('denies a signed-in create', async () => {
    const db = env.authenticatedContext('alice').firestore();
    await expect(db.doc('events/e2').set({ name: 'New' })).rejects.toMatchObject(DENIED);
  });

  it('denies a signed-in update', async () => {
    const db = env.authenticatedContext('alice').firestore();
    await expect(db.doc('events/e1').update({ name: 'Changed' })).rejects.toMatchObject(DENIED);
  });

  it('denies a signed-in delete', async () => {
    const db = env.authenticatedContext('alice').firestore();
    await expect(db.doc('events/e1').delete()).rejects.toMatchObject(DENIED);
  });

  it('denies a nested read and write', async () => {
    const db = env.authenticatedContext('alice').firestore();
    const nested = db.doc('events/e1/attendees/a1');
    await expect(nested.get()).rejects.toMatchObject(DENIED);
    await expect(nested.set({ name: 'Nested' })).rejects.toMatchObject(DENIED);
  });

  it('denies signed-out writes', async () => {
    const db = env.unauthenticatedContext().firestore();
    await expect(db.doc('events/e2').set({ name: 'New' })).rejects.toMatchObject(DENIED);
    await expect(db.doc('events/e1').update({ name: 'Changed' })).rejects.toMatchObject(DENIED);
    await expect(db.doc('events/e1').delete()).rejects.toMatchObject(DENIED);
  });

  // Queries are checked as `list`, separately from single-document `get`.
  it('denies listing a collection', async () => {
    const db = env.authenticatedContext('alice').firestore();
    await expect(db.collection('events').get()).rejects.toMatchObject(DENIED);
  });

  it('denies a collection-group query', async () => {
    const db = env.authenticatedContext('alice').firestore();
    await expect(db.collectionGroup('attendees').get()).rejects.toMatchObject(DENIED);
  });

  // A user's own document is the usual first exception, so check it's closed too.
  it('denies reading and writing your own user document', async () => {
    const db = env.authenticatedContext('alice').firestore();
    const own = db.doc('users/alice');
    await expect(own.get()).rejects.toMatchObject(DENIED);
    await expect(own.set({ name: 'Alice' })).rejects.toMatchObject(DENIED);
  });
});
