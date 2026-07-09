import { Injectable, Logger } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../database/prisma.service';

export interface CreateAuthUserDto {
  email: string;
  password: string;
  isActive?: boolean;
}

@Injectable()
export class AuthUsersService {
  private readonly logger = new Logger(AuthUsersService.name);

  constructor(private readonly prisma: PrismaService) {}

  async create(data: CreateAuthUserDto) {
    // Normalize email before logging and storing
    const normalizedEmail = data.email.toLowerCase().trim();
    this.logger.log('Creating auth user with email:', normalizedEmail);

    // Hash the password
    const hashedPassword = await bcrypt.hash(data.password, 12);

    return await this.prisma.authUser.create({
      data: {
        email: normalizedEmail,
        password: hashedPassword,
        isActive: data.isActive ?? true,
        updatedAt: new Date(),
      },
    });
  }

  async findByEmail(email: string) {
    // Normalize email for consistent lookup
    const normalizedEmail = email.toLowerCase().trim();
    this.logger.log('Finding auth user by email:', normalizedEmail);
    return await this.prisma.authUser.findUnique({
      where: { email: normalizedEmail },
    });
  }

  async validateCredentials(email: string, password: string) {
    // Normalize email for consistent lookup
    const normalizedEmail = email.toLowerCase().trim();
    this.logger.log('Validating credentials for email:', normalizedEmail);

    const authUser = await this.findByEmail(normalizedEmail);
    if (!authUser) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, authUser.password);
    if (!isPasswordValid) {
      return null;
    }

    return authUser;
  }

  async findById(id: string) {
    this.logger.log('Finding auth user by id:', id);
    return await this.prisma.authUser.findUnique({
      where: { id },
    });
  }

  async deleteUser(id: string) {
    this.logger.log('Deleting auth user by id:', id);
    return await this.prisma.authUser.delete({
      where: { id },
    });
  }

  async updatePassword(userId: string, newPassword: string) {
    this.logger.log('Updating password for user:', userId);
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    return await this.prisma.authUser.update({
      where: { id: userId },
      data: {
        password: hashedPassword,
        updatedAt: new Date(),
      },
    });
  }
}
