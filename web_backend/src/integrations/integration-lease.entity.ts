import { Column, Entity, PrimaryColumn } from "typeorm";
import { epochMillisTransformer } from '../util/epoch-millis.transformer';

@Entity("integration_leases")
export class IntegrationLease {
  @PrimaryColumn({ name: "integration_id", type: "varchar", length: 36 })
  integrationId: string;

  @Column({ type: "varchar", length: 64 })
  owner: string;

  @Column({ name: "expires_at", type: "bigint", transformer: epochMillisTransformer })
  expiresAt: string;
}
