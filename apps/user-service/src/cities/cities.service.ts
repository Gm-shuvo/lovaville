import { Injectable, Logger } from '@nestjs/common';
import { CityDto, SearchCitiesDto } from '@app/common/dto/cities';

interface NominatimResult {
  place_id: number;
  display_name: string;
  name: string;
  type: string;
  class: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
    country_code?: string;
  };
}

@Injectable()
export class CitiesService {
  private readonly logger = new Logger(CitiesService.name);
  private readonly nominatimBaseUrl = 'https://nominatim.openstreetmap.org/search';
  private lastRequestTime = 0;
  private readonly MIN_REQUEST_INTERVAL = 1000; // 1 second (Nominatim rate limit)

  async searchCities(searchDto: SearchCitiesDto): Promise<CityDto[]> {
    const { query, maxResults = 10, countryCode } = searchDto;

    if (!query || query.length < 2) {
      return [];
    }

    // Rate limiting - Nominatim requires max 1 request per second
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    if (timeSinceLastRequest < this.MIN_REQUEST_INTERVAL) {
      await new Promise(resolve =>
        setTimeout(resolve, this.MIN_REQUEST_INTERVAL - timeSinceLastRequest)
      );
    }
    this.lastRequestTime = Date.now();

    try {
      const params = new URLSearchParams({
        q: query,
        format: 'json',
        limit: String(maxResults),
        addressdetails: '1',
        'accept-language': 'en',
      });

      if (countryCode) {
        params.append('countrycodes', countryCode.toLowerCase());
      }

      const url = `${this.nominatimBaseUrl}?${params.toString()}`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Lovaville.com/1.0 (contact@moderering.com)',
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        this.logger.warn(`Nominatim API returned ${response.status}`);
        return [];
      }

      const data = (await response.json()) as NominatimResult[];

      if (!Array.isArray(data)) {
        this.logger.warn('Invalid Nominatim response format');
        return [];
      }

      const citiesMap = new Map<string, CityDto>();

      data.forEach((result) => {
        const cityName =
          result.address?.city ??
          result.address?.town ??
          result.address?.village ??
          result.name;
        const state = result.address?.state ?? '';
        const country = result.address?.country ?? '';
        const countryCode = result.address?.country_code?.toUpperCase() ?? '';

        const displayName = this.formatDisplayName(cityName, state, country);

        if (!citiesMap.has(displayName)) {
          citiesMap.set(displayName, {
            name: cityName,
            adminName: state,
            countryCode,
            countryName: country,
            population: 0,
            displayName,
          });
        }
      });

      return Array.from(citiesMap.values());
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          this.logger.warn('Nominatim API request timed out');
        } else {
          this.logger.error(
            `Failed to search cities from Nominatim: ${error.message}`,
          );
        }
      } else {
        this.logger.error('Failed to search cities from Nominatim');
      }
      return [];
    }
  }

  private formatDisplayName(city: string, admin: string, country: string): string {
    const parts = [city];
    if (admin && admin !== city) parts.push(admin);
    if (country) parts.push(country);
    return parts.join(', ');
  }
}
