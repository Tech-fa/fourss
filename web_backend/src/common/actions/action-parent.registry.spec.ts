import { ActionParentRegistry } from './action-parent.registry';

describe('ActionParentRegistry (AC-2)', () => {
  it('registers a type and throws on duplicate', () => {
    const registry = new ActionParentRegistry();
    registry.register({
      type: 'test_parent',
      permissionSubject: 'test',
      teamOf: async () => 1,
      title: async () => 'Title',
      link: () => '/test/1',
    });
    expect(registry.get('test_parent')?.type).toBe('test_parent');
    expect(() =>
      registry.register({
        type: 'test_parent',
        permissionSubject: 'test',
        teamOf: async () => 1,
        title: async () => 't',
        link: () => '/',
      }),
    ).toThrow(/already registered/);
  });
});