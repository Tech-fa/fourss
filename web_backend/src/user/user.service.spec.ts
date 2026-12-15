import { BadRequestException } from '@nestjs/common';
import { UsersService } from './user.service';
import { User } from './user.entity';

describe('UsersService.updateReminderDelivery', () => {
  const user: User = {
    id: 'u1',
    fname: 'A',
    lname: 'B',
    email: 'a@example.com',
    phone: '1',
    createdAt: 1,
    password: 'x',
    failedLogins: 0,
    isActive: true,
    deleted: false,
    reminderDelivery: 'immediate',
  } as User;

  function serviceFor() {
    let delivery: 'immediate' | 'daily_digest' = 'immediate';
    const repo = {
      update: jest.fn(async (_id: string, data: { reminderDelivery: typeof delivery }) => {
        delivery = data.reminderDelivery;
      }),
      findOne: jest.fn(async () => user),
    };
    const service = new UsersService(
      repo as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );
    jest
      .spyOn(service, 'findBy')
      .mockImplementation(async () => ({ ...user, reminderDelivery: delivery }));
    return { service, repo };
  }

  it('updates daily_digest and immediate preferences', async () => {
    const { service, repo } = serviceFor();
    let profile = await service.updateReminderDelivery('u1', 'daily_digest');
    expect(profile.reminderDelivery).toBe('daily_digest');
    expect(repo.update).toHaveBeenCalledWith('u1', {
      reminderDelivery: 'daily_digest',
    });
    profile = await service.updateReminderDelivery('u1', 'immediate');
    expect(profile.reminderDelivery).toBe('immediate');
  });

  it('refuses unknown delivery modes', async () => {
    const { service } = serviceFor();
    await expect(
      service.updateReminderDelivery('u1', 'weekly'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});