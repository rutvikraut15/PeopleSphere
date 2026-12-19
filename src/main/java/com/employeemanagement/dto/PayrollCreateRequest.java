package com.employeemanagement.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PayrollCreateRequest {

    @NotNull(message = "Employee is required")
    private Long employeeId;

    @NotNull(message = "Pay year is required")
    @Min(value = 2020, message = "Pay year must be 2020 or later")
    @Max(value = 2100, message = "Pay year must be 2100 or earlier")
    private Integer payYear;

    @NotNull(message = "Pay month is required")
    @Min(value = 1, message = "Pay month must be between 1 and 12")
    @Max(value = 12, message = "Pay month must be between 1 and 12")
    private Integer payMonth;

    @DecimalMin(value = "0.00", message = "Basic salary cannot be negative")
    @Digits(integer = 10, fraction = 2, message = "Invalid basic salary format")
    private BigDecimal basicSalary;

    @DecimalMin(value = "0.00", message = "Allowances cannot be negative")
    @Digits(integer = 10, fraction = 2, message = "Invalid allowances format")
    private BigDecimal allowances;

    @DecimalMin(value = "0.00", message = "Bonus cannot be negative")
    @Digits(integer = 10, fraction = 2, message = "Invalid bonus format")
    private BigDecimal bonus;

    @DecimalMin(value = "0.00", message = "Deductions cannot be negative")
    @Digits(integer = 10, fraction = 2, message = "Invalid deductions format")
    private BigDecimal deductions;

    @Size(max = 255, message = "Notes must not exceed 255 characters")
    private String notes;
}
