import { ConsultationRecordRegistry } from './consultation-record.registry';
import { CONSULTATION_RECORD_TYPES } from './consultation.enums';

describe('ConsultationRecordRegistry', () => {
  it('registers all five parent types', () => {
    const registry = new ConsultationRecordRegistry();
    for (const type of Object.values(CONSULTATION_RECORD_TYPES)) {
      registry.register({
        type,
        permissionSubject: 'test',
        teamOf: async () => 1,
        title: async () => 'title',
        link: () => '/x',
        listInPeriod: async () => [],
      });
    }
    expect(registry.list().map((d) => d.type).sort()).toEqual(
      Object.values(CONSULTATION_RECORD_TYPES).sort(),
    );
  });

  it('participationTrackedTypes filters tracked registrations', () => {
    const registry = new ConsultationRecordRegistry();
    registry.register({
      type: 'a',
      permissionSubject: 'x',
      participationTracked: true,
      teamOf: async () => 1,
      title: async () => 't',
      link: () => '/a',
      listInPeriod: async () => [],
    });
    registry.register({
      type: 'b',
      permissionSubject: 'x',
      teamOf: async () => 1,
      title: async () => 't',
      link: () => '/b',
      listInPeriod: async () => [],
    });
    expect(registry.participationTrackedTypes()).toHaveLength(1);
    expect(() => registry.require('missing')).toThrow();
  });
});