import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WHEREBY_CONFIG } from '../validation-queue/validation-queue.constants';

export interface WherebyMeetingResponse {
  meetingId: string;
  startDate: string;
  endDate: string;
  roomUrl: string;
  hostRoomUrl: string;
}

interface CreateMeetingDto {
  endDate: string;
  fields?: string[];
  isLocked?: boolean;
  roomNamePrefix?: string;
  roomMode?: 'group' | 'normal';
}

@Injectable()
export class WherebyService {
  private readonly logger = new Logger(WherebyService.name);
  private readonly apiKey: string;
  private readonly apiUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.get<string>('WHEREBY_API_KEY') ?? '';
    this.apiUrl =
      this.configService.get<string>('WHEREBY_API_URL') ??
      'https://api.whereby.dev/v1';

    if (!this.apiKey) {
      this.logger.warn('WHEREBY_API_KEY not configured');
    }
  }

  private async fetchWithTimeout(
    url: string,
    options: RequestInit,
    timeoutMs: number = WHEREBY_CONFIG.FETCH_TIMEOUT_MS,
  ): Promise<Response> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      return response;
    } finally {
      clearTimeout(timeout);
    }
  }

  async createValidationMeeting(
    userId: string,
  ): Promise<WherebyMeetingResponse> {
    const endDate = new Date();
    endDate.setHours(
      endDate.getHours() + WHEREBY_CONFIG.DEFAULT_MEETING_DURATION_HOURS,
    );

    const meetingData: CreateMeetingDto = {
      endDate: endDate.toISOString(),
      fields: [...WHEREBY_CONFIG.FIELDS],
      isLocked: WHEREBY_CONFIG.IS_LOCKED,
      roomNamePrefix: WHEREBY_CONFIG.ROOM_NAME_PREFIX,
      roomMode: WHEREBY_CONFIG.ROOM_MODE,
    };

    try {
      this.logger.log(
        `Creating Whereby meeting for user validation: ${userId}`,
      );

      const response = await this.fetchWithTimeout(`${this.apiUrl}/meetings`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(meetingData),
      });

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(
          `Whereby API error: ${response.status} - ${errorText}`,
        );
        throw new Error(`Failed to create Whereby meeting: ${response.status}`);
      }

      const data: WherebyMeetingResponse = await response.json();
      this.logger.log(`Whereby meeting created: ${data.meetingId}`);

      return data;
    } catch (error) {
      this.logger.error(`Error creating Whereby meeting: ${error}`);
      throw error;
    }
  }

  async deleteMeeting(meetingId: string): Promise<void> {
    try {
      this.logger.log(`Deleting Whereby meeting: ${meetingId}`);

      const response = await this.fetchWithTimeout(
        `${this.apiUrl}/meetings/${meetingId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
          },
        },
      );

      if (!response.ok && response.status !== 404) {
        const errorText = await response.text();
        this.logger.error(
          `Whereby API error deleting meeting: ${response.status} - ${errorText}`,
        );
        throw new Error(
          `Failed to delete Whereby meeting: ${response.status}`,
        );
      }

      this.logger.log(`Whereby meeting deleted: ${meetingId}`);
    } catch (error) {
      this.logger.error(`Error deleting Whereby meeting: ${error}`);
      throw error;
    }
  }

  async getMeeting(meetingId: string): Promise<WherebyMeetingResponse> {
    try {
      const response = await this.fetchWithTimeout(
        `${this.apiUrl}/meetings/${meetingId}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
          },
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(
          `Whereby API error getting meeting: ${response.status} - ${errorText}`,
        );
        throw new Error(`Failed to get Whereby meeting: ${response.status}`);
      }

      const data: WherebyMeetingResponse = await response.json();
      return data;
    } catch (error) {
      this.logger.error(`Error getting Whereby meeting: ${error}`);
      throw error;
    }
  }
}
