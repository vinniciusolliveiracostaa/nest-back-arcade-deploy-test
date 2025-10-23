import { PartialType } from '@nestjs/mapped-types';
import { CreateSearchGeneralDto } from './create-search-general.dto';

export class UpdateSearchGeneralDto extends PartialType(CreateSearchGeneralDto) {}
