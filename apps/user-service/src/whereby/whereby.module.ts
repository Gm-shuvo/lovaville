import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { WherebyService } from './whereby.service';

@Module({
  imports: [ConfigModule],
  providers: [WherebyService],
  exports: [WherebyService],
})
export class WherebyModule {}
