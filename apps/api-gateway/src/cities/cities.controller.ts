import { Controller, Get, Inject, Query } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { CityDto, MicroserviceClient, SearchCitiesDto } from '@app/common';
import { CITY_PATTERNS, MICROSERVICE_TOKENS } from '@app/microservices';

@Controller('cities')
export class CitiesController {
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    @Inject(MICROSERVICE_TOKENS.USER_SERVICE) private readonly userService: ClientProxy,
  ) {}

  @Get('search')
  async searchCities(@Query() searchDto: SearchCitiesDto): Promise<CityDto[]> {
    return await this.microserviceClient.sendAndUnwrap<CityDto[]>(
      this.userService,
      CITY_PATTERNS.SEARCH_CITIES,
      searchDto,
      { operation: 'search cities', timeout: 5000 },
    );
  }
}
