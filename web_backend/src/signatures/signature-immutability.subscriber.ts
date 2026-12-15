import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { InjectConnection } from '@nestjs/typeorm';
import {
  Connection,
  EntitySubscriberInterface,
  RemoveEvent,
  SoftRemoveEvent,
  UpdateEvent,
} from 'typeorm';
import { Signature } from './signature.entity';
import { signatureHttpError } from './signatures.errors';

@Injectable()
export class SignatureImmutabilitySubscriber
  implements EntitySubscriberInterface<Signature>
{
  constructor(@InjectConnection() private readonly connection: Connection) {
    connection.subscribers.push(this);
  }

  listenTo() {
    return Signature;
  }

  beforeUpdate(event: UpdateEvent<Signature>): void {
    if (event.entity) {
      throw new BadRequestException(signatureHttpError('SIGNATURE_001'));
    }
  }

  beforeRemove(event: RemoveEvent<Signature>): void {
    if (event.entity) {
      throw new BadRequestException(signatureHttpError('SIGNATURE_001'));
    }
  }

  beforeSoftRemove(event: SoftRemoveEvent<Signature>): void {
    if (event.entity) {
      throw new BadRequestException(signatureHttpError('SIGNATURE_001'));
    }
  }
}