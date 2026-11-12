import { instanceToPlain } from 'class-transformer';
import { User } from './user.entity';

describe('User response serialization', () => {
  it('excludes password hashes from direct and nested user responses', () => {
    const user = Object.assign(new User(), {
      id: 'user-id', email: 'member@example.com', password: 'private-hash',
    });
    expect(instanceToPlain(user)).toEqual({ id: 'user-id', email: 'member@example.com' });
    expect(instanceToPlain({ host: user })).toEqual({
      host: { id: 'user-id', email: 'member@example.com' },
    });
    expect(user.password).toBe('private-hash');
  });
});
