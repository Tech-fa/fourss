import { DataSource, EntityManager } from 'typeorm';
import { Site } from '../../sites/entities/site.entity';
import { User } from '../../user/user.entity';
import { Team } from '../../teams/team.entity';
import { Role } from '../../permissions/role.entity';
import { JobRole } from '../../job-roles/entities/job-role.entity';
import { TeamMember } from '../../teams/team-member.entity';
import { UserJobRole } from '../../job-roles/entities/user-job-role.entity';
import { PeopleImportKind } from './people.kind';

type UserRow = {
  id: string;
  email: string;
  deleted: boolean;
  fname?: string;
  lname?: string;
  phone?: string;
  managerId?: string | null;
  primarySiteId?: string | null;
  isTopManagement?: boolean;
  userJobRoles?: { jobRoleId: string }[];
};

function buildPeopleKind(options: {
  users?: UserRow[];
  sites?: { id: string; name: string; code: string | null; deleted: boolean }[];
  actorAdmin?: boolean;
}) {
  const users = [...(options.users ?? [])];
  const sites = options.sites ?? [
    { id: 's1', name: 'Plant', code: 'P1', deleted: false },
  ];
  const teams = [{ id: 1, name: 'Ops', deleted: false }];
  const roles = [
    { id: 1, name: 'Observer', deleted: false },
    { id: 2, name: 'Admin', deleted: false },
  ];
  const jobRoles = [{ id: 'jr1', name: 'Welder', deleted: false, active: true }];
  const teamMembers = [
    {
      userId: 'actor',
      teamId: 1,
      roleId: options.actorAdmin ? 2 : 1,
    },
  ];

  const manager = {
    getRepository: jest.fn((entity: unknown) => {
      if (entity === Team) {
        return { find: jest.fn(async () => teams) };
      }
      if (entity === Role) {
        return { find: jest.fn(async () => roles) };
      }
      if (entity === JobRole) {
        return { find: jest.fn(async () => jobRoles) };
      }
      if (entity === Site) {
        return {
          createQueryBuilder: jest.fn(() => ({
            where: jest.fn().mockReturnThis(),
            andWhere: jest.fn().mockReturnThis(),
            getOne: jest.fn(async () => null),
          })),
        };
      }
      if (entity === User) {
        let emailFilter: string | undefined;
        const qb = {
          where: jest.fn().mockReturnThis(),
          andWhere: jest.fn().mockImplementation((_s, p: { email?: string }) => {
            emailFilter = p?.email;
            return qb;
          }),
          getOne: jest.fn(async () => {
            if (!emailFilter) return null;
            return (
              users.find(
                (u) =>
                  !u.deleted &&
                  u.email.toLowerCase() === emailFilter!.toLowerCase(),
              ) ?? null
            );
          }),
        };
        return {
          findOne: jest.fn(async ({ where }: { where: { id?: string } }) =>
            users.find((u) => u.id === where.id && !u.deleted),
          ),
          createQueryBuilder: jest.fn(() => qb),
          create: jest.fn((u) => u),
          save: jest.fn(async (u: UserRow) => {
            const idx = users.findIndex((x) => x.id === u.id);
            if (idx >= 0) users[idx] = { ...users[idx], ...u };
            else users.push(u);
            return u;
          }),
          update: jest.fn(async (id: string, patch: Partial<UserRow>) => {
            const u = users.find((x) => x.id === id);
            if (u) Object.assign(u, patch);
          }),
        };
      }
      if (entity === TeamMember) {
        return {
          find: jest.fn(async ({ where }: { where: { userId: string } }) =>
            teamMembers
              .filter((m) => m.userId === where.userId)
              .map((m) => ({
                ...m,
                role: roles.find((r) => r.id === m.roleId),
              })),
          ),
          findOne: jest.fn(),
          save: jest.fn(async (m: { userId: string; teamId: number; roleId: number }) => {
            teamMembers.push(m);
            return m;
          }),
          create: jest.fn((m) => m),
        };
      }
      if (entity === UserJobRole) {
        return {
          delete: jest.fn(),
          save: jest.fn(),
          create: jest.fn((r) => r),
        };
      }
      return {};
    }),
  } as unknown as EntityManager;

  let siteMatch: (typeof sites)[0] | null = null;
  const siteQb = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockImplementation((_sql, params?: { name?: string; code?: string }) => {
      if (params?.code || params?.name) {
        siteMatch =
          sites.find(
            (s) =>
              !s.deleted &&
              ((params.code &&
                s.code?.toLowerCase() === String(params.code).toLowerCase()) ||
                (params.name &&
                  s.name.toLowerCase() === String(params.name).toLowerCase())),
          ) ?? null;
      }
      return siteQb;
    }),
    getOne: jest.fn(async () => siteMatch),
  };
  const siteRepo = {
    createQueryBuilder: jest.fn(() => siteQb),
  };
  const orig = manager.getRepository;
  manager.getRepository = jest.fn((entity: unknown) => {
    if (entity === Site) return siteRepo;
    return orig(entity);
  });

  const queue = { sendEmail: jest.fn() };
  const kind = new PeopleImportKind({ manager } as DataSource, queue as any);
  return { kind, users, teamMembers, queue, manager };
}

