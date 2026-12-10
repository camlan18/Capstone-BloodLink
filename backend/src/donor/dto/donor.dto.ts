import { IsString, IsNotEmpty, IsOptional, IsInt, IsBoolean, IsDateString, IsNumber, IsIn, MaxLength, MinLength } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO đặt lịch hiến máu theo lịch sẵn có, yêu cầu khẩn cấp hoặc đăng ký tự do tại cơ sở y tế.
 */
export class BookDonationSlotDto {
  @ApiProperty({ example: 1, description: 'ID của lịch hiến máu (Facility Schedule)', required: false })
  @IsInt()
  @IsOptional()
  schedule_id?: number;

  @ApiProperty({ example: 10, description: 'ID của yêu cầu máu khẩn cấp', required: false })
  @IsInt()
  @IsOptional()
  request_id?: number;

  @ApiProperty({ example: 5, description: 'ID của cơ sở y tế (nếu chưa có lịch)', required: false })
  @IsInt()
  @IsOptional()
  facility_id?: number;

  @ApiProperty({ example: '2026-06-28', description: 'Ngày đăng ký (nếu tạo lịch tự động)', required: false })
  @IsDateString()
  @IsOptional()
  specific_date?: string;

  @ApiProperty({ example: '08:00', description: 'Giờ dự kiến đến (nếu tạo lịch tự động)', required: false })
  @IsString()
  @IsOptional()
  expected_time?: string;

  @ApiProperty({ example: 'Tôi muốn hiến vào buổi sáng', description: 'Ghi chú thêm', required: false })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty({ example: true, description: 'Sàng lọc sức khỏe đạt', required: false })
  @IsBoolean()
  @IsOptional()
  is_health_cleared?: boolean;
}

/**
 * DTO cập nhật trạng thái một lượt đặt lịch hiến máu (COMPLETED, CANCELLED, NO_SHOW,...).
 */
export class UpdateSlotStatusDto {
  @ApiProperty({ example: 'COMPLETED', description: 'Trạng thái slot hiến máu (VD: PENDING, CONFIRMED, ARRIVED, EXAMINED_PASSED, EXAMINED_FAILED, COMPLETED, CANCELLED, NO_SHOW)' })
  @IsString()
  @IsNotEmpty()
  @IsIn(['PENDING', 'CONFIRMED', 'ARRIVED', 'EXAMINED_PASSED', 'EXAMINED_FAILED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'])
  status: string; // VD: 'ARRIVED', 'COMPLETED', 'CANCELLED'

  @ApiProperty({ example: 'Huyết áp cao', description: 'Ghi chú thêm', required: false })
  @IsString()
  @IsOptional()
  notes?: string;
}

/**
 * DTO ghi nhận kết quả một lần hiến máu thực tế tại cơ sở y tế.
 */
export class RecordDonationDto {
  @ApiProperty({ example: 1, description: 'ID của cơ sở y tế' })
  @IsInt()
  @Type(() => Number)
  facility_id: number;

  @ApiProperty({ example: 5, description: 'ID của người hiến máu' })
  @IsInt()
  @Type(() => Number)
  donor_user_id: number;

  @ApiProperty({ example: 2, description: 'ID nhóm máu' })
  @IsInt()
  @Type(() => Number)
  blood_type_id: number;

  @ApiProperty({ example: 3, description: 'ID thành phần máu' })
  @IsInt()
  @Type(() => Number)
  component_id: number;

  @ApiProperty({ example: 350, description: 'Thể tích máu hiến (ml)' })
  @IsNumber()
  @Type(() => Number)
  volume_ml: number;

  @ApiProperty({ example: '2026-05-31T00:00:00Z', description: 'Ngày hiến máu' })
  @IsDateString()
  donation_date: string;

  @ApiProperty({ example: true, description: 'Đạt kiểm tra sức khỏe', required: false })
  @IsBoolean()
  @IsOptional()
  health_check_passed?: boolean;

  @ApiProperty({ example: 'Huyết áp bình thường', description: 'Ghi chú kết quả', required: false })
  @IsString()
  @IsOptional()
  result_notes?: string;

  @ApiProperty({ example: 'REQ-12345', description: 'Mã yêu cầu (nếu hiến khẩn cấp)', required: false })
  @IsString()
  @IsOptional()
  request_code?: string;
}

/**
 * DTO cập nhật hồ sơ cá nhân và thông số sức khỏe của người hiến máu.
 */
export class UpdateDonorProfileDto {
  @ApiProperty({ example: 'Nguyễn Văn A', description: 'Họ tên', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(150)
  full_name?: string;

  @ApiProperty({ example: '0123456789', description: 'Số điện thoại', required: false })
  @IsString()
  @IsOptional()
  @MaxLength(20)
  phone_number?: string;

  @ApiProperty({ example: '012345678912', description: 'CCCD/CMND', required: false })
  @IsString()
  @IsOptional()
  identity_card?: string;

  @ApiProperty({ example: '1990-01-01', description: 'Ngày sinh', required: false })
  @IsDateString()
  @IsOptional()
  date_of_birth?: string;

  @ApiProperty({ example: 'M', description: 'Giới tính (M, F, O)', required: false })
  @IsString()
  @IsOptional()
  @IsIn(['M', 'F', 'O'])
  gender?: string;

  @ApiProperty({ example: '123 Đường ABC, Quận X', description: 'Địa chỉ', required: false })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiProperty({ example: 1, description: 'ID Nhóm máu', required: false })
  @IsInt()
  @Type(() => Number)
  @IsOptional()
  blood_type_id?: number;

  @ApiProperty({ example: 65.5, description: 'Cân nặng (kg)', required: false })
  @IsNumber()
  @Type(() => Number)
  @IsOptional()
  weight_kg?: number;

  @ApiProperty({ example: 170, description: 'Chiều cao (cm)', required: false })
  @IsInt()
  @Type(() => Number)
  @IsOptional()
  height_cm?: number;

  @ApiProperty({ example: 'Sức khỏe tốt', description: 'Ghi chú sức khỏe', required: false })
  @IsString()
  @IsOptional()
  health_notes?: string;

  @ApiProperty({ example: 'Nguyễn Thị B', description: 'Người liên hệ khẩn cấp', required: false })
  @IsString()
  @IsOptional()
  emergency_contact_name?: string;

  @ApiProperty({ example: '0987654321', description: 'SĐT khẩn cấp', required: false })
  @IsString()
  @IsOptional()
  emergency_contact_phone?: string;
}
