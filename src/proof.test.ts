// Proof for 12.1: CI test job must fail. Never merge.
it('fails on purpose', () => {
  expect(1).toBe(2);
});
