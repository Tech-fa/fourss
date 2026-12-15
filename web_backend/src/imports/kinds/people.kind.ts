import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { randomInt } from 'crypto';
import { DataSource, EntityManager } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { EmailType } from '../../common/dto';
import { UserJobRole } from '../../job-roles/entities/user-job-role.entity';
import { JobRole } from '../../job-roles/entities/job-role.entity';
import { QueuePublisher } from '../../queue/queue.publisher';
import { Role } from '../../permissions/role.entity';
import { Team } from '../../teams/team.entity';
import { TeamMember } from '../../teams/team-member.entity';
import { User } from '../../user/user.entity';
import { userPermission } from '../../permissions/permissions';
import { hashPassword } from '../../util/helper-util';
import type {
  ImportColumnDef,
  ImportKindDef,
  ImportCommitSummary,
  ImportRowResult,
  ImportValidateContext,
} from '../import-kind.registry';
import { parseBoolean } from '../csv-parse';
import {
  isValidImportEmail,
  normalizeEmail,
  resolveSiteByCodeOrName,
  resolveUserByEmail,
  rowError,
} from './import-helpers';

export const PEOPLE_IMPORT_COLUMNS: ImportColumnDef[] = [
  { name: 'first_name', required: true, description: 'First name' },
  { name: 'last_name', required: true, description: 'Last name' },
  { name: 'email', required: true, description: 'Email address' },
  { name: 'phone', required: true, description: 'Phone' },
  { name: 'team', required: true, description: 'Team name' },
  { name: 'role', required: true, description: 'Permission role name' },
  { name: 'job_roles', required: false, description: 'Job role names (; separated)' },
  { name: 'primary_site', required: false, description: 'Primary site code or name' },
  { name: 'manager_email', required: false, description: 'Manager email' },
  {
    name: 'is_top_management',
    required: false,
    description: 'Top management flag (yes/no)',
  },
];

export type PeopleActivationPending = {
  email: string;
  name: string;
  addedByName: string;
  password: string;
};

