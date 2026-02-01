import { Entity, Column, PrimaryColumn } from 'typeorm';

@Entity()
export class Balance {
  @PrimaryColumn()
  userId: string;

  @Column('decimal', { precision: 18, scale: 2, default: 0 })
  amount: number;
}
