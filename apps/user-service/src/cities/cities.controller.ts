import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CityDto, SearchCitiesDto } from '@app/common/dto/cities';
import { CITY_PATTERNS } from '@app/microservices';
import { CitiesService } from './cities.service';

@Controller()
export class CitiesController {
  constructor(private readonly citiesService: CitiesService) {}

  @MessagePattern(CITY_PATTERNS.SEARCH_CITIES)
  async searchCities(@Payload() searchDto: SearchCitiesDto): Promise<CityDto[]> {
    return this.citiesService.searchCities(searchDto);
  }
}