@Injectable()
export class PeopleImportKind {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly queuePublisher: QueuePublisher,
  ) {}

  buildDef(): ImportKindDef {
    return {
      kind: 'people',
      labelKey: 'imports.kinds.people',
      permission: {
        subject: userPermission.subject,
        actions: ['read', 'create', 'update'],
      },
      columns: PEOPLE_IMPORT_COLUMNS,
      example: {
        first_name: 'Alex',
        last_name: 'Rivera',
        email: 'alex.rivera@example.com',
        phone: '416-555-0100',
        team: 'Operations',
        role: 'Observer',
        job_roles: 'Forklift operator',
        primary_site: 'NP1',
        manager_email: 'manager@example.com',
        is_top_management: 'no',
      },
      validate: (rows, ctx) => this.validate(rows, ctx),
      commit: (rows, manager, user) => this.commit(rows, manager, user),
      afterCommit: (summary, user, pending) =>
        this.afterCommit(summary, user, pending),
    };
  }

  private async isAdminUser(
    manager: EntityManager,
    userId: string,
  ): Promise<boolean> {
    const memberships = await manager.getRepository(TeamMember).find({
      where: { userId },
      relations: ['role'],
    });
    return memberships.some((m) => m.role?.name === 'Admin');
  }

  private async assertCanAssignRole(
    manager: EntityManager,
    actorId: string | undefined,
    targetUserId: string | undefined,
    role: Role,
  ): Promise<boolean> {
    if (!actorId) {
      return true;
    }
    if (role.name !== 'Admin') {
      return true;
    }
    if (await this.isAdminUser(manager, actorId)) {
      return true;
    }
    if (targetUserId && (await this.isAdminUser(manager, targetUserId))) {
      return true;
    }
    return false;
  }

  private emailsInFile(rows: ImportRowResult[]): Set<string> {
    const set = new Set<string>();
    for (const row of rows) {
      const email = row.data.email?.trim();
      if (email) {
        set.add(normalizeEmail(email));
      }
    }
    return set;
  }

  private managerLoop(
    rows: ImportRowResult[],
  ): Set<string> {
    const graph = new Map<string, string>();
    for (const row of rows) {
      const email = normalizeEmail(row.data.email ?? '');
      const manager = row.data.manager_email?.trim();
      if (email && manager) {
        graph.set(email, normalizeEmail(manager));
      }
    }
    const looping = new Set<string>();
    for (const start of graph.keys()) {
      const seen = new Set<string>();
      let current: string | undefined = start;
      while (current) {
        const next = graph.get(current);
        if (!next) {
          break;
        }
        if (next === start) {
          looping.add(start);
          break;
        }
        if (seen.has(current)) {
          break;
        }
        seen.add(current);
        current = next;
      }
    }
    return looping;
  }

  async validate(
    rows: ImportRowResult[],
    ctx: ImportValidateContext,
  ): Promise<ImportRowResult[]> {
    const manager = this.dataSource.manager;
    const fileEmails = this.emailsInFile(rows);
    const dupEmails = new Map<string, number>();
    const loopEmails = this.managerLoop(rows);

    const teams = await manager.getRepository(Team).find({
      where: { deleted: false },
    });
    const teamByName = new Map(
      teams.map((t) => [t.name.trim().toLowerCase(), t]),
    );
    const roles = await manager.getRepository(Role).find({
      where: { deleted: false },
    });
    const roleByName = new Map(
      roles.map((r) => [r.name.trim().toLowerCase(), r]),
    );
    const jobRoles = await manager.getRepository(JobRole).find({
      where: { deleted: false, active: true },
    });
    const jobRoleByName = new Map(
      jobRoles.map((r) => [r.name.trim().toLowerCase(), r]),
    );

    const out: ImportRowResult[] = [];
    for (const row of rows) {
      const errors = [...row.errors];
      const data = row.data;

      if (!data.first_name?.trim()) {
        errors.push(rowError('first_name', 'IMPORT_022'));
      }
      if (!data.last_name?.trim()) {
        errors.push(rowError('last_name', 'IMPORT_022'));
      }
      if (!data.phone?.trim()) {
        errors.push(rowError('phone', 'IMPORT_022'));
      }
      if (!data.team?.trim()) {
        errors.push(rowError('team', 'IMPORT_022'));
      }
      if (!data.role?.trim()) {
        errors.push(rowError('role', 'IMPORT_022'));
      }

      const emailRaw = data.email?.trim() ?? '';
      if (!emailRaw) {
        errors.push(rowError('email', 'IMPORT_022'));
      } else if (!isValidImportEmail(emailRaw)) {
        errors.push(rowError('email', 'IMPORT_014'));
      } else {
        const key = normalizeEmail(emailRaw);
        const other = dupEmails.get(key);
        if (other !== undefined) {
          errors.push(rowError('email', 'IMPORT_013'));
        } else {
          dupEmails.set(key, row.row);
        }
        if (loopEmails.has(key)) {
          errors.push(rowError('manager_email', 'IMPORT_021'));
        }
      }

      let team: Team | undefined;
      if (data.team?.trim()) {
        team = teamByName.get(data.team.trim().toLowerCase());
        if (!team) {
          errors.push(rowError('team', 'IMPORT_015'));
        }
      }

      let permRole: Role | undefined;
      if (data.role?.trim()) {
        permRole = roleByName.get(data.role.trim().toLowerCase());
        if (!permRole) {
          errors.push(rowError('role', 'IMPORT_016'));
        } else if (ctx.actorId) {
          const existing = await resolveUserByEmail(manager, emailRaw);
          const allowed = await this.assertCanAssignRole(
            manager,
            ctx.actorId,
            existing?.id,
            permRole,
          );
          if (!allowed) {
            errors.push(rowError('role', 'IMPORT_017'));
          }
        }
      }

      if (data.job_roles?.trim()) {
        const names = data.job_roles
          .split(';')
          .map((n) => n.trim())
          .filter(Boolean);
        for (const name of names) {
          if (!jobRoleByName.has(name.toLowerCase())) {
            errors.push(rowError('job_roles', 'IMPORT_018'));
            break;
          }
        }
      }

      if (data.primary_site?.trim()) {
        const site = await resolveSiteByCodeOrName(manager, data.primary_site);
        if (!site) {
          errors.push(rowError('primary_site', 'IMPORT_019'));
        }
      }

      if (data.manager_email?.trim()) {
        if (!isValidImportEmail(data.manager_email)) {
          errors.push(rowError('manager_email', 'IMPORT_014'));
        } else {
          const mgr = normalizeEmail(data.manager_email);
          const inFile = fileEmails.has(mgr);
          const inDb = await resolveUserByEmail(manager, data.manager_email);
          if (!inFile && !inDb) {
            errors.push(rowError('manager_email', 'IMPORT_020'));
          }
        }
      }

      if (data.is_top_management?.trim()) {
        if (parseBoolean(data.is_top_management) === null) {
          errors.push(rowError('is_top_management', 'IMPORT_023'));
        }
      }

      if (!errors.length && team && permRole) {
        // row syntactically valid
      }

      out.push({ ...row, errors });
    }
    return out;
  }

  private createRandomPassword(length = 16): string {
    const lowers = 'abcdefghijkmnopqrstuvwxyz';
    const uppers = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const digits = '23456789';
    const specials = '@$!%*?&-_';
    const all = lowers + uppers + digits + specials;
    const chars = [
      lowers[randomInt(lowers.length)],
      uppers[randomInt(uppers.length)],
      digits[randomInt(digits.length)],
      specials[randomInt(specials.length)],
    ];
    while (chars.length < length) {
      chars.push(all[randomInt(all.length)]);
    }
    return chars.join('');
  }

  private parseJobRoleIds(
    data: Record<string, string>,
    jobRoleByName: Map<string, JobRole>,
  ): string[] {
    if (!data.job_roles?.trim()) {
      return [];
    }
    return data.job_roles
      .split(';')
      .map((n) => n.trim())
      .filter(Boolean)
      .map((name) => jobRoleByName.get(name.toLowerCase())!.id);
  }

  private userRowMatches(
    user: User,
    data: Record<string, string>,
    jobRoleIds: string[],
    primarySiteId: string | null,
    managerId: string | null,
    topMgmt: boolean,
  ): boolean {
    const currentJobIds = (user.userJobRoles ?? [])
      .map((link) => link.jobRoleId)
      .sort();
    const nextJobIds = [...jobRoleIds].sort();
    return (
      user.fname === data.first_name.trim() &&
      user.lname === data.last_name.trim() &&
      (user.phone ?? '') === data.phone.trim() &&
      (user.primarySiteId ?? null) === primarySiteId &&
      (user.managerId ?? null) === managerId &&
      !!user.isTopManagement === topMgmt &&
      JSON.stringify(currentJobIds) === JSON.stringify(nextJobIds)
    );
  }

  async commit(
    rows: ImportRowResult[],
    manager: EntityManager,
    actor: { id: string },
  ) {
    const validated = await this.validate(rows, {
      actorId: actor.id,
      teamIds: [],
    });
    const validRows = validated.filter((r) => r.errors.length === 0);

    const teams = await manager.getRepository(Team).find({
      where: { deleted: false },
    });
    const teamByName = new Map(
      teams.map((t) => [t.name.trim().toLowerCase(), t]),
    );
    const roles = await manager.getRepository(Role).find({
      where: { deleted: false },
    });
    const roleByName = new Map(
      roles.map((r) => [r.name.trim().toLowerCase(), r]),
    );
    const jobRoles = await manager.getRepository(JobRole).find({
      where: { deleted: false, active: true },
    });
    const jobRoleByName = new Map(
      jobRoles.map((r) => [r.name.trim().toLowerCase(), r]),
    );

    const activations: PeopleActivationPending[] = [];
    const actorUser = await manager.getRepository(User).findOne({
      where: { id: actor.id, deleted: false },
    });
    const addedByName = actorUser?.fname ?? 'Administrator';

    let created = 0;
    let updated = 0;
    let unchanged = 0;

    const emailToUserId = new Map<string, string>();

    for (const row of validRows) {
      const data = row.data;
      const email = normalizeEmail(data.email);
      let user = await resolveUserByEmail(manager, data.email);
      const team = teamByName.get(data.team.trim().toLowerCase())!;
      const permRole = roleByName.get(data.role.trim().toLowerCase())!;
      const topMgmt = parseBoolean(data.is_top_management ?? '') ?? false;

      let primarySiteId: string | null = null;
      if (data.primary_site?.trim()) {
        const site = await resolveSiteByCodeOrName(manager, data.primary_site);
        primarySiteId = site?.id ?? null;
      }

      const jobRoleIds = this.parseJobRoleIds(data, jobRoleByName);

      if (!user) {
        const plainPassword = this.createRandomPassword();
        const id = uuidv4();
        const now = Date.now();
        user = manager.getRepository(User).create({
          id,
          email: data.email.trim(),
          fname: data.first_name.trim(),
          lname: data.last_name.trim(),
          phone: data.phone.trim(),
          password: await hashPassword(plainPassword),
          createdAt: now,
          failedLogins: 0,
          isActive: true,
          createdById: actor.id,
          isTopManagement: topMgmt,
          primarySiteId,
          deleted: false,
        });
        await manager.getRepository(User).save(user);
        emailToUserId.set(email, id);
        activations.push({
          email: user.email,
          name: user.fname,
          addedByName,
          password: plainPassword,
        });
        created += 1;

        await this.ensureTeamMembership(manager, id, team.id, permRole.id);
        await this.replaceUserJobRoles(manager, id, jobRoleIds);
      } else {
        emailToUserId.set(email, user.id);
        const withRoles = await manager.getRepository(User).findOne({
          where: { id: user.id },
          relations: ['userJobRoles'],
        });
        const managerIdBefore = user.managerId ?? null;
        const matches = this.userRowMatches(
          withRoles ?? user,
          data,
          jobRoleIds,
          primarySiteId,
          managerIdBefore,
          topMgmt,
        );
        user.fname = data.first_name.trim();
        user.lname = data.last_name.trim();
        user.phone = data.phone.trim();
        user.isTopManagement = topMgmt;
        user.primarySiteId = primarySiteId;
        await manager.getRepository(User).save(user);
        await this.ensureTeamMembership(manager, user.id, team.id, permRole.id);
        await this.replaceUserJobRoles(manager, user.id, jobRoleIds);
        const withMgr = await manager.getRepository(User).findOne({
          where: { id: user.id },
        });
        const finalMatch =
          matches &&
          (withMgr?.managerId ?? null) === managerIdBefore &&
          !data.manager_email?.trim();
        if (finalMatch) {
          unchanged += 1;
        } else {
          updated += 1;
        }
      }
    }

    for (const row of validRows) {
      const data = row.data;
      if (!data.manager_email?.trim()) {
        continue;
      }
      const email = normalizeEmail(data.email);
      const userId = emailToUserId.get(email);
      if (!userId) continue;
      const mgrEmail = normalizeEmail(data.manager_email);
      let managerId = emailToUserId.get(mgrEmail);
      if (!managerId) {
        const mgr = await resolveUserByEmail(manager, data.manager_email);
        managerId = mgr?.id;
      }
      if (managerId === userId) {
        throw new Error('Manager chain loop');
      }
      await manager.getRepository(User).update(userId, {
        managerId: managerId ?? null,
      });
    }

    const summary: ImportCommitSummary = { created, updated, unchanged };
    return { ...summary, pending: activations satisfies PeopleActivationPending[] };
  }

  private async ensureTeamMembership(
    manager: EntityManager,
    userId: string,
    teamId: number,
    roleId: number,
  ) {
    const repo = manager.getRepository(TeamMember);
    const existing = await repo.findOne({
      where: { userId, teamId },
    });
    if (existing) {
      if (existing.roleId !== roleId) {
        existing.roleId = roleId;
        await repo.save(existing);
      }
      return;
    }
    await repo.save(
      repo.create({
        userId,
        teamId,
        roleId,
      }),
    );
  }

  private async replaceUserJobRoles(
    manager: EntityManager,
    userId: string,
    jobRoleIds: string[],
  ) {
    const repo = manager.getRepository(UserJobRole);
    await repo.delete({ userId });
    if (!jobRoleIds.length) {
      return;
    }
    const now = Date.now();
    const rows = jobRoleIds.map((jobRoleId) =>
      repo.create({
        id: uuidv4(),
        userId,
        jobRoleId,
        createdAt: now,
      }),
    );
    await repo.save(rows);
  }

  async afterCommit(
    _summary: ImportCommitSummary,
    _user: { id: string },
    pending?: unknown,
  ) {
    const activations = pending as PeopleActivationPending[] | undefined;
    if (!activations?.length) {
      return;
    }
    const link = `${process.env.FRONTEND_URL ?? ''}/login`.replace(/\/$/, '') || '/login';
    for (const item of activations) {
      this.queuePublisher.sendEmail({
        to: item.email,
        type: EmailType.ACTIVATION,
        replaceString: {
          name: item.name,
          added_by: item.addedByName,
          password: item.password,
          link,
        },
      });
    }
  }
}