function personRow(n: number, patch: Record<string, string> = {}) {
  return {
    row: n,
  errors: [] as [],
    data: {
      first_name: 'F',
      last_name: 'L',
      email: `user${n}@example.com`,
      phone: '416',
      team: 'Ops',
      role: 'Observer',
      job_roles: '',
      primary_site: '',
      manager_email: '',
      is_top_management: '',
      ...patch,
    },
  };
}

describe('PeopleImportKind validate (AC-2)', () => {
  it('reports 9 errors on the right rows and does not create users', async () => {
    const { kind, users, manager } = buildPeopleKind({});
    const siteRepo = manager.getRepository(Site);
    siteRepo.createQueryBuilder = jest.fn(() => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getOne: jest.fn(async () => null),
    })) as typeof siteRepo.createQueryBuilder;

    const rows = [
      personRow(1, { email: 'bad' }),
      personRow(2, { email: 'dup@example.com' }),
      personRow(3, { email: 'dup@example.com' }),
      personRow(4, { team: 'Missing Team' }),
      personRow(5, { role: 'Missing Role' }),
      personRow(6, { role: 'Admin' }),
      personRow(7, { job_roles: 'Missing Job Role' }),
      personRow(8, { primary_site: 'Missing Site' }),
      personRow(9, { manager_email: 'missing-mgr@example.com' }),
      personRow(10, { email: 'loopa@example.com', manager_email: 'loopb@example.com' }),
      personRow(11, { email: 'loopb@example.com', manager_email: 'loopa@example.com' }),
      personRow(12, { email: 'clean@example.com' }),
    ];

    const result = await kind.validate(rows, { actorId: 'actor', teamIds: [1] });
    const map = new Map(result.map((r) => [r.row, r.errors]));

    expect(map.get(1)).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'IMPORT_014' })]),
    );
    expect(map.get(2)).toEqual([]);
    expect(map.get(3)).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'IMPORT_013' })]),
    );
    expect(map.get(4)).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'IMPORT_015' })]),
    );
    expect(map.get(5)).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'IMPORT_016' })]),
    );
    expect(map.get(6)).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'IMPORT_017' })]),
    );
    expect(map.get(7)).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'IMPORT_018' })]),
    );
    expect(map.get(8)).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'IMPORT_019' })]),
    );
    expect(map.get(9)).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'IMPORT_020' })]),
    );
    expect(map.get(10)!.length).toBeGreaterThan(0);
    expect(map.get(10)).toEqual(
      expect.arrayContaining([expect.objectContaining({ code: 'IMPORT_021' })]),
    );
    expect(map.get(11)!.length).toBeGreaterThan(0);
    expect(map.get(12)).toEqual([]);

    const codes = new Set(
      result.flatMap((r) => r.errors.map((e) => e.code)),
    );
    expect([...codes]).toEqual(
      expect.arrayContaining([
        'IMPORT_013',
        'IMPORT_014',
        'IMPORT_015',
        'IMPORT_016',
        'IMPORT_017',
        'IMPORT_018',
        'IMPORT_019',
        'IMPORT_020',
        'IMPORT_021',
      ]),
    );
    expect(users.filter((u) => !u.deleted)).toHaveLength(0);
  });
});

describe('PeopleImportKind commit (AC-4)', () => {
  it('creates 3, updates 1, queues 3 activation emails', async () => {
    const { kind, users, queue, manager } = buildPeopleKind({
      users: [
        {
          id: 'existing',
          email: 'existing@example.com',
          fname: 'Old',
          lname: 'Person',
          phone: '1',
          deleted: false,
          userJobRoles: [],
        },
      ],
    });
    const rows = [
      personRow(1, {
        email: 'mgr@example.com',
        first_name: 'Mgr',
        last_name: 'One',
      }),
      personRow(2, {
        email: 'w1@example.com',
        manager_email: 'mgr@example.com',
        primary_site: 'P1',
        job_roles: 'Welder',
      }),
      personRow(3, { email: 'w2@example.com', manager_email: 'mgr@example.com' }),
      personRow(4, {
        email: 'existing@example.com',
        first_name: 'New',
        last_name: 'Name',
        phone: '2',
      }),
    ];
    const validated = await kind.validate(rows, { actorId: 'actor', teamIds: [1] });
    expect(validated.every((r) => !r.errors.length)).toBe(true);
    const outcome = await kind.commit(validated, manager, { id: 'actor' });
    expect(outcome).toMatchObject({ created: 3, updated: 1 });
    await kind.afterCommit(outcome, { id: 'actor' }, outcome.pending);
    expect(queue.sendEmail).toHaveBeenCalledTimes(3);
    expect(users).toHaveLength(4);
  });
});