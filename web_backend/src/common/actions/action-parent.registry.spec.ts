import { ActionParentRegistry } from './action-parent.registry';

describe('ActionParentRegistry (AC-2)', () => {
  it('registers and returns parent definitions', () => {
    const registry = new ActionParentRegistry();
    registry.register({
      type: 'nc',
      permissionSubject: 'non_conformities',
      teamOf: async () => 1,
      title: async () => 'NC title',
      link: () => '/act/non-conformities/x',
    });
    expect(registry.get('nc')?.type).toBe('nc');
    expect(registry.listTypes()).toEqual(['nc']);
    expect(() =>
      registry.register({
        type: 'nc',
        permissionSubject: 'non_conformities',
        teamOf: async () => null,
        title: async () => null,
        link: () => '/',
      }),
    ).toThrow(/already registered/);
  });
